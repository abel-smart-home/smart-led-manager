// Exercise real Core restarts without clearing the native HA service-worker cache.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { waitFor, withPanelBrowser } from "./ha-browser-session.mjs";
import { checkHistoricalBrightness } from "./ha-brightness-upgrade.mjs";
import { withCiTrace } from "./ha-ci-trace.mjs";

const docker = promisify(execFile);
const [chrome, workspace, fixture, output] = process.argv.slice(2);
assert.ok(chrome && workspace && fixture && output);
const origin = "http://localhost:8123"; // HA registers its worker on localhost or HTTPS.
const light = "light.office";
const previous = join(fixture, "previous", "custom_components");
const broken = join(fixture, "broken", "custom_components");
const validated = join(fixture, "validated", "custom_components");
const d1 = join(fixture, "d1", "custom_components");
const fixed = join(fixture, "d2", "custom_components");
const d3 = join(fixture, "d3", "custom_components");
const d31 = join(workspace, "custom_components");
const liveConfig = join(fixture, "config");
const assetDirectory = (root) => join(root, "smart_led_manager", "frontend");
const entry = "visual-editor-panel.mjs";
const controls = "rule-controls.mjs";
const legacy = "/smart_led_manager_frontend/";
const current = "/api/smart_led_manager/frontend/";
const hash = (body) => createHash("sha256").update(body).digest("hex");
const oldControls = hash(await readFile(join(assetDirectory(previous), controls)));
const newControls = hash(await readFile(join(assetDirectory(broken), controls)));
assert.notEqual(oldControls, newControls);
await mkdir(output, { recursive: true });
const phases = [];
async function record(phase, details) {
  phases.push({ phase, ...details });
  await writeFile(join(output, "upgrade.json"), JSON.stringify({ core: "2026.11.3", phases }, null, 2));
  console.log("Cache regression:", phase);
}

let container;
async function boot(trace, name, root, {config = liveConfig, backup} = {}) {
  trace.phase(name);
  if (container) {
    trace.note("core.stop-request", { container }, true);
    await docker("docker", ["stop", "--time", "20", container]);
    trace.note("core.stopped", { container }, true);
  }
  if (backup) {
    await mkdir(backup, {recursive: true});
    await docker("sudo", ["cp", "-a", config + "/.", backup]);
  }
  const next = "slm-upgrade-" + name;
  const image = "ghcr.io/home-assistant/home-assistant:2026.11.3";
  trace.note("core.start-request", { container: next, image }, true);
  await docker("docker", [
    "run", "--detach", "--name", next, "--label", "slm-upgrade-test=true",
    "--publish", "127.0.0.1:8123:8123",
    "--volume", config + ":/config",
    "--volume", root + ":/config/custom_components:ro",
    image,
  ]);
  container = next;
  const { stdout } = await docker("docker", ["inspect", "--format", "{{.Image}}", container]);
  trace.note("core.started", { container, image, digest: stdout.trim() }, true);
}

const responses = new Map();
const finished = new Set();
const errors = [];
await withCiTrace(join(output, "ci-browser-update.json"), runUpgrade);

async function runUpgrade(trace) {
  await boot(trace, "previous", previous);
  return withPanelBrowser({
  chrome,
  origin,
  trace,
  async prepare(api) {
    await api("/api/states/" + light, {
      state: "off", attributes: { friendly_name: "Luz Oficina", supported_color_modes: ["rgb"] },
    });
    return [light];
  },
  onEvent({ method, params }) {
    if (method === "Network.responseReceived") {
      const path = new URL(params.response.url).pathname;
      if (path.startsWith(legacy) || path.startsWith(current)) responses.set(path, params);
    }
    if (method === "Network.loadingFinished") finished.add(params.requestId);
    if (method === "Runtime.exceptionThrown") {
      errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    }
    if (method === "Runtime.consoleAPICalled" && params.type === "error") {
      const message = params.args.map((arg) => arg.description ?? arg.value).join(" ");
      if (message.includes("smart-led-manager") || message.includes(controls)) errors.push(message);
    }
  },
}, async ({ api, run, send, entryId, panelUrl }) => {
  const ws = (name, fields = {}) => run(`deepFind('home-assistant').hass.callWS(${JSON.stringify({
    type: "smart_led_manager/" + name, entry_id: entryId, ...fields,
  })})`);
  async function ready(revision) {
    return waitFor(async () => {
      const status = await ws("editor/status");
      return status.status === "ready" && (!revision || status.applied_revision === revision) && status;
    }, "applied integration options", 50);
  }
  async function edit(command, fields) {
    const { applied_revision: revision } = await ready();
    const result = await ws(command, { revision, ...fields });
    await ready(result.revision);
    return result;
  }
  async function restart(name, root, configuration) {
    // Park the same tab while Core is down to avoid reconnect requests from the old page.
    await send("Page.navigate", { url: "about:blank" });
    await waitFor(() => run("location.href === 'about:blank'"), "the parked tab");
    await boot(trace, name, root, configuration);
    await waitFor(async () => {
      try {
        const entries = await api("/api/config/config_entries/entry?domain=smart_led_manager");
        return entries.some((item) => item.entry_id === entryId && item.state === "loaded");
      } catch { return false; }
    }, "the same ConfigEntry after Core restart", 150);
    trace.note("core.config-entry-loaded", {}, true);
    responses.clear();
    finished.clear();
    errors.length = 0;
    await send("Page.navigate", { url: panelUrl });
  }
  async function reload() {
    await run("window.slmUpgradeBeforeReload = true");
    responses.clear();
    finished.clear();
    errors.length = 0;
    await send("Page.reload");
    await waitFor(async () => {
      try {
        return await run("location.href === " + JSON.stringify(panelUrl) + " && !window.slmUpgradeBeforeReload");
      } catch (error) {
        if (!/Cannot find (?:default )?execution context|Cannot find context|Execution context was destroyed|Inspected target navigated/.test(error.message)) throw error;
        return false;
      }
    }, "a new document after the normal reload");
  }
  async function loaded() {
    const page = await waitFor(() => run(`(() => {
      const editor = typeof panel === "function" && panel();
      if (!editor?.shadowRoot?.querySelector(".slm-tile")) return null;
      return { cards: editor.shadowRoot.querySelectorAll(".slm-tile").length, url: location.href, entryId: editor._entryId };
    })()`), "the five cards", 60);
    assert.deepEqual(page, { cards: 5, url: panelUrl, entryId });
    await ready();
    trace.note("core.frontend-ready", { cards: page.cards }, true);
  }
  async function fetchedAsset(path) {
    const collected = await waitFor(() => {
      const response = responses.get(path);
      return response && finished.has(response.requestId) && response;
    }, path, 30);
    const { body, base64Encoded } = await send("Network.getResponseBody", { requestId: collected.requestId });
    return { response: collected.response, sha256: hash(Buffer.from(body, base64Encoded ? "base64" : "utf8")) };
  }
  async function graph(root, versioned) {
    await loaded();
    const path = await waitFor(() => [...responses.keys()].find((name) => name.endsWith("/" + entry)), "the entry module request");
    const prefix = path.slice(0, -entry.length);
    if (versioned) {
      assert.ok(prefix.startsWith(current));
      assert.match(prefix.slice(current.length), /^[a-f0-9]{64}\/$/);
    } else assert.equal(prefix, legacy);
    const modules = {};
    for (const name of (await readdir(assetDirectory(root))).filter((file) => file.endsWith(".mjs"))) {
      const { response, sha256 } = await fetchedAsset(prefix + name);
      assert.equal(response.status, 200);
      assert.equal(sha256, hash(await readFile(join(assetDirectory(root), name))), name);
      modules[name] = sha256;
    }
    assert.deepEqual([...responses.keys()].sort(), Object.keys(modules).map((name) => prefix + name).sort());
    assert.deepEqual(errors, []);
    return { prefix, modules };
  }
  async function nativeCache() {
    await waitFor(() => run("!!navigator.serviceWorker?.controller"), "the native Home Assistant service worker", 90);
    trace.note("core.native-worker-controls-document", {}, true);
    const digest = await waitFor(() => run(`(async () => {
      const cache = await caches.open("file-cache");
      const response = await cache.match(${JSON.stringify(legacy + controls)});
      if (!response) return null;
      const digest = await crypto.subtle.digest("SHA-256", await response.arrayBuffer());
      return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    })()`), "the C.2.5 module in Workbox CacheStorage");
    assert.equal(digest, oldControls);
    return digest;
  }

  // The first visit can occur before the HA worker claims the tab.
  await waitFor(() => run("!!navigator.serviceWorker?.controller"), "the HA service worker", 90);
  await reload();
  await record("C.2.5 warm", { ...await graph(previous, false), cachedControls: await nativeCache() });
  const zone = (await edit("admin/mutate", {
    kind: "zone", operation: "create", item: { name: "Oficina", targets: [light] },
  })).item;
  const mode = (await edit("admin/mutate", {
    kind: "mode", operation: "create", item: {
      name: "Cine", zone_id: zone.zone_id, targets: [light], rgb_color: [102, 51, 255], brightness: 64, priority: 60,
    },
  })).item;
  const notice = (await edit("smart_rules/mutate", {
    operation: "create", rule: { type: "notice", name: "Aviso de prueba", targets: [light], rgb_color: [255, 128, 0], duration: 5 },
  })).rule;
  await ws("admin/mode", { revision: (await ready()).applied_revision, mode_id: mode.mode_id, active: true });
  async function savedConfiguration() {
    const { admin } = await ws("admin/get");
    const { rules } = await ws("smart_rules/get");
    return {
      managed: admin.managed, zones: admin.zones, modes: admin.modes,
      selectedMode: admin.status[zone.zone_id].selected_mode_id,
      rules: rules.map(({ rule }) => rule),
    };
  }
  const original = await savedConfiguration();
  assert.equal(original.selectedMode, mode.mode_id);
  assert.deepEqual(original.rules.map(({ id }) => id), [notice.id]);
  async function checkConfiguration(preference) {
    await ready();
    assert.deepEqual(await savedConfiguration(), original);
    assert.equal((await ws("admin/get")).admin.preferences.tie_breaker, preference);
  }
  async function priorities() {
    await run("click('[data-admin-view=settings]'); click('[data-settings-view=priorities]')");
    await waitFor(() => run("!!pick('[data-save]:enabled')"), "priority preferences");
  }

  await restart("fixed", fixed);
  const upgraded = await graph(fixed, true);
  assert.equal(await nativeCache(), oldControls);
  await checkConfiguration("newest");
  await priorities();
  await run("click('[data-back=top]')");
  assert.ok(await run("!!pick('[data-settings-view=priorities]')"));
  await run("click('[data-home=top]')");
  await loaded();
  await priorities();
  const changeAndExit = "change('[data-path=tie_breaker]', 'oldest', 'change'); click('[data-home=top]')";
  await run(changeAndExit);
  assert.ok(await run("pick('[data-exit-dialog]').open"));
  await run("click('[data-exit-continue]')");
  assert.ok(await run("pick('[data-path=tie_breaker]').value === 'oldest' && panel().shadowRoot.activeElement === pick('[data-home=top]')"));
  await run("click('[data-home=top]'); click('[data-exit-discard]')");
  await loaded();
  await checkConfiguration("newest");
  await priorities();
  await run(changeAndExit + "; click('[data-exit-save]')");
  await waitFor(() => run("!!pick('.slm-tile') && !!pick('.notice')"), "confirmed save after the update");
  await checkConfiguration("oldest");
  assert.deepEqual(errors, []);
  await record("warm update from C.2.5", { ...upgraded, cards: 5, navigation: true, draftGuard: true, saveConfirmed: true, preservedConfiguration: true, javascriptErrors: errors.length });

  await reload();
  assert.deepEqual(await graph(fixed, true), upgraded);
  await checkConfiguration("oldest");
  await record("normal reload", { prefix: upgraded.prefix, preservedConfiguration: true, javascriptErrors: errors.length });

  await restart("rollback", previous);
  await record("rollback to C.2.5", { ...await graph(previous, false), cachedControls: await nativeCache() });
  await checkConfiguration("oldest");

  await restart("broken", broken);
  const stale = await fetchedAsset(legacy + controls);
  let brokenEntry;
  await waitFor(() => {
    const received = responses.get(legacy + entry);
    if (!received?.response.url.endsWith("?v=0.1.0-alpha.3-c2.6")) return false;
    brokenEntry = received.response.url;
    return true;
  }, "the original C.2.6 entry URL");
  assert.equal(stale.response.fromServiceWorker, true);
  assert.equal(stale.response.serviceWorkerResponseSource, "cache-storage");
  assert.equal(stale.sha256, oldControls);
  const server = await fetch(origin + legacy + controls);
  assert.ok(server.ok);
  const serverControls = hash(Buffer.from(await server.arrayBuffer()));
  assert.equal(serverControls, newControls);
  const symptom = await run(`import(${JSON.stringify(brokenEntry)}).then(() => "", (error) => error.message)`);
  assert.match(symptom, /rule-controls\.mjs.*does not provide an export named 'panelNavigation'/);
  assert.ok(await run("location.pathname === '/smart-led-manager-editor' && !pick('.slm-tile')"));
  await record("original C.2.6 defect", {
    symptom, path: new URL(brokenEntry).pathname, servedBy: stale.response.serviceWorkerResponseSource,
    cachedControls: stale.sha256, serverControls, cards: 0,
  });

  await restart("fixed-again", fixed);
  assert.deepEqual(await graph(fixed, true), upgraded);
  await checkConfiguration("oldest");
  await record("second update", { ...upgraded, cards: 5, preservedConfiguration: true, javascriptErrors: errors.length });

  await restart("validated", validated);
  const approved = await graph(validated, true);
  assert.notEqual(approved.prefix, upgraded.prefix);
  await checkConfiguration("oldest");
  assert.equal((await ws("admin/get")).admin.recovery, undefined);
  await restart("d1", d1);
  const d1Graph = await graph(d1, true);
  assert.notEqual(d1Graph.prefix, upgraded.prefix);
  await checkConfiguration("oldest");
  const recovery = (await ws("admin/get")).admin.recovery;
  assert.deepEqual(recovery, {
    profile: "balanced", attempts: 8, initial: 5, max: 60, resync: true,
    verify: false, settle: 5,
  });
  await run("click('[data-admin-view=settings]'); click('[data-settings-view=recovery]')");
  await waitFor(() => run("pick('[data-path=profile]')?.value === 'balanced'"), "the upgraded recovery page");
  await run("change('[data-path=profile]', 'basic', 'change'); click('[data-save]')");
  await waitFor(() => run("!!pick('.notice') && !!pick('[data-settings-view=recovery]')"), "confirmed recovery save after warm update");
  const basic = { ...recovery, profile: "basic", attempts: 3, initial: 10, max: 60 };
  assert.deepEqual((await ws("admin/get")).admin.recovery, basic);
  await restart("rollback-d1", validated);
  assert.deepEqual(await graph(validated, true), approved);
  await checkConfiguration("oldest");
  await restart("d1-again", d1);
  assert.deepEqual(await graph(d1, true), d1Graph);
  await checkConfiguration("oldest");
  assert.deepEqual((await ws("admin/get")).admin.recovery, basic);
  assert.deepEqual(errors, []);
  await record("approved C.2.6 to D.1 with rollback and repeated upgrade", {
    previousPrefix: approved.prefix, prefix: d1Graph.prefix, modules: d1Graph.modules,
    cards: 5, preservedConfiguration: true, preservedRecovery: true, javascriptErrors: errors.length,
  });

  await restart("d2", fixed);
  assert.deepEqual(await graph(fixed, true), upgraded);
  await checkConfiguration("oldest");
  assert.deepEqual((await ws("admin/get")).admin.recovery, basic);
  await run("click('[data-rules]'); click('[data-smart-category=notifications]')");
  await waitFor(() => run("!!pick('[data-edit]')"), "the migrated D.1 notice");
  await run("click('[data-edit]')");
  assert.ok(await run("pick('[data-temporal-policy=real_time]').checked && !pick('[data-path=max_wait]')"));
  await run("click('[data-temporal-policy=resume]'); click('[data-boolean=pause_unavailable]'); click('[data-save]')");
  await waitFor(() => run("!!pick('.notice') && !!pick('[data-create]')"), "confirmed D.2 notice save");
  const d2Config = await savedConfiguration();
  assert.deepEqual(d2Config.rules.map(({id, temporary_policy, max_wait, pause_unavailable}) =>
    ({id, temporary_policy, max_wait, pause_unavailable})),
  [{id:notice.id, temporary_policy:"resume", max_wait:300, pause_unavailable:true}]);
  await restart("rollback-d2", d1);
  assert.deepEqual(await graph(d1, true), d1Graph);
  assert.deepEqual((await ws("admin/get")).admin.recovery, basic);
  assert.deepEqual((await savedConfiguration()).rules.map(({id})=>id), [notice.id]);
  await restart("d2-again", fixed);
  assert.deepEqual(await graph(fixed, true), upgraded);
  assert.deepEqual(await savedConfiguration(), d2Config);
  assert.deepEqual((await ws("admin/get")).admin.recovery, basic);
  assert.deepEqual(errors, []);
  await record("approved D.1 to D.2 with rollback and repeated upgrade", {
    previousPrefix:d1Graph.prefix, prefix:upgraded.prefix, modules:upgraded.modules,
    cards:5, preservedConfiguration:true, preservedRecovery:true,
    preservedTemporalPolicy:true, javascriptErrors:errors.length,
  });

  await restart("d3", d3);
  const d3Graph = await graph(d3, true);
  assert.notEqual(d3Graph.prefix, upgraded.prefix);
  const fullConfiguration = await savedConfiguration();
  const stripD3Fields = ({switch_name, switch_include_zone, switch_aliases, ...legacy}) => legacy;
  assert.deepEqual({...fullConfiguration, modes:fullConfiguration.modes.map(stripD3Fields)}, d2Config);
  const d3Mode = {...fullConfiguration.modes[0], expose_switch:true, switch_name:"Cine en oficina",
    switch_include_zone:true, switch_aliases:["Cine oficina"]};
  await edit("admin/mutate", {kind:"mode", operation:"update", item_id:mode.mode_id, item:d3Mode});
  const d3Config = await savedConfiguration();
  assert.deepEqual(d3Config.modes, [d3Mode]);
  assert.deepEqual(d3Config.rules, d2Config.rules);
  await reload();
  assert.deepEqual(await graph(d3, true), d3Graph);
  assert.deepEqual(await savedConfiguration(), d3Config);
  await restart("rollback-d3", fixed);
  assert.deepEqual(await graph(fixed, true), upgraded);
  assert.deepEqual(await savedConfiguration(), {...d3Config, modes:d3Config.modes.map(stripD3Fields)});
  await restart("d3-again", d3);
  assert.deepEqual(await graph(d3, true), d3Graph);
  assert.deepEqual(await savedConfiguration(), d3Config);
  assert.deepEqual((await ws("admin/get")).admin.recovery, basic);
  assert.deepEqual(errors, []);
  await record("approved D.2 to D.3 with rollback and repeated upgrade", {
    previousPrefix:upgraded.prefix, prefix:d3Graph.prefix, modules:d3Graph.modules,
    cards:5, preservedConfiguration:true, preservedRecovery:true, preservedTemporalPolicy:true,
    preservedSwitchSettings:true, javascriptErrors:errors.length,
  });

  const compatibleBackup = join(fixture, "d3-compatible-config");
  await restart("d31", d31, {backup:compatibleBackup});
  const d31Graph = await graph(d31, true);
  assert.notEqual(d31Graph.prefix, d3Graph.prefix);
  assert.deepEqual(await savedConfiguration(), {
    ...d3Config, modes:d3Config.modes.map((saved) => ({...saved, turn_on:true})),
  });
  const offMode = (await edit("admin/mutate", {
    kind:"mode", operation:"create", item:{zone_id:zone.zone_id, name:"Apagado de prueba", targets:[light], turn_on:false},
  })).item;
  await ws("admin/mode", {revision:(await ready()).applied_revision, mode_id:offMode.mode_id, active:true});
  const offConfiguration = await savedConfiguration();
  assert.equal(offConfiguration.selectedMode, offMode.mode_id);
  assert.equal(offConfiguration.modes.find((item) => item.mode_id === offMode.mode_id).turn_on, false);
  await reload();
  assert.deepEqual(await graph(d31, true), d31Graph);
  assert.deepEqual(await savedConfiguration(), offConfiguration);

  const d31Backup = join(fixture, "d31-config");
  // Core is stopped before copying the runtime data. D.3 is only mounted
  // over the compatible backup made before any off definition existed.
  await restart("save-d31", d31, {backup:d31Backup});
  assert.deepEqual(await graph(d31, true), d31Graph);
  assert.deepEqual(await savedConfiguration(), offConfiguration);
  await restart("restore-d3-config", d3, {config:compatibleBackup});
  assert.deepEqual(await graph(d3, true), d3Graph);
  assert.deepEqual(await savedConfiguration(), d3Config);
  assert.deepEqual(errors, []);
  await restart("restore-d31-config", d31, {config:d31Backup});
  assert.deepEqual(await graph(d31, true), d31Graph);
  assert.deepEqual(await savedConfiguration(), offConfiguration);
  assert.deepEqual((await ws("admin/get")).admin.recovery, basic);
  assert.deepEqual(errors, []);
  await record("D.3 to D.3.1 with isolated compatible D.3 and D.3.1 configuration restores", {
    previousPrefix:d3Graph.prefix, prefix:d31Graph.prefix, modules:d31Graph.modules,
    cards:5, compatibleD3Backup:true, separateD31Backup:true, sameBrowserProfile:true,
    restoredOffModeAndSelection:true, preservedRecovery:true, javascriptErrors:errors.length,
  });
  const brightness = await checkHistoricalBrightness({
    api, ws, restart, loaded, command: docker, workspace, fixture, config: compatibleBackup, current: d31, light,
  });
  await record("B.1 to B.2 with unchanged native scripts and automations", brightness);
});
}
