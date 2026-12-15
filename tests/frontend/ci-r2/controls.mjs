import assert from "node:assert/strict";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import { withChromium } from "../ci-r2-browser.generated.mjs";
import { withCiTrace } from "../ha-ci-trace.mjs";
import { waitFor } from "../ha-browser-session.mjs";
import { capture } from "./capture.mjs";

const [chrome, output, mode] = process.argv.slice(2);
const origin = "http://localhost:8123";
const route = origin + "/ci-r2-controls/";
const results = {};
const recorder = capture();
const slow = Promise.withResolvers();
const peerClosed = Promise.withResolvers();
let slowRequests = 0;
const javascript = (response, text, status = 200) => {
  response.writeHead(status, { "Content-Type": "text/javascript", "Cache-Control": "no-store" });
  response.end(text);
};
const server = createServer((request, response) => {
  const path = new URL(request.url, origin).pathname.split("/").pop();
  if (path === "missing.mjs") return javascript(response, "", 404);
  if (path === "slow.mjs" && ++slowRequests === 1) {
    response.once("close", peerClosed.resolve);
    slow.resolve();
    return;
  }
  if (path === "slow.mjs") return javascript(response, "export const current = 42;");
  if (path === "recover.mjs" || path === "dependency.mjs") return javascript(response, "export const current = 42;");
  if (path === "entry.mjs") return javascript(response, 'export { current } from "./dependency.mjs";');
  if (path === "worker.mjs") return javascript(response, [
    'self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));',
    'self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));',
    'self.addEventListener("fetch", (event) => {',
    '  if (new URL(event.request.url).pathname.endsWith("/dependency.mjs"))',
    '    event.respondWith(caches.open("ci-r2-stale").then((cache) => cache.match(event.request)));',
    '});',
  ].join("\n"));
  response.setHeader("Content-Type", "text/html");
  response.end("<!doctype html><title>CI-R2 control</title>");
});
server.listen(8123, "127.0.0.1");
await once(server, "listening");
try {
  await withCiTrace(join(output, "control-trace.json"), async (trace) => {
    let protocol;
    let abort;
    const startBrowser = () => withChromium(chrome, trace, async ({ run, send, target }) => {
      protocol = send;
      recorder.identity(target.id);
      await send("Page.enable");
      await send("Network.enable");
      await send("Runtime.enable");
      await send("ServiceWorker.enable");
      const navigate = async (name) => {
        await send("Page.navigate", { url: route + name });
        await waitFor(async () => {
          try { return await run("location.pathname.endsWith(" + JSON.stringify("/" + name) + ") && document.readyState === 'complete'"); }
          catch (error) {
            if (/execution context|Cannot find context|Inspected target navigated/.test(error.message)) return false;
            throw error;
          }
        }, name);
      };
      await navigate("first.html");
      if (mode !== "controls") {
        const original = run("window.probePending = true; new Promise(resolve => setTimeout(() => resolve(1), 2500))")
          .then(() => ({ error: "" }), (error) => ({ error: error.message }));
        await waitFor(() => run("window.probePending === true"), "read pending before navigation");
        await navigate("second.html");
        const { error } = await original;
        assert.match(error, /context|navigated|closed/);
        assert.equal(await run("location.pathname"), "/ci-r2-controls/second.html");
        results.context = { oldReadRejected: true, sameTargetAlive: true, control: mode };
        return;
      }
      const load = (name) => run("import(" + JSON.stringify("./" + name) + ").then(m => ({value: m.current}), e => ({failure: e.name}))");
      assert.deepEqual(await load("missing.mjs"), { failure: "TypeError" });
      results.persistent404 = { importRejected: true, http: await run('fetch("./missing.mjs").then(r => r.status)') };
      assert.equal(results.persistent404.http, 404);
      const draining = run('window.abortControl = new AbortController(); fetch("./slow.mjs", {signal: abortControl.signal}).then(r => r.status, error => error.name)');
      await Promise.race([slow.promise, new Promise((_, reject) => setTimeout(() => reject(Error("fixture request never arrived")), 5000).unref())]);
      await run("window.abortControl.abort()");
      assert.equal(await draining, "AbortError");
      await Promise.race([peerClosed.promise, new Promise((_, reject) => setTimeout(() => reject(Error("fixture peer stayed open")), 5000).unref())]);
      const readAfterAbort = await run('fetch("./slow.mjs").then(r => r.status)');
      assert.equal(readAfterAbort, 200);
      results.explicitAbortController = { serverSawRequest: true, peerClosed: true, fetchAfterward: readAfterAbort };
      abort = Promise.withResolvers();
      await send("Fetch.enable", { patterns: [{ urlPattern: route + "recover.mjs" }] });
      const first = await load("recover.mjs");
      assert.deepEqual(first, { failure: "TypeError" });
      await abort.promise;
      await send("Fetch.disable");
      abort = undefined;
      const network = await run('fetch("./recover.mjs").then(r => r.status)');
      assert.equal(network, 200);
      const sameDocument = await load("recover.mjs");
      await navigate("second.html");
      assert.deepEqual(await load("recover.mjs"), { value: 42 });
      results.canceledThenHttp200 = { first, network, sameDocument, newDocument: 42 };
      await run('caches.open("ci-r2-stale").then(cache => cache.put("./dependency.mjs", new Response("export const old = 42;", {headers: {"Content-Type": "text/javascript"}})))');
      await run('navigator.serviceWorker.register("./worker.mjs").then(() => true)');
      await waitFor(() => run("!!navigator.serviceWorker.controller"), "fixture service worker");
      assert.deepEqual(await load("entry.mjs"), { failure: "SyntaxError" });
      const cached = await run('fetch("./dependency.mjs").then(async r => [r.status, (await r.text()).includes("old")])');
      assert.deepEqual(cached, [200, true]);
      results.staleCache = { moduleRejected: true, workerControl: true, cachedHttp: 200, outdatedExport: true };
    }, (event) => {
      recorder.event(event);
      if (event.method === "Fetch.requestPaused" && abort) {
        protocol("Fetch.failRequest", { requestId: event.params.requestId, errorReason: "Aborted" })
          .then(abort.resolve, abort.reject);
      }
    });
    if (mode === "pressure") {
      const loads = [1, 2, 3].map(() => new Worker("for (;;) { Math.sqrt(44811); }", { eval: true }));
      try { await startBrowser(); }
      finally { await Promise.all(loads.map((load) => load.terminate())); }
    } else {
      await startBrowser();
    }
  });
} finally {
  server.close();
  await recorder.save(output);
  await writeFile(join(output, "controls.json"), JSON.stringify(results, null, 2) + "\n");
}
