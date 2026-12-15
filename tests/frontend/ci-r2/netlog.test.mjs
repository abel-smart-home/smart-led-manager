import assert from "node:assert/strict";
import test from "node:test";
import { sanitize } from "./netlog.mjs";
import { publicPath } from "./capture.mjs";

test("NetLog correlations keep ambiguous sources and drop sensitive metadata", () => {
  const constants = {
    logEventTypes: { URL_REQUEST_START_JOB: 1, CANCELLED: 2 },
    logEventPhase: { PHASE_NONE: 0 },
    logSourceType: { URL_REQUEST: 1 },
    timeTickOffset: "1760000000000",
  };
  const path = "/frontend_latest/app.test.js";
  const events = [4, 5, 6].map((id) => ({
    type: 1, phase: 0, time: 100 + id, source: { id, type: 1 },
    params: {
      url: id === 6 ? "https://example.com" + path : "http://localhost:8123" + path + "?access_token=private",
      headers: ["Authorization: Bearer private", "Cookie: private"],
      network_isolation_key: "private",
    },
  }));
  events.push({ type: 2, phase: 0, time: 120, source: { id: 4, type: 1 }, params: { net_error: -3 } });
  const record = sanitize({ constants, events }, [
    { event: "Network.requestWillBeSent", path, request: "1.1", wallMs: 1760000000105 },
  ]);
  assert.equal(record.retainedRequests, 2);
  assert.equal(record.correlation[0].candidates.length, 2);
  assert.equal(record.requests[0].events.at(-1).netError, -3);
  assert.doesNotMatch(JSON.stringify(record), /private|Authorization|Cookie|token|example.com/);
  assert.equal(publicPath("http://localhost:8123/auth/authorize?code=secret"), undefined);
});
