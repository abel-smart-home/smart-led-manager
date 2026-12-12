import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { waitFor, withPanelBrowser } from "./ha-browser-session.mjs";
import { checkPanelNavigation } from "./ha-panel-navigation.mjs";
import { checkSelectorRefresh } from "./ha-selector-refresh.mjs";
import { withCiTrace } from "./ha-ci-trace.mjs";

export async function checkB5Core(chrome, output) {
  const version = "2026.12.2";
  await withCiTrace(join(output, "core-" + version, "ci-browser.json"), (trace) => checkInstalledCore(chrome, output, version, trace));
}

async function checkInstalledCore(chrome, output, version, trace) {
  trace.phase("installed Core " + version);
  const fixture = await mkdtemp(join(tmpdir(), "slm-b5-") + version + "-");
  const docker = (...args) => execFileSync("docker", args, {encoding: "utf8"}).trim();
  let container;
  try {
    await mkdir(join(fixture, ".storage"));
    await Promise.all([
      writeFile(join(fixture, "configuration.yaml"), "default_config:\ndemo:\nautomation: !include automations.yaml\nscript: !include scripts.yaml\n"),
      writeFile(join(fixture, "automations.yaml"), "[]\n"),
      writeFile(join(fixture, "scripts.yaml"), "{}\n"),
      writeFile(join(fixture, ".storage/onboarding"), JSON.stringify({version: 4, minor_version: 1, key: "onboarding",
        data: {done: ["core_config", "integration", "analytics"]}})),
    ]);
    container = docker("create", "--label", "slm-b5-test=true", "--publish", "127.0.0.1::8123",
      "--volume", "/config", "--volume", `${resolve("custom_components")}:/config/custom_components:ro`,
      `ghcr.io/home-assistant/home-assistant:${version}`);
    // Keep files written by the container in its disposable configuration volume.
    docker("cp", `${fixture}/.`, `${container}:/config`);
    trace.note("core.start-request", { image: "ghcr.io/home-assistant/home-assistant:" + version }, true);
    docker("start", container);
    trace.note("core.started", { digest: docker("inspect", "--format", "{{.Image}}", container) }, true);
    const address = docker("port", container, "8123/tcp");
    assert.match(address, /^127\.0\.0\.1:\d+$/);
    const origin = "http://" + address;
    const light = "light.office_rgbw_lights";
    await withPanelBrowser({chrome, origin, trace, prepare: async (api) => {
      assert.equal((await api("/api/config")).version, version);
      await waitFor(async () => (await api("/api/states")).some((state) => state.entity_id === light), "official Demo light", 90);
      return [light];
    }}, async ({ api, run, send, entryId, panelUrl, devtoolsOrigin }) => {
      const ws = (type, fields = {}) => run(`document.querySelector('home-assistant').hass.callWS(${JSON.stringify({
        type: `smart_led_manager/${type}`, entry_id: entryId, ...fields,
      })})`);
      const applied = (revision) => waitFor(async () => {
        const status = await ws("editor/status");
        return status.status === "ready" && (!revision || status.applied_revision === revision) && status;
      }, "applied revision on Core " + version);
      async function saveAdmin(kind, item) {
        const { applied_revision: revision } = await applied();
        const result = await ws("admin/mutate", { kind, operation: "create", revision, item });
        await applied(result.revision);
        return result.item;
      }
      async function openPanel() {
        await send("Page.navigate", {url: panelUrl});
        await waitFor(() => run("typeof pick === 'function' && !!pick('.slm-tile')"), "B.5 panel");
      }
      async function openNativeModeAction(route, action) {
        await send("Page.navigate", {url: route});
        await waitFor(() => run(`typeof deepFind === 'function' && deepFind('ha-automation-action-row')?.action?.action === ${JSON.stringify(action)}`), "native script action");
        await run("deepFind('ha-automation-action-row').shadowRoot.querySelector('ha-automation-row').click()");
      }
      const zone = await saveAdmin("zone", {name: "Oficina Demo B.5", targets: [light]});
      const evidence = join(output, `core-${version}`);
      trace.phase("B.5 panel navigation on Core " + version);
      await checkPanelNavigation({ run, send, openPanel, saveAdmin, applied, ws, zone, light, output: evidence });
      trace.phase("B.5 selector refresh on Core " + version);
      await checkSelectorRefresh({ api, run, send, entryId, devtoolsOrigin, trace, ws, applied, saveAdmin, openPanel, openNativeModeAction, zone, light, output: evidence });
    });
  } catch (error) {
    console.error(`B.5 isolated Core ${version}:`, error);
    throw error;
  } finally {
    if (container) {
      docker("rm", "--force", "--volumes", container);
      trace.note("core.container-and-volume-removed", {}, true);
    }
    await rm(fixture, {recursive: true, force: true});
  }
  console.log("B.5: installed Core 2026.12.2 and removed its isolated lab");
}
