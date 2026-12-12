import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { diagnosticPath } from "./ha-ci-trace.mjs";

const startupLimit = 20_000;

export async function withChromium(chrome, trace, exercise, onEvent) {
  const profile = await mkdtemp(join(tmpdir(), "slm-ha-browser-"));
  const started = performance.now();
  const browser = spawn(chrome, [
    "--headless=new", "--disable-gpu", "--disable-extensions", "--disable-dev-shm-usage", "--no-first-run",
    "--lang=es", "--no-sandbox", "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank",
  ], { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  trace.note("chromium.launch", { executable: trace.executable(chrome), timeoutMs: startupLimit }, true);
  browser.once("spawn", () => trace.note("chromium.spawn", { pid: browser.pid }, true));
  browser.once("exit", () => trace.exit(browser));
  let launchFailure, firstError, connection;
  browser.once("error", (error) => { launchFailure = error; trace.launchError(error); });
  const closed = new Promise((resolve) => browser.once("close", resolve));
  for (const stream of ["stdout", "stderr"]) {
    browser[stream].setEncoding("utf8").on("data", (data) => trace.processOutput(stream, data));
  }

  function remaining() {
    if (launchFailure) throw launchFailure;
    if (browser.exitCode !== null || browser.signalCode !== null) {
      throw Error("Chromium exited before DevTools was ready (" + (browser.exitCode ?? browser.signalCode) + ")");
    }
    return Math.max(0, startupLimit - (performance.now() - started));
  }
  async function awaitStage(label, check) {
    trace.note("chromium.wait", { stage: label }, true);
    while (remaining() > 0) {
      const value = await check();
      if (value) return value;
      await delay(Math.min(160, remaining()));
    }
    throw Error("Timed out waiting for Chromium " + label);
  }
  async function endpoint(origin, path) {
    try {
      const reply = await fetch(origin + path, { signal: AbortSignal.timeout(Math.max(1, Math.ceil(remaining()))) });
      if (reply.ok) return await reply.json();
    } catch { /* A listener must appear within the same startup deadline. */ }
  }
  try {
    const port = await awaitStage("DevToolsActivePort", async () => {
      try {
        const [value] = (await readFile(join(profile, "DevToolsActivePort"), "utf8")).split(/\r?\n/);
        if (/^\d{1,5}$/.test(value) && Number(value) > 0 && Number(value) <= 65535) return value;
      } catch (error) { if (error.code !== "ENOENT") throw error; }
    });
    trace.note("chromium.port", { port: Number(port) }, true);
    const origin = "http://127.0.0.1:" + port;
    const version = await awaitStage("/json/version", () => endpoint(origin, "/json/version"));
    trace.note("chromium.version", { product: /^(?:Headless)?Chrome\/[\d.]+$/.test(version.Browser) ? version.Browser : undefined,
      protocol: /^[\d.]+$/.test(version["Protocol-Version"]) ? version["Protocol-Version"] : undefined }, true);
    const target = await awaitStage("page target", async () => {
      const pages = await endpoint(origin, "/json/list");
      return pages?.find((item) => item.type === "page" && item.webSocketDebuggerUrl);
    });
    trace.note("chromium.target", { target: target.id }, true);
    connection = await connectDevTools(target, trace, { startupMs: remaining(), onEvent });
    trace.note("chromium.ready", {}, true);
    return await exercise({ ...connection, profile, devtoolsOrigin: origin, target });
  } catch (error) {
    firstError = error;
    trace.failure("chromium.session", error);
    throw error;
  } finally {
    connection?.closeBrowser();
    if (browser.pid && browser.exitCode === null && browser.signalCode === null) browser.kill();
    await closed;
    trace.note("chromium.closed", {}, true);
    try {
      await rm(profile, { recursive: true, force: true, maxRetries: 4 });
      trace.note("chromium.profile-removed", {}, true);
    } catch (error) {
      trace.failure("chromium.profile-cleanup", error);
      if (!firstError) throw error;
    }
  }
}

export async function connectDevTools(target, trace, { startupMs = startupLimit, onEvent } = {}) {
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  const controller = new AbortController();
  const establish = setTimeout(() => controller.abort(), startupMs);
  try {
    await once(socket, "open", { signal: controller.signal });
  } catch (error) {
    socket.close();
    if (controller.signal.aborted) throw Error("Timed out waiting for Chromium DevTools WebSocket", { cause: error });
    throw error;
  } finally { clearTimeout(establish); }

  const pending = new Map();
  let sequence = 0, context, frame, loader, path;
  const targetId = target.id;
  trace.note("cdp.connected", { target: targetId }, true);
  const correlation = () => ({ target: targetId, context, frame, loader, path });

  function failPending(message) {
    for (const [request, { reject, details }] of pending) {
      const error = Error(details.method + ": " + message);
      trace.failure("cdp.command", error, { request, ...details, ...correlation() });
      reject(error);
    }
    pending.clear();
  }
  socket.addEventListener("close", ({ code }) => {
    trace.note("cdp.disconnected", { target: targetId, code }, true);
    failPending("DevTools disconnected");
  });
  socket.addEventListener("error", () => {
    trace.note("cdp.socket-error", { target: targetId }, true);
    failPending("DevTools WebSocket error");
  });
  socket.addEventListener("message", ({ data }) => {
    const reply = JSON.parse(data);
    if (reply.id) {
      const record = pending.get(reply.id);
      if (!record) return;
      pending.delete(reply.id);
      const { resolve, reject, details, start } = record;
      const elapsed = Math.round(performance.now() - start);
      const failure = reply.error?.message ?? reply.result?.exceptionDetails?.exception?.description ?? reply.result?.exceptionDetails?.text;
      if (failure) trace.failure("cdp.command", failure, { request: reply.id, ...details, elapsed, ...correlation() });
      else trace.note("cdp.command.end", { request: reply.id, ...details, elapsed, ...correlation() });
      if (reply.error) reject(Error(details.method + ": " + reply.error.message));
      else resolve(reply.result);
      return;
    }
    const p = reply.params ?? {};
    if (reply.method === "Page.frameNavigated" && !p.frame.parentId) {
      ({ id: frame, loaderId: loader } = p.frame);
      path = diagnosticPath(p.frame.url);
    }
    if (reply.method === "Runtime.executionContextCreated" && p.context.auxData?.isDefault && p.context.auxData?.frameId === frame) {
      context = p.context.id;
    }
    if (reply.method === "Runtime.executionContextsCleared" ||
        (reply.method === "Runtime.executionContextDestroyed" && p.executionContextId === context)) context = undefined;
    trace.event(reply.method, p, targetId);
    onEvent?.(reply);
  });

  function send(method, params = {}) {
    const request = ++sequence;
    const start = performance.now();
    const caller = new Error().stack?.match(/(?:[\\/])tests[\\/]frontend[\\/][\w.-]+\.mjs:\d+:\d+/g)
      ?.map((line) => line.split(/[\\/]/).at(-1)).find((line) => !line.startsWith("ha-chromium.mjs:"));
    const details = { target: targetId, startContext: context, startFrame: frame, startLoader: loader, startPath: path,
      method, caller, expected: params.url ? diagnosticPath(params.url) : undefined };
    trace.note("cdp.command.start", { request, ...details });
    return new Promise((resolve, reject) => {
      if (socket.readyState !== WebSocket.OPEN) {
        const error = Error(method + ": DevTools disconnected");
        trace.failure("cdp.command", error, { request, ...details });
        reject(error);
        return;
      }
      pending.set(request, { resolve, reject, details, start });
      socket.send(JSON.stringify({ id: request, method, params }));
    });
  }

  return {
    send,
    async run(expression) {
      const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      assert.ok(!result.exceptionDetails, result.exceptionDetails?.exception?.description ?? "Chromium could not operate the panel");
      return result.result.value;
    },
    close() { socket.close(); },
    closeBrowser() {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ id: ++sequence, method: "Browser.close" }));
      socket.close();
    },
  };
}
