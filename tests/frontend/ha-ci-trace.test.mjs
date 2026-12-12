import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { reportFailure } from "./ha-browser-session.mjs";
import { createCiTrace, diagnosticPath, withCiTrace } from "./ha-ci-trace.mjs";

test("CI traces correlate safe native requests, failures and cache origin without storing credentials", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "slm-ci-trace-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "trace.json");
  const trace = createCiTrace(file);
  trace.phase("rollback");
  const secret = "value-that-must-never-appear";
  const target = "ACE";
  trace.event("Network.requestWillBeSent", { requestId: "12.1", loaderId: "CAFE", frameId: "ABC", timestamp: 1,
    request: { url: "http://localhost/frontend_latest/123.cafe.js?token=" + secret,
      headers: { Authorization: secret, Cookie: secret }, postData: secret } }, target);
  trace.event("Network.responseReceived", { requestId: "12.1", timestamp: 1.25,
    response: { status: 404, fromServiceWorker: true, fromDiskCache: false, serviceWorkerResponseSource: "cache-storage" } }, target);
  trace.event("Network.loadingFailed", { requestId: "12.1", timestamp: 1.375, errorText: "net::ERR_ABORTED", canceled: true }, target);
  trace.event("Network.webSocketFrameSent", { requestId: "13", response: { payloadData: secret } }, target);
  trace.event("Page.frameNavigated", { frame: { id: "ABC", loaderId: "CAFE", url: "http://localhost/auth/authorize?code=" + secret } }, target);
  trace.failure("cdp.command", "TypeError: Failed to fetch dynamically imported module: http://localhost/frontend_latest/123.cafe.js?x=" + secret);
  trace.failure("cdp.command", "Inspected target navigated or closed", { request: 5 });
  trace.failure("follow-up", "Inspected target navigated or closed", { request: 99 });
  trace.processOutput("stderr", "ERROR " + secret);
  await trace.flush();

  const raw = await readFile(file, "utf8");
  assert.ok(!raw.includes(secret));
  const { firstFailures, recent, milestones } = JSON.parse(raw);
  assert.deepEqual(firstFailures.map(({ kind, resource, request }) => [kind, resource, request]),
    [["native-import", "/frontend_latest/123.cafe.js", undefined], ["context-or-target", undefined, 5]]);
  assert.deepEqual(milestones.filter((entry) => entry.request === "12.1").map(({ event, path, loader, duration, worker, workerSource, error }) =>
    [event, path, loader, duration, worker, workerSource, error]), [
    ["network.response", "/frontend_latest/123.cafe.js", "CAFE", 250, true, "cache-storage", undefined],
    ["network.failed", "/frontend_latest/123.cafe.js", "CAFE", 375, undefined, undefined, "net::ERR_ABORTED"],
  ]);
  assert.equal(recent.find(({ event }) => event === "Page.frameNavigated").path, "/auth/authorize");
  assert.equal(diagnosticPath("/config/script/edit/" + secret), "/config/script/edit/{id}");
  assert.equal(diagnosticPath("/auth/" + secret), "/auth/{redacted}");
});

test("failed trace publication preserves the original failure", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "slm-ci-trace-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const error = new Error("scenario's original failure");
  await assert.rejects(withCiTrace(dir, async () => { throw error; }), (thrown) => thrown === error);
});

test("a diagnostic read in a lost context cannot replace the original failure", async () => {
  const original = new Error("expected route never rendered");
  await assert.rejects(reportFailure(original, "route diagnostics", async () => {
    throw new Error("Inspected target navigated or closed");
  }), (thrown) => thrown === original);
});

test("polling preserves startup milestones, health transitions and their timing", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "slm-ci-trace-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "trace.json");
  const trace = createCiTrace(file);
  trace.note("chromium.launch", {}, true);
  trace.phase("before restart");
  for (let i = 0; i < 600; i++) trace.coreHttp("/api/config", undefined, i);
  trace.coreHttp("/api/config", 503, 15);
  trace.coreHttp("/api/config", 503, 16);
  trace.coreHttp("/api/config", 200, 21);
  trace.phase("after restart");
  trace.coreHttp("/api/config", 200, 23);
  await trace.flush();
  const { milestones, dropped } = JSON.parse(await readFile(file, "utf8"));
  assert.equal(dropped, 0);
  assert.equal(milestones[0].event, "chromium.launch");
  assert.deepEqual(milestones.filter((x) => x.path === "/api/config").map((x) => [x.phase, x.status, x.duration]), [
    ["before restart", undefined, 0], ["before restart", 503, 15], ["before restart", 200, 21], ["after restart", 200, 23],
  ]);
});
