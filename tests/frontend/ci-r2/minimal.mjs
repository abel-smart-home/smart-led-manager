import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { waitFor, withPanelBrowser } from "../ci-r2-session.generated.mjs";
import { withCiTrace } from "../ha-ci-trace.mjs";
import { capture } from "./capture.mjs";

const [chrome, , fixture, output] = process.argv.slice(2);
const origin = "http://localhost:8123";
const disk = join(fixture, "config");
const image = "ghcr.io/home-assistant/home-assistant:2026.12.2";
const docker = promisify(execFile);
const recorder = capture();
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const phases = [];
const errors = [];
const loaded = new Map();
let container;

async function boot(trace, phase, version) {
  trace.phase(phase);
  if (container) await docker("docker", ["stop", "--time", "20", container]);
  await writeFile(join(disk, "configuration.yaml"), [
    "default_config:", "panel_custom:", "  - name: ci-r2-minimal-panel",
    "    sidebar_title: CI-R2", "    url_path: smart-led-manager-editor",
    "    require_admin: true", "    module_url: /local/ci-r2-v" + version + "/panel.mjs", "",
  ].join("\n"));
  const next = "ci-r2-minimal-" + phase;
  await docker("docker", ["run", "-d", "--name", next, "--publish", "127.0.0.1:8123:8123",
    "--volume", disk + ":/config", image]);
  container = next;
  const { stdout } = await docker("docker", ["inspect", "--format", "{{.Image}}", container]);
  trace.note("core.started", { image, digest: stdout.trim() }, true);
}

await mkdir(output, { recursive: true });
for (const version of [1, 2]) {
  const folder = join(disk, "www", "ci-r2-v" + version);
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, "value.mjs"), "export const version = " + version + ";\n");
  await writeFile(join(folder, "panel.mjs"), [
    'import { version } from "./value.mjs";',
    'customElements.define("ci-r2-minimal-panel", class extends HTMLElement {',
    '  connectedCallback() {',
    '    const root = this.attachShadow({ mode: "open" });',
    '    const marker = document.createElement("button");',
    '    marker.className = "slm-tile";',
    '    marker.textContent = String(version);',
    '    root.append(marker);',
    '  }',
    '});',
  ].join("\n"));
}

try {
  await withCiTrace(join(output, "ha-trace.json"), async (trace) => {
    await boot(trace, "minimal-warm", 1);
    await withPanelBrowser({ chrome, origin, trace, capture: recorder, minimal: true,
      onEvent(event) {
        recorder.event(event);
        const { method, params: p } = event;
        if (method === "Network.responseReceived") {
          const path = new URL(p.response.url).pathname;
          if (path.startsWith("/local/ci-r2-v")) {
            loaded.set(path, { request: p.requestId, status: p.response.status, finished: false });
          }
        }
        if (method === "Network.loadingFinished") {
          for (const item of loaded.values()) if (item.request === p.requestId) item.finished = true;
        }
        if (method === "Runtime.exceptionThrown") {
          errors.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
        }
      },
    }, async ({ api, run, send, panelUrl }) => {
      assert.equal((await api("/api/config/config_entries/entry")).some((entry) => entry.domain === "smart_led_manager"), false);
      await waitFor(() => run("!!navigator.serviceWorker?.controller"), "minimal panel controlled by HA worker", 90);
      async function graph(version) {
        await waitFor(() => run("pick('.slm-tile')?.textContent === " + JSON.stringify(String(version))), "minimal panel marker", 60);
        await recorder.ready(run, "minimal panel ready");
        for (const file of ["panel.mjs", "value.mjs"]) {
          const path = "/local/ci-r2-v" + version + "/" + file;
          const asset = await waitFor(() => loaded.get(path)?.finished && loaded.get(path), path);
          assert.equal(asset.status, 200);
          const bytes = await send("Network.getResponseBody", { requestId: asset.request });
          assert.equal(sha(Buffer.from(bytes.body, bytes.base64Encoded ? "base64" : "utf8")), sha(await readFile(join(disk, "www", path.slice(7)))));
        }
        assert.deepEqual(errors, []);
        phases.push({ version, modules: 2, errors: errors.length });
      }
      await graph(1);
      for (const [phase, version] of [["minimal-upgrade", 2], ["minimal-revert", 1], ["minimal-again", 2]]) {
        await send("Page.navigate", { url: "about:blank" });
        await waitFor(() => run("location.href === 'about:blank'"), "parked tab");
        await boot(trace, phase, version);
        await waitFor(async () => {
          try { return (await api("/api/config")).version === "2026.12.2"; }
          catch { return false; }
        }, "Core after transition", 150);
        loaded.clear();
        errors.length = 0;
        await send("Page.navigate", { url: panelUrl });
        await graph(version);
      }
    });
  });
} finally {
  await recorder.save(output);
  await writeFile(join(output, "minimal.json"), JSON.stringify({ phases }, null, 2) + "\n");
}
