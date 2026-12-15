import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { publicPath } from "./capture.mjs";

const inverse = (table) => new Map(Object.entries(table).map(([name, value]) => [value, name]));

export function sanitize(data, cdp) {
  const types = inverse(data.constants.logEventTypes);
  const phases = inverse(data.constants.logEventPhase);
  const sources = inverse(data.constants.logSourceType);
  const offset = Number(data.constants.timeTickOffset);
  assert.ok(Number.isFinite(offset));
  const admitted = new Map();
  for (const item of data.events) {
    if (sources.get(item.source.type) !== "URL_REQUEST") continue;
    const path = publicPath(item.params?.url);
    if (path && path !== "about:blank") admitted.set(item.source.id, path);
  }
  const requests = new Map();
  for (const item of data.events) {
    const id = item.source.id;
    if (!admitted.has(id) || sources.get(item.source.type) !== "URL_REQUEST") continue;
    const name = types.get(item.type);
    if (!name || !/^(URL_REQUEST|REQUEST_ALIVE|HTTP_CACHE|HTTP_TRANSACTION|CANCELLED|FAILED|SERVICE_WORKER)/.test(name)) continue;
    const tick = Number(item.time);
    if (!Number.isFinite(tick)) continue;
    const params = item.params ?? {};
    const dep = params.source_dependency;
    const record = { event: name, phase: phases.get(item.phase), timeMs: offset + tick };
    if (Number.isInteger(params.net_error)) record.netError = params.net_error;
    if (Number.isInteger(params.os_error)) record.osError = params.os_error;
    const headers = Array.isArray(params.headers) ? params.headers : [];
    const status = headers.find((header) => typeof header === "string" && /^HTTP\/[0-9.]+ [1-5][0-9]{2}( |$)/.test(header));
    if (status) record.http = Number(status.split(" ")[1]);
    if (Number.isInteger(dep?.id)) record.dependency = { id: dep.id, type: sources.get(dep.type) };
    if (!requests.has(id)) requests.set(id, { id, path: admitted.get(id), events: [] });
    requests.get(id).events.push(record);
  }
  const starts = cdp.filter((event) => event.event === "Network.requestWillBeSent");
  const correlation = starts.map((start) => {
    const candidates = [...requests.values()].filter((item) => item.path === start.path)
      .map((item) => ({ id: item.id, deltaMs: item.events[0].timeMs - start.wallMs }))
      .filter((item) => Math.abs(item.deltaMs) <= 75)
      .sort((a, b) => Math.abs(a.deltaMs) - Math.abs(b.deltaMs));
    return { cdpRequest: start.request, target: start.target, path: start.path,
      frame: start.frame, loader: start.loader, context: start.context, candidates };
  });
  // Timing and path can match multiple sources. Keep all candidates in that case.
  return { capture: "default", matchingWindowMs: 75, retainedRequests: requests.size,
    requests: [...requests.values()], correlation };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [raw, output] = process.argv.slice(2);
  const cdp = JSON.parse(await readFile(join(dirname(output), "cdp.json"), "utf8").catch((error) => {
    if (error.code === "ENOENT") return "[]";
    throw error;
  }));
  let data;
  try {
    data = JSON.parse(await readFile(raw, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
    await writeFile(output, JSON.stringify({ capture: "unavailable", reason: error.code === "ENOENT" ? "missing" : "incomplete" }) + "\n");
    process.exitCode = 2;
  }
  if (data) await writeFile(output, JSON.stringify(sanitize(data, cdp)) + "\n");
}
