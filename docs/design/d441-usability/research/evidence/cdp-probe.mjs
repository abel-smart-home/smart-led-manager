// Laboratory only. No Home Assistant server, account, or browser profile is used.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const evidence = dirname(fileURLToPath(import.meta.url));
const prototype = await readFile(resolve(evidence, "../../prototipo_D441.html"));
const chrome = process.argv[2];
assert.ok(chrome, "Pass a local Chromium or Chrome executable");

const server = createServer((request, response) => {
  response.setHeader("Content-Type", "text/html; charset=utf-8");
  response.end(request.url === "/prototype" ? prototype : "<p>Local test document</p>");
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;

async function until(probe) {
  const deadline = performance.now() + 10_000;
  while (performance.now() < deadline) {
    const value = await probe();
    if (value) return value;
    await delay(75);
  }
  throw Error("Timed out waiting for local test state");
}

async function attempt(index) {
  const start = performance.now();
  const trace = [];
  const note = (event, data = {}) => trace.push({ ms: Math.round(performance.now() - start), event, ...data });
  const profile = await mkdtemp(join(tmpdir(), "slm-d441a-cdp-"));
  const browser = spawn(chrome, [
    "--headless=new", "--disable-gpu", "--disable-extensions", "--disable-background-networking",
    "--no-first-run", "--no-default-browser-check", "--no-proxy-server", "--remote-debugging-port=0",
    "--user-data-dir=" + profile, "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"], windowsHide: true });
  const exited = once(browser, "close");
  const stderr = [];
  browser.stderr.setEncoding("utf8").on("data", (text) => {
    for (const line of text.split(/\r?\n/)) {
      if (/DevTools listening|ERROR|FATAL/.test(line) && stderr.length < 12) {
        stderr.push(line.replace(profile, "[TEMP_PROFILE]").replace(/ws:\/\/127\.0\.0\.1:\d+\/\S+/g, "[LOOPBACK_CDP]"));
      }
    }
  });

  let socket;
  const report = { index, trace, stderr };
  try {
    const port = await until(async () => {
      if (browser.exitCode !== null) throw Error("Chromium exited " + browser.exitCode);
      try { return (await readFile(join(profile, "DevToolsActivePort"), "utf8")).split(/\r?\n/)[0]; }
      catch (error) { if (error.code !== "ENOENT") throw error; }
    });
    note("DevTools port available");
    const cdp = "http://127.0.0.1:" + port;
    const version = await (await fetch(cdp + "/json/version")).json();
    report.chromium = version.Browser;
    report.protocol = version["Protocol-Version"];
    const page = (await (await fetch(cdp + "/json/list")).json()).find(({type}) => type === "page");
    report.target = page.id;
    socket = new WebSocket(page.webSocketDebuggerUrl);
    await once(socket, "open");

    let id = 0;
    const pending = new Map();
    socket.addEventListener("message", ({data}) => {
      const result = JSON.parse(data);
      if (result.id && pending.has(result.id)) {
        const { resolve, reject, timer, method } = pending.get(result.id);
        pending.delete(result.id);
        clearTimeout(timer);
        if (result.error) {
          note(method + " error", { message: result.error.message });
          reject(Error(result.error.message));
        } else {
          resolve(result.result);
        }
        return;
      }
      const p = result.params ?? {};
      switch (result.method) {
        case "Page.frameNavigated": {
          const path = p.frame.url.startsWith(origin) ? new URL(p.frame.url).pathname : "about:blank";
          note(result.method, { path, frame: p.frame.id, loader: p.frame.loaderId });
          break;
        }
        case "Runtime.executionContextCreated":
          note(result.method, { context: p.context.id, frame: p.context.auxData?.frameId });
          break;
        case "Runtime.executionContextDestroyed":
          note(result.method, { context: p.executionContextId });
          break;
        case "Runtime.executionContextsCleared":
        case "Inspector.detached":
          note(result.method);
          break;
        case "Network.loadingFailed":
          note(result.method, { request: p.requestId, error: p.errorText });
          break;
      }
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const request = ++id;
      const timer = setTimeout(() => {
        pending.delete(request);
        reject(Error(method + " timed out"));
      }, 10_000);
      pending.set(request, {resolve, reject, timer, method});
      socket.send(JSON.stringify({id: request, method, params}));
    });
    const run = async (expression) => {
      const output = await send("Runtime.evaluate", {expression, returnByValue: true, awaitPromise: true});
      assert.ok(!output.exceptionDetails, output.exceptionDetails?.text);
      return output.result.value;
    };

    await send("Page.enable");
    await send("Runtime.enable");
    await send("Network.enable");
    await send("Page.navigate", {url: origin + "/first"});
    await until(() => run("location.pathname === '/first'").catch(() => false));
    assert.equal(await run("Promise.resolve(42)"), 42);
    report.control = "resolved";
    const evaluation = run("new Promise(() => {})").then(
      () => ({ outcome: "resolved" }),
      (error) => ({ outcome: "rejected", message: error.message }),
    );
    await run("true"); // The pending evaluation has reached the active context.
    await send("Page.navigate", {url: origin + "/second"});
    report.evaluation = await evaluation;
    await until(() => run("location.pathname === '/second'").catch(() => false));
    const targets = await (await fetch(cdp + "/json/list")).json();
    report.sameTargetAfterNavigation = targets.some(({id}) => id === page.id);
    assert.ok(report.sameTargetAfterNavigation);

    if (index === 1) {
      await send("Page.navigate", {url: origin + "/prototype"});
      await until(() => run("document.querySelector('#scenario')?.options.length").catch(() => false));
      await run("document.querySelector('#scenario').value='10'; document.querySelector('#scenario').dispatchEvent(new Event('change'))");
      const initial = await run("document.activeElement.id");
      assert.equal(initial, "cancelDialog");
      const screenshot = await send("Page.captureScreenshot", {format:"png"});
      await writeFile(join(evidence, "prototype-focus-dialog.png"), Buffer.from(screenshot.data, "base64"));
      await run("document.querySelector('#confirmDialog').click()");
      await until(() => run("document.body.innerText.includes('Modo eliminado')"));
      const after = await run("document.activeElement.tagName");
      report.prototype = { scenario: 10, initial, after };
    }
    await send("Browser.close").catch(() => {});
  } catch (error) {
    report.failure = error.message;
  } finally {
    socket?.close();
    browser.kill();
    await exited;
    await rm(profile, { recursive: true, force: true, maxRetries: 4 });
  }
  return report;
}

try {
  const attempts = [];
  for (const index of [1, 2]) attempts.push(await attempt(index));
  await writeFile(join(evidence, "cdp-local.json"), JSON.stringify({
    environment: process.platform, node: process.version, attempts,
  }, null, 2) + "\n");
  console.log(JSON.stringify(attempts.map(({ index, chromium, evaluation, sameTargetAfterNavigation, prototype, failure }) =>
    ({ index, chromium, evaluation, sameTargetAfterNavigation, prototype, failure }))));
  if (attempts.some(({failure}) => failure)) process.exitCode = 1;
} finally {
  server.close();
}
