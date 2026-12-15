import { writeFile } from "node:fs/promises";
import { join } from "node:path";

// Persist selected fields only. CDP also carries authentication and request bodies.
export function publicPath(input) {
  if (input === "about:blank") return input;
  const url = URL.parse(input ?? "", "http://localhost:8123");
  if (!url || url.origin !== "http://localhost:8123") return undefined;
  const path = url.pathname;
  return /^\/(?:frontend_(?:latest|es5|entrypoint)\/[\w.-]+\.(?:js|css)|api\/smart_led_manager\/frontend\/[a-f0-9]{64}\/[\w.-]+\.mjs|local\/ci-r2-v[12]\/(?:panel|value)\.mjs|ci-r2-controls\/[\w.-]+|service_worker\.js|smart-led-manager-editor)$/.test(path)
    ? path : undefined;
}

const identifier = (value) => /^[-.a-f\d]{1,96}$/i.test(String(value ?? "")) ? value : undefined;
const terminal = /^net::ERR_[A-Z_0-9]+$/;

export function capture() {
  const events = [];
  const requests = new Map();
  let target;
  let rendererContext;
  const state = (field, value) => /^[a-z_-]{1,40}$/i.test(value ?? "") ? { [field]: value } : {};
  const add = (event, fields = {}) => events.push({ event, utcMs: Date.now(), target, ...fields });
  return {
    identity(value) { target = identifier(value); },
    event({ method, params: p }) {
      if (method === "Network.requestWillBeSent") {
        const path = publicPath(p.request.url);
        if (!path) return;
        const key = p.requestId;
        const script = p.initiator?.stack?.callFrames?.[0];
        requests.set(key, {
          request: identifier(key), path, context: rendererContext, frame: identifier(p.frameId),
          loader: identifier(p.loaderId), start: p.timestamp, wallMs: Math.round(p.wallTime * 1000),
        });
        add(method, { ...requests.get(key), resource: p.type, initiator: p.initiator?.type,
          script: publicPath(script?.url), line: script?.lineNumber, column: script?.columnNumber });
      } else if (requests.has(p.requestId)) {
        const req = requests.get(p.requestId);
        const relativeMs = Number.isFinite(p.timestamp) ? Math.round((p.timestamp - req.start) * 1000) : undefined;
        if (method === "Network.responseReceived") add(method, { ...req, relativeMs, http: p.response.status,
          disk: p.response.fromDiskCache, worker: p.response.fromServiceWorker,
          ...state("workerSource", p.response.serviceWorkerResponseSource) });
        if (method === "Network.loadingFailed" || method === "Network.loadingFinished") {
          add(method, { ...req, relativeMs, canceled: p.canceled, error: terminal.test(p.errorText ?? "") ? p.errorText : undefined });
          requests.delete(p.requestId);
        }
      }
      if (method === "Page.frameNavigated" && !p.frame.parentId) {
        add(method, { frame: identifier(p.frame.id), loader: identifier(p.frame.loaderId), path: publicPath(p.frame.url) });
      }
      if (method === "Runtime.executionContextCreated" && p.context.auxData?.isDefault) {
        rendererContext = identifier(p.context.id);
        add(method, { context: rendererContext, frame: identifier(p.context.auxData?.frameId) });
      }
      if (method === "Runtime.executionContextsCleared" || method === "Runtime.executionContextDestroyed") {
        add(method, { context: identifier(p.executionContextId) });
        rendererContext = undefined;
      }
      if (method === "Runtime.exceptionThrown") {
        const { exception, executionContextId, text } = p.exceptionDetails;
        const description = exception?.description ?? text ?? "";
        const url = description.match(/http:\/\/localhost:8123\/[\w/.-]+\.js\b/)?.[0];
        add(method, { context: identifier(executionContextId), path: publicPath(url),
          nativeImport: description.includes("Failed to fetch dynamically imported module") });
      }
      if (method === "ServiceWorker.workerVersionUpdated") {
        for (const worker of p.versions.filter((v) => publicPath(v.scriptURL) === "/service_worker.js")) {
          add(method, { version: identifier(worker.versionId), workerTarget: identifier(worker.targetId),
            ...state("status", worker.status), ...state("running", worker.runningStatus),
            clients: (worker.controlledClients ?? []).map(identifier).filter(Boolean) });
        }
      }
      if (method === "ServiceWorker.workerErrorReported") {
        add(method, { path: publicPath(p.errorMessage?.sourceURL), version: identifier(p.errorMessage?.versionId) });
      }
    },
    async ready(run, label) {
      const value = await run("({worker: Boolean(navigator.serviceWorker?.controller), ready: document.readyState})");
      add("checkpoint", { label, ...value });
    },
    async save(output) {
      await writeFile(join(output, "cdp.json"), JSON.stringify(events) + "\n");
    },
  };
}
