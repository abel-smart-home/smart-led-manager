import { diagnosticPath } from "./ha-ci-trace.mjs";

const nativeModule = /^\/frontend_(?:latest|es5|entrypoint)\/[\w.-]+\.js$/;
const control = process.env.CI_R1_CONTROL ?? "reference";
export const coreVersion = process.env.CI_R1_CORE ?? "2026.11.3";

export function observer(trace) {
  const requests = new Map();
  const stats = { aborted: 0, imports: 0, exceptions: 0, network: 0, cacheStorage: 0 };
  function event({ method, params: p }) {
    if (method === "Network.requestWillBeSent") {
      const path = diagnosticPath(p.request.url);
      if (!nativeModule.test(path)) return;
      requests.set(p.requestId, path);
      const stack = p.initiator?.stack?.callFrames ?? [];
      trace.note("ci-r1.initiator", {
        request: p.requestId, path, loader: p.loaderId, frame: p.frameId,
        kind: p.initiator?.type, related: p.initiator?.requestId,
        stack: stack.slice(0, 5).map((f) => ({
          url: diagnosticPath(f.url), script: f.scriptId, line: f.lineNumber, column: f.columnNumber,
        })),
      });
    }
    if (method === "Network.responseReceived" && requests.has(p.requestId)) {
      if (p.response.serviceWorkerResponseSource === "cache-storage") stats.cacheStorage++;
      else if (!p.response.fromDiskCache && !p.response.fromServiceWorker) stats.network++;
    }
    if (method === "Network.loadingFailed" && requests.has(p.requestId)) {
      if (p.canceled) stats.aborted++;
      trace.note("ci-r1.native-terminal", {
        request: p.requestId, path: requests.get(p.requestId), canceled: p.canceled,
        error: /^net::ERR_[A-Z0-9_]+$/.test(p.errorText) ? p.errorText : undefined,
        blocked: p.blockedReason,
      }, true);
    }
    if (method === "Network.loadingFinished" || method === "Network.loadingFailed") requests.delete(p.requestId);
    if (method === "Runtime.exceptionThrown") {
      stats.exceptions++;
      if (/Failed to fetch dynamically imported module/.test(p.exceptionDetails.exception?.description ?? "")) stats.imports++;
    }
    if (method === "ServiceWorker.workerVersionUpdated") {
      for (const v of p.versions.filter((version) => diagnosticPath(version.scriptURL) === "/service_worker.js")) {
        trace.note("ci-r1.worker", {
          id: v.versionId, workerTarget: v.targetId, status: v.status, running: v.runningStatus,
          controlledClients: v.controlledClients ?? [],
        }, true);
      }
    }
    if (method === "ServiceWorker.workerErrorReported") {
      const error = p.errorMessage ?? {};
      trace.note("ci-r1.worker-error", {
        id: error.versionId, source: diagnosticPath(error.sourceURL), line: error.lineNumber,
      }, true);
    }
  }
  async function inspect({ run, send, trace }, stage) {
    await send("ServiceWorker.enable");
    if (control === "latency") {
      await send("Network.emulateNetworkConditions", {
        offline: false, latency: 120, downloadThroughput: 4_000_000, uploadThroughput: 4_000_000,
      });
    }
    if (control === "cpu") await send("Emulation.setCPUThrottlingRate", { rate: 4 });
    if (control === "bypass" || control === "beta-bypass") await send("Network.setBypassServiceWorker", { bypass: true });
    trace.note("ci-r1.profile", { control, stage }, true);
    await checkpoint(run, stage);
  }
  async function checkpoint(run, stage) {
    const value = await run(`(async () => ({
      worker: !!navigator.serviceWorker?.controller,
      state: navigator.serviceWorker?.controller?.state,
      caches: await window.caches?.keys(),
      ready: document.readyState
    }))()`);
    // Record counts and known cache presence instead of arbitrary cache names.
    const { caches, ...safe } = value ?? {};
    trace.note("ci-r1.state", { stage, ...safe, cacheCount: caches?.length ?? 0,
      fileCache: caches?.includes("file-cache") ?? false }, true);
  }
  return { event, inspect, checkpoint, stats };
}
