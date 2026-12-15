import assert from "node:assert/strict";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { withChromium } from "./ci-r2-browser.generated.mjs";
import { withCiTrace } from "./ha-ci-trace.mjs";
import { waitFor } from "./ha-browser-session.mjs";
import { capture } from "./ci-r2/capture.mjs";

const [chrome, output] = process.argv.slice(2);
const base = "http://localhost:8123/ci-r2-controls/";
const recorder = capture();
const inFlight = Promise.withResolvers();
const serverClosed = Promise.withResolvers();
let pathRequests = 0;
const server = createServer((request, response) => {
  if (request.url.endsWith("/worker-control.mjs")) {
    response.setHeader("Content-Type", "text/javascript");
    response.end([
      'self.addEventListener("install", e => e.waitUntil(self.skipWaiting()));',
      'self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));',
      'let abort;',
      'self.addEventListener("message", e => { if (e.data === "cancel-owned-test") abort?.abort(); });',
      'self.addEventListener("fetch", e => {',
      '  if (new URL(e.request.url).pathname.endsWith("/worker-target.mjs")) {',
      '    abort = new AbortController();',
      '    e.respondWith(fetch(e.request, {signal: abort.signal}));',
      '  }',
      '});',
    ].join("\n"));
  } else if (request.url.endsWith("/worker-target.mjs")) {
    if (++pathRequests === 1) {
      response.once("close", serverClosed.resolve);
      inFlight.resolve();
    } else {
      response.writeHead(200, { "Content-Type": "text/javascript", "Cache-Control": "no-store" });
      response.end("export const current = 42;");
    }
  } else {
    response.setHeader("Content-Type", "text/html");
    response.end("<!doctype html><title>CI-R2 worker control</title>");
  }
});
server.listen(8123, "127.0.0.1");
await once(server, "listening");
let result;
function timeout(promise, label) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(Error(label)), 6000).unref())]);
}
try {
  await withCiTrace(join(output, "control-trace.json"), async (trace) => withChromium(chrome, trace, async ({ run, send, target }) => {
    recorder.identity(target.id);
    await send("Network.enable");
    await send("Page.enable");
    await send("Runtime.enable");
    await send("Page.navigate", { url: base + "worker-page.html" });
    await waitFor(() => run('location.pathname.endsWith("worker-page.html")'), "worker fixture");
    await run('navigator.serviceWorker.register("./worker-control.mjs").then(() => true)');
    await waitFor(() => run('navigator.serviceWorker.controller?.scriptURL.endsWith("/worker-control.mjs")'), "worker owned by fixture");
    const entry = 'import("./worker-target.mjs").then(m => ({value: m.current}), e => ({error: e.name}))';
    const pending = run(entry);
    await timeout(inFlight.promise, "worker fetch did not arrive at the fixture");
    await run('navigator.serviceWorker.controller.postMessage("cancel-owned-test")');
    assert.deepEqual(await pending, { error: "TypeError" });
    await timeout(serverClosed.promise, "worker fetch was not canceled at the fixture");
    const received = await run('fetch("./worker-target.mjs").then(r => r.status)');
    assert.equal(received, 200);
    result = { fixtureWorkerCanceledFetch: true, fixtureSawConnectionClose: true, nextFetchHttp: received };
  }, recorder.event));
} finally {
  server.close();
  await recorder.save(output);
  await writeFile(join(output, "worker-control.json"), JSON.stringify(result ?? {}) + "\n");
}
