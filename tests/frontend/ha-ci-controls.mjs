// Isolated Chromium controls for DEC-D441-11, without Home Assistant or real data.
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { join } from "node:path";
import { connectDevTools, withChromium } from "./ha-chromium.mjs";
import { waitFor } from "./ha-browser-session.mjs";
import { createCiTrace, withCiTrace } from "./ha-ci-trace.mjs";

const [chrome, output] = process.argv.slice(2);
assert.ok(chrome && output, "Pass a Chromium executable and a diagnostic directory");
const launchTrace = createCiTrace(join(output, "launch-controls.json"));
for (const [phase, executable, reason] of [
  ["missing-executable", join(output, "nonexistent-chrome"), /ENOENT/],
  ["premature-exit", process.execPath, /Chromium exited before DevTools/],
]) {
  launchTrace.phase(phase);
  await assert.rejects(withChromium(executable, launchTrace, () => assert.fail("unexpected ready browser")), reason);
}
await launchTrace.flush();

let requests = 0;
const server = createServer((req, res) => {
  if (req.url === "/mutation-control" && req.method === "POST") {
    requests++;
    res.writeHead(204).end();
  } else if (req.url === "/frontend_latest/network-control.js") {
    res.writeHead(200, { "Content-Type": "text/javascript", "Cache-Control": "max-age=300" }).end("export const result = 42");
  } else if (req.url === "/frontend_latest/missing-control.js") {
    res.writeHead(404, { "Content-Type": "text/javascript" }).end();
  } else {
    res.writeHead(200, { "Content-Type": "text/html" }).end("<!doctype html><title>Local control</title>");
  }
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;

try {
  await withCiTrace(join(output, "browser-controls.json"), async (trace) => {
    let readyLoader;
    const foundTargets = new Set();
    await withChromium(chrome, trace, async ({ send, run, devtoolsOrigin, target }) => {
      await send("Page.enable");
      await send("Page.setLifecycleEventsEnabled", { enabled: true });
      await send("Runtime.enable");
      await send("Network.enable");
      await send("Target.setDiscoverTargets", { discover: true });
      const navigate = async (path) => {
        const { loaderId } = await send("Page.navigate", { url: origin + path });
        assert.ok(loaderId);
        await waitFor(() => readyLoader === loaderId, "DOM loader " + path);
        assert.equal(await run("location.pathname"), path);
      };
      trace.phase("normal and network controls");
      await navigate("/first");
      assert.equal(await run("Promise.resolve(42)"), 42);
      assert.equal(await run("import('/frontend_latest/network-control.js').then((module) => module.result)"), 42);
      await assert.rejects(run("import('/frontend_latest/missing-control.js')"), /Failed to fetch dynamically imported module/);
      await assert.rejects(run("throw Error('ordinary JavaScript control')"), /ordinary JavaScript control/);

      trace.phase("document changes with the target alive");
      const pending = assert.rejects(run("fetch('/mutation-control', {method:'POST'}).then(() => new Promise(() => {}))"),
        /Inspected target navigated|execution context/i);
      await waitFor(() => requests === 1, "the single controlled side effect");
      await navigate("/second");
      await pending;
      assert.ok(foundTargets.has(target.id));
      assert.equal(await run("Promise.resolve(43)"), 43);
      assert.equal(requests, 1);

      async function openControlTarget() {
        const { targetId } = await send("Target.createTarget", { url: origin + "/first" });
        const info = await waitFor(async () => {
          const pages = await (await fetch(devtoolsOrigin + "/json/list")).json();
          return pages.find((item) => item.id === targetId);
        }, "isolated test target");
        return [targetId, await connectDevTools(info, trace)];
      }
      trace.phase("actual target closed");
      const [closedTarget, closing] = await openControlTarget();
      const lost = assert.rejects(closing.run("new Promise(() => {})"), /Target closed|DevTools disconnected|DevTools WebSocket error/);
      await closing.run("true");
      await send("Target.closeTarget", { targetId: closedTarget });
      await lost;
      await waitFor(() => !foundTargets.has(closedTarget), "CDP Target.targetDestroyed");

      trace.phase("controlled socket disconnect");
      const [activeTarget, detached] = await openControlTarget();
      const disconnected = assert.rejects(detached.run("new Promise(() => {})"), /DevTools disconnected/);
      await detached.run("true");
      detached.close();
      await disconnected;
      assert.ok(foundTargets.has(activeTarget));
      await send("Target.closeTarget", { targetId: activeTarget });
    }, ({ method, params }) => {
      if (method === "Page.lifecycleEvent" && params.name === "DOMContentLoaded") readyLoader = params.loaderId;
      if (method === "Target.targetCreated") foundTargets.add(params.targetInfo.targetId);
      if (method === "Target.targetDestroyed") foundTargets.delete(params.targetId);
    });
  });
} finally {
  server.close();
}
console.log("CI lab controls passed: launch, premature exit, network, context, target, disconnect");
