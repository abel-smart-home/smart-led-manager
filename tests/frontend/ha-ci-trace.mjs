// Keep diagnostic metadata only. CDP messages can contain authentication data.
import { mkdir, writeFile } from "node:fs/promises";
import { basename, dirname } from "node:path";
import { release } from "node:os";

const resource = /^\/(?:frontend_(?:latest|es5|entrypoint)\/[\w.-]+\.(?:js|css)|(?:api\/smart_led_manager\/frontend\/[\da-f]{64}|smart_led_manager_frontend)\/[\w.-]+\.mjs|service_worker\.js)$/;
const routes = new Set(["/", "/auth/authorize", "/smart-led-manager-editor", "/map", "/api/config", "/api/onboarding",
  "/api/config/config_entries/entry", "/json/version", "/json/list", "/first", "/second", "/network-control"]);
export function diagnosticPath(url) {
  if (url === "about:blank") return url;
  const path = URL.parse(url ?? "", "http://localhost")?.pathname;
  if (routes.has(path) || resource.test(path ?? "")) return path;
  if (/^\/config\/(?:script|automation)\/edit\//.test(path ?? "")) return path.split("/").slice(0, 4).join("/") + "/{id}";
  if (path?.startsWith("/auth/")) return "/auth/{redacted}";
  return "[other]";
}

function failureKind(error) {
  const message = String(error?.message ?? error ?? "");
  const chunk = message.match(/\/frontend_(?:latest|es5)\/[\w.-]+\.js\b/)?.[0];
  if (chunk && /Failed to fetch dynamically imported module/.test(message)) return { kind: "native-import", resource: chunk };
  if (/does not provide an export named ['"]panelNavigation/.test(message)) return { kind: "historical-panelNavigation" };
  if (/Inspected target navigated or closed/.test(message)) return { kind: "context-or-target" };
  if (/execution context|Cannot find context/.test(message)) return { kind: "context" };
  if (/Target closed|target crashed/i.test(message)) return { kind: "target-closed" };
  if (/WebSocket|socket closed|DevTools disconnected/i.test(message)) return { kind: "disconnect" };
  if (/timed? ?out/i.test(message)) return { kind: "timeout" };
  if (/spawn/.test(message)) return { kind: "launch" };
  return { kind: "exception" };
}

const id = (value) => Number.isInteger(value) || typeof value === "string" && /^[\da-f.-]{1,96}$/i.test(value) ? value : undefined;
const signal = (value) => /^SIG[A-Z0-9]+$/.test(value ?? "") ? value : undefined;
const code = (value) => /^[A-Z0-9_]+$/.test(value ?? "") ? value : undefined;
const env = (name) => /^[\w.-]{1,96}$/.test(process.env[name] ?? "") ? process.env[name] : undefined;

export function createCiTrace(file) {
  const started = performance.now(), milestones = [], recent = [], firstFailures = new Map(), requests = new Map();
  const health = new Map();
  let phase = "initial", dropped = 0;
  function note(event, fields = {}, important = false) {
    const destination = important ? milestones : recent;
    const limit = important ? 512 : 2400;
    if (destination.length === limit) { destination.shift(); dropped++; }
    destination.push({ utc: new Date().toISOString(), ms: Math.round(performance.now() - started), phase, event, ...fields });
  }
  function failure(where, error, fields = {}) {
    const details = failureKind(error);
    const key = phase + "/" + details.kind;
    if (!firstFailures.has(key) && firstFailures.size < 128) {
      firstFailures.set(key, { utc: new Date().toISOString(), ms: Math.round(performance.now() - started),
        phase, where, ...details, ...fields });
    }
    note("failure", { where, ...details, ...fields });
  }
  function network(method, p, target) {
    const request = id(p.requestId);
    if (!request) return;
    if (method === "Network.requestWillBeSent") {
      const path = diagnosticPath(p.request.url);
      if (path === "[other]" || path.startsWith("/auth/")) return;
      if (requests.size >= 1600) requests.delete(requests.keys().next().value);
      requests.set(request, { path, frame: id(p.frameId), loader: id(p.loaderId), start: p.timestamp });
      note("network.start", { target, request, path, frame: id(p.frameId), loader: id(p.loaderId) });
      return;
    }
    const state = requests.get(request);
    if (!state) return;
    const { path, frame, loader, start } = state;
    const duration = Number.isFinite(p.timestamp) ? Math.round((p.timestamp - start) * 1000) : undefined;
    if (method === "Network.responseReceived") {
      note("network.response", { target, request, path, frame, loader, status: p.response.status, duration,
        disk: p.response.fromDiskCache, worker: p.response.fromServiceWorker, prefetch: p.response.fromPrefetchCache,
        workerSource: /^(?:cache-storage|http-cache|fallback-code|network)$/.test(p.response.serviceWorkerResponseSource ?? "")
          ? p.response.serviceWorkerResponseSource : undefined }, p.response.status >= 400);
    }
    if (method === "Network.requestServedFromCache") note("network.cache", { target, request, path, frame, loader });
    if (method === "Network.loadingFailed") {
      note("network.failed", { target, request, path, frame, loader, duration, canceled: p.canceled,
        error: /^net::ERR_[A-Z0-9_]+$/.test(p.errorText) ? p.errorText : "[other]" }, true);
    }
    if (method === "Network.loadingFinished") note("network.end", { target, request, path, frame, loader, duration });
    if (method === "Network.loadingFailed" || method === "Network.loadingFinished") requests.delete(request);
  }
  function event(method, p, target) {
    if (method.startsWith("Network.")) return network(method, p, target);
    if (method === "Page.frameNavigated") return note(method, { target, frame: id(p.frame.id), loader: id(p.frame.loaderId),
      path: diagnosticPath(p.frame.url), parent: id(p.frame.parentId) });
    if (method === "Page.navigatedWithinDocument") return note(method, { target, frame: id(p.frameId), path: diagnosticPath(p.url) });
    if (method === "Page.lifecycleEvent" && ["init", "DOMContentLoaded", "load"].includes(p.name)) {
      return note(method, { target, frame: id(p.frameId), loader: id(p.loaderId), name: p.name });
    }
    if (method === "Runtime.executionContextCreated") return note(method, { target, context: id(p.context.id),
      frame: id(p.context.auxData?.frameId), isDefault: p.context.auxData?.isDefault });
    if (method === "Runtime.executionContextDestroyed" || method === "Runtime.executionContextsCleared") {
      return note(method, { target, context: id(p.executionContextId) });
    }
    if (method === "Runtime.exceptionThrown") {
      const e = p.exceptionDetails;
      return failure(method, e.exception?.description ?? e.text,
        { target, context: id(e.executionContextId), path: diagnosticPath(e.url), line: e.lineNumber });
    }
    if (["Target.targetCreated", "Target.targetDestroyed", "Target.targetCrashed", "Inspector.detached"].includes(method)) {
      note(method, { target, affected: id(p.targetId ?? p.targetInfo?.targetId), path: diagnosticPath(p.targetInfo?.url) });
    }
  }
  return {
    phase(name) {
      phase = name;
      health.clear();
      note("phase", {}, true);
    },
    note, failure, event,
    coreHttp(path, status, duration) {
      if (health.has(path) && health.get(path) === status) return;
      health.set(path, status);
      note(status === undefined ? "core.http-unavailable" : "core.http", { path, status, duration }, true);
    },
    executable(chrome) {
      // Preserve system paths used on hosted runners, omit private profile paths.
      return /^(?:\/(?:usr\/bin|opt\/google\/chrome)\/|[A-Z]:[\\/]Program Files(?: \(x86\))?[\\/])[\w .\\/()-]+$/i.test(chrome)
        ? chrome : basename(chrome);
    },
    exit(processInfo) { note("chromium.exit", { code: processInfo.exitCode, signal: signal(processInfo.signalCode) }, true); },
    launchError(error) { note("chromium.process-error", { code: code(error.code) }, true); },
    processOutput(stream, line) {
      if (/DevTools listening/.test(line)) note("chromium.output", { stream, marker: "devtools-listening" }, true);
      else if (/\b(?:ERROR|FATAL)\b/.test(line)) note("chromium.output", { stream, marker: "error-or-fatal" });
    },
    async flush() {
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, JSON.stringify({ schema: 1,
        environment: { node: process.version, platform: process.platform, arch: process.arch, release: release(),
          runnerOS: env("RUNNER_OS"), runnerArch: env("RUNNER_ARCH"), image: env("ImageOS"),
          imageVersion: env("ImageVersion"), job: env("GITHUB_JOB"), run: env("GITHUB_RUN_ID"), attempt: env("GITHUB_RUN_ATTEMPT") },
        dropped, firstFailures: [...firstFailures.values()], milestones, recent,
      }) + "\n");
    },
  };
}

export async function withCiTrace(file, exercise) {
  const trace = createCiTrace(file);
  let failure;
  try {
    return await exercise(trace);
  } catch (error) {
    failure = error;
    trace.failure("scenario", error);
    throw error;
  } finally {
    try { await trace.flush(); }
    catch (error) {
      if (!failure) throw error;
      console.error("Could not write CI diagnostics after scenario failure");
    }
  }
}
