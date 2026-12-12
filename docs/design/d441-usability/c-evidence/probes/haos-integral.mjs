// Optional integration probe for the fresh, loopback-only D.4.4.1-C VirtualBox VM.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { waitFor, withPanelBrowser } from "../../../../../tests/frontend/ha-browser-session.mjs";
import { connectDevTools } from "../../../../../tests/frontend/ha-chromium.mjs";
import { withCiTrace } from "../../../../../tests/frontend/ha-ci-trace.mjs";

const [chrome, output, vbox, vm, runMode = "lifecycle"] = process.argv.slice(2);
assert.ok(["lifecycle", "raw-only", "selectors-only"].includes(runMode));
const rawOnly = runMode !== "lifecycle";
assert.ok(chrome && output && vbox && /^[a-f0-9-]{36}$/.test(vm), "Pass browser, evidence directory, VBoxManage and disposable VM UUID");
const origin = "http://127.0.0.1:18126";
const oldSha = "ea39287f7a8f508966c4c48f68470ad6b024684e";
const candidate = "dab1c5e47c059128683573c060bcf80fa783e8ba";
const path = "custom_components/smart_led_manager/frontend/visual-editor-panel.mjs";
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const oldAsset = digest(execFileSync("git", ["show", oldSha + ":" + path]));
const newAsset = digest(execFileSync("git", ["show", candidate + ":" + path]));
assert.notEqual(oldAsset, newAsset);

const vmInfo = execFileSync(vbox, ["showvminfo", vm, "--machinereadable"], { encoding: "utf8" });
assert.match(vmInfo, /^name="SLM-D441C-Lab"$/m);
assert.match(vmInfo, /127\.0\.0\.1,18126/);
await mkdir(output, { recursive: true });
const evidence = { environment: "clean HAOS VirtualBox, official Demo", core: null, oldSha, candidate,
  component: "1de2fd0726d74941ebbccd0af535c0ba4128f2ef", oldAsset, newAsset, checks: [] };
async function note(id, result, detail) {
  evidence.checks.push({ id, result, utc: new Date().toISOString(), detail });
  await writeFile(join(output, "haos-probe.json"), JSON.stringify(evidence, null, 2) + "\n");
  console.log(id, result);
}
async function check(id, exercise) {
  try { await note(id, "Aprobada", await exercise()); }
  catch (error) { await note(id, "Fallida", { error: String(error.message).slice(0, 450) }); }
}

let a, b, c;
await withCiTrace(join(output, "haos-probe-trace.json"), (trace) => withPanelBrowser({
  chrome, origin, trace,
  async prepare(api) {
    evidence.core = (await api("/api/config")).version;
    assert.equal(evidence.core, "2026.12.2");
    const lights = await waitFor(async () => {
      const entities = (await api("/api/states")).filter(({ entity_id }) => entity_id.startsWith("light."));
      return entities.length >= 3 && entities;
    }, "three Demo lights in the clean HAOS fixture", 90);
    const colorLight = lights.find(({ attributes }) =>
      attributes.supported_color_modes?.some((color) => ["rgb", "rgbw", "rgbww", "hs", "xy"].includes(color)));
    assert.ok(colorLight, "Demo fixture has a color light");
    a = colorLight.entity_id;
    [b, c] = lights.filter(({ entity_id }) => entity_id !== a).map(({ entity_id }) => entity_id);
    evidence.fixtures = { a, b, c, authorized: [a, b] };
    return [a, b];
  },
}, async ({ api, run, send, entryId, panelUrl, devtoolsOrigin, trace }) => {
  const ws = (name, fields = {}) => run("deepFind('home-assistant').hass.callWS(" + JSON.stringify({
    type: "smart_led_manager/" + name, entry_id: entryId, ...fields,
  }) + ")");
  const act = (name, data) => api("/api/services/smart_led_manager/" + name, data);
  const admin = async () => (await ws("admin/get")).admin;
  const diag = async () => (await ws("admin/diagnostics")).runtime;
  const applied = (revision) => waitFor(async () => {
    const state = await ws("editor/status");
    return state.status === "ready" && (!revision || state.applied_revision === revision) && state.applied_revision;
  }, "applied configuration", 60);
  async function mutate(kind, operation, fields = {}) {
    const receipt = await ws("admin/mutate", { revision: await applied(), kind, operation, ...fields });
    await applied(receipt.revision);
    return receipt.item;
  }
  const save = (kind, item) => mutate(kind, "create", { item });
  const modePrefix = (id) => "smart_led_manager:mode:" + id;
  const asset = async () => {
    const url = await waitFor(() => run("performance.getEntriesByType('resource').map(x=>x.name).find(url=>url.includes('/visual-editor-panel.mjs'))"), "loaded entry asset");
    const bytes = await run("fetch(" + JSON.stringify(url) + ").then(r=>r.arrayBuffer()).then(x=>Array.from(new Uint8Array(x)))");
    return { digest: digest(Buffer.from(bytes)), path: new URL(url).pathname };
  };
  const click = (selector) => run("click(" + JSON.stringify(selector) + ")");
  const visible = (selector) => waitFor(() => run("!!pick(" + JSON.stringify(selector) + ")"), selector);
  async function openPanel() {
    await send("Page.navigate", { url: panelUrl });
    await waitFor(() => run("typeof pick === 'function' && document.readyState === 'complete' && pickAllTiles()"), "five center cards", 60);
    assert.equal(await run("panel()._entryId"), entryId);
  }
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "function pickAllTiles() {return panel()?.shadowRoot?.querySelectorAll('.slm-tile').length === 5;}" });
  async function reboot(stage) {
    assert.ok(["upgrade", "restart", "rollback", "switch-back"].includes(stage));
    trace.phase(stage);
    await send("Page.navigate", { url: "about:blank" });
    await waitFor(() => run("location.href === 'about:blank'"), "park test tab");
    execFileSync(vbox, ["controlvm", vm, "keyboardputstring", "sh /tmp/slm-c.sh " + stage], { stdio: "ignore" });
    execFileSync(vbox, ["controlvm", vm, "keyboardputscancode", "1c", "9c"], { stdio: "ignore" });
    let offline = 0;
    await waitFor(async () => {
      try {
        await fetch(origin + "/api/onboarding", { redirect: "manual", signal: AbortSignal.timeout(1800) });
        offline = 0;
      } catch { offline++; }
      return offline >= 2;
    }, "transport closes while Core is stopped in the isolated guest", 60);
    await waitFor(async () => {
      try {
        const entries = await api("/api/config/config_entries/entry?domain=smart_led_manager");
        return entries.some((item) => item.entry_id === entryId && item.state === "loaded");
      } catch { return false; }
    }, "identical loaded ConfigEntry following " + stage, 180);
    assert.equal((await api("/api/config")).version, evidence.core);
    await openPanel();
    await applied();
    return asset();
  }
  assert.equal((await asset()).digest, rawOnly ? newAsset : oldAsset);
  const zone = await save("zone", { name: "Zona C A", targets: [a] });
  const zoneB = await save("zone", { name: "Zona C B", targets: [b] });
  const base = await save("mode", { name: "Base C", zone_id: zone.zone_id, targets: [a],
    priority: 20, brightness: 127, rgb_color: [0, 60, 255] });
  const alternate = await save("mode", { name: "Base C", zone_id: zoneB.zone_id, targets: [b],
    priority: 20, brightness: 128, rgb_color: [20, 180, 90] });

  if (runMode === "selectors-only") {
    await check("D441-13/new-mode-while-native-script-open", async () => {
      const path = "/api/config/script/config/slm_d441c_selector";
      const service = "smart_led_manager.activate_mode";
      const route = origin + "/config/script/edit/slm_d441c_selector";
      await api(path, { alias: "Catálogo D441-C", sequence: [{ action: service, data: { mode_id: base.mode_id } }] });
      const original = await api(path);
      const row = "deepFind('ha-automation-action-row')";
      const toggle = row + ".shadowRoot.querySelector('ha-automation-row').click()";
      const selector = "deepFind('ha-selector-select')";
      const options = () => run(selector + "?.selector?.select?.options ?? []");
      async function nativeReady() {
        await waitFor(() => run("typeof deepFind === 'function' && " + row + "?.action?.action === " +
          JSON.stringify(service)), "native action row");
        if (!await run("!!" + selector)) await run(toggle);
        await waitFor(() => run("!!" + selector + "?.selector"), "native action dropdown");
      }
      await send("Page.navigate", { url: route });
      await nativeReady();
      const old = await options();
      assert.ok(old.some((item) => item.value === base.mode_id));
      const { targetId } = await send("Target.createTarget", { url: panelUrl, background: true });
      const target = await waitFor(async () => {
        const reply = await fetch(devtoolsOrigin + "/json/list");
        return (await reply.json()).find((item) => item.id === targetId && item.webSocketDebuggerUrl);
      }, "another tab of the same profile");
      const second = await connectDevTools(target, trace);
      try {
        const user = await waitFor(() => second.run("document.querySelector('home-assistant')?.hass?.user?.id"), "same session second tab");
        assert.equal(user, await run("deepFind('home-assistant').hass.user.id"));
        await waitFor(() => second.run("!!document.querySelector('home-assistant')?.hass?.connected"), "second tab connected");
        const revision = await applied();
        const payload = { type: "smart_led_manager/admin/mutate", entry_id: entryId, revision,
          kind: "mode", operation: "create", item: { name: "Selector alta C", zone_id: zone.zone_id, targets: [a] } };
        const created = await second.run("document.querySelector('home-assistant').hass.callWS(" + JSON.stringify(payload) + ")");
        await applied(created.revision);
        const id = created.item.mode_id;
        const label = "Selector alta C — Zona C A";
        const services = await run("deepFind('home-assistant').hass.callWS({type:'get_services'}).then(({smart_led_manager:s})=>['activate_mode','deactivate_mode','set_zone_mode'].map(k=>s[k].fields.mode_id.selector.select.options))");
        assert.ok(services.every((group) => group.some((item) => item.value === id && item.label === label)));
        const read = async () => (await options()).find((item) => item.value === id)?.label ?? null;
        const open = await read();
        await run(toggle);
        await waitFor(() => run("!" + selector), "closed native action");
        await nativeReady();
        const reopened = await read();
        await run("window.slmSelectorBeforeReload = true");
        await send("Page.reload", { ignoreCache: false });
        await waitFor(() => run("document.readyState === 'complete' && !window.slmSelectorBeforeReload"), "new document after normal reload");
        await nativeReady();
        const reloaded = await read();
        assert.equal(reloaded, label);
        assert.deepEqual(await api(path), original);
        return { id, revisionBefore: revision, revisionAfter: created.revision, open, reopened, reloaded,
          minimum: open === label ? "A" : reopened === label ? "B" : "C", core: evidence.core, scriptUntouched: true };
      } finally {
        second.close();
        await send("Target.closeTarget", { targetId });
      }
    });
    await check("D441-23/native-drawer-stable", async () => {
      await openPanel();
      await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
      const menu = "[data-ha-menu]";
      await visible(menu);
      const drawer = "deepFind('home-assistant-main')?.shadowRoot.querySelector('ha-drawer')";
      await waitFor(() => run(drawer + "?.type === 'modal' && pick('main').clientWidth >= 358"), "native mobile shell");
      await click(menu);
      await waitFor(() => run("(() => { const d = " + drawer + "; const box = d?.shadowRoot.querySelector('wa-drawer')?.shadowRoot.querySelector('[part=dialog]');" +
        " return d?.open === true && !!box && box.getBoundingClientRect().left >= -1 && !box.getAnimations({subtree:true}).some(a=>a.playState==='running'); })()"), "native open drawer after motion");
      assert.ok(await run("!!deepFind('#sidebar-panel-map')"));
      await run("document.fonts.ready.then(() => true)");
      const { data } = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
      await writeFile(join(output, "native-drawer-stable.png"), Buffer.from(data, "base64"));
      return { width: 390, height: 844, theme: "dark", sidebar: "native", reference: "native-drawer-stable.png" };
    });
    return;
  }
  const raws = [1, 2, 127, 128, 254, 255];
  const legacyModes = [];
  for (const brightness of raws) {
    legacyModes.push(await save("mode", { name: "Raw " + brightness, zone_id: zone.zone_id, targets: [a],
      priority: 50, brightness, rgb_color: [96, 65, 204] }));
  }
  const prefer = { ...(await admin()).preferences, tie_breaker: "oldest" };
  await mutate("priorities", "save", { item: prefer });
  await act("activate_mode", { mode_id: base.mode_id });
  await act("activate_mode", { mode_id: alternate.mode_id });
  const script = "/api/config/script/config/slm_d441c";
  await api(script, { alias: "Activar Base C", sequence: [{
    action: "smart_led_manager.activate_mode", data: { mode_id: base.mode_id },
  }] });
  async function snapshot() {
    const current = await admin();
    return { managed: [...current.managed].sort(), zones: current.zones, modes: current.modes.map(({mode_id, name, zone_id, brightness, rgb_color, targets, priority, turn_on, expose_switch}) =>
      ({mode_id, name, zone_id, brightness, rgb_color, targets, priority, turn_on, expose_switch})),
      selection: [zone.zone_id, zoneB.zone_id].map((id) => current.status[id].selected_mode_id),
      preferences: current.preferences, script: await api(script) };
  }
  const baseline = await snapshot();
  if (!rawOnly) {
    await note("D441-24/historical-fixture", "Aprobada", { frontend: await asset(),
      snapshot: digest(JSON.stringify(baseline)), raw: raws, selection: baseline.selection });
    const equality = (observed, expected) => {
      assert.deepEqual(observed, expected);
      return digest(JSON.stringify(observed));
    };
    const installed = await reboot("upgrade");
    assert.equal(installed.digest, newAsset);
    await note("D441-24/upgrade", "Aprobada", { frontend: installed, snapshot: equality(await snapshot(), baseline), selection: baseline.selection, raw: raws });
    const rollback = await reboot("rollback");
    assert.equal(rollback.digest, oldAsset);
    await note("D441-24/rollback", "Aprobada", { frontend: rollback, snapshot: equality(await snapshot(), baseline),
      sameProfile: true, backedUpConfigEntry: true });
    const restored = await reboot("switch-back");
    assert.equal(restored.digest, newAsset);
    await note("D441-24/return", "Aprobada", { frontend: restored, snapshot: equality(await snapshot(), baseline) });
  }

  // Each read/operation is bound to the single disposable ConfigEntry.
  await check("D441-10/graphic-non-brightness-save", async () => {
    for (const pass of [1, 2]) {
      for (let i = 0; i < raws.length; i++) {
        await openPanel();
        await click("[data-admin-view=modes]");
        const button = '[data-admin-edit="' + legacyModes[i].mode_id + '"]';
        await visible(button);
        await click(button);
        await visible("[data-path=name]");
        const name = "Raw confirmado " + raws[i] + " revisión " + pass;
        await run("change('[data-path=name]'," + JSON.stringify(name) + ",'input')");
        await click("[data-save]");
        await visible(button);
        await applied();
        const mode = (await admin()).modes.find((item) => item.mode_id === legacyModes[i].mode_id);
        assert.equal(mode.name, name);
        assert.equal(mode.brightness, raws[i]);
      }
    }
    const restart = await reboot("restart");
    assert.equal(restart.digest, newAsset);
    const after = await admin();
    assert.deepEqual(legacyModes.map((item) => after.modes.find((mode) => mode.mode_id === item.mode_id).brightness), raws);
    return { raws, modeIds: legacyModes.map((item) => item.mode_id), passes: 2, sameIds: true, coreRestart: true };
  });

  if (rawOnly) return;

  await check("D441-14/zone-and-mode-renaming", async () => {
    const original = await api(script);
    await mutate("zone", "update", { item_id: zone.zone_id, item: { name: "Zona C A renombrada" } });
    await mutate("mode", "update", { item_id: base.mode_id, item: { name: "Base C renombrada" } });
    const list = await run("deepFind('home-assistant').hass.callWS({type:'get_services'}).then(({smart_led_manager:s}) => ['activate_mode','deactivate_mode','set_zone_mode'].map(k=>s[k].fields.mode_id.selector.select.options))");
    for (const options of list) {
      assert.ok(options.some((option) => option.value === base.mode_id && option.label === "Base C renombrada — Zona C A renombrada"));
      assert.ok(options.some((option) => option.value === alternate.mode_id && option.label === "Base C — Zona C B"));
    }
    assert.deepEqual(await api(script), original);
    await act("deactivate_mode", { mode_id: base.mode_id });
    await api("/api/services/script/slm_d441c", {});
    assert.equal((await admin()).status[zone.zone_id].selected_mode_id, base.mode_id);
    return { mode: base.mode_id, zone: zone.zone_id, labels: list.map((l) => l.find((o) => o.value === base.mode_id).label),
      untouchedScript: true, nativePickerRendering: "covered separately by the existing browser run" };
  });

  await check("D441-01-03-04/two-Demo-zones", async () => {
    const unowned = await api("/api/states/" + c);
    const manual = (targets) => act("set_manual_override", { enabled: true, targets, priority: 60,
      rgb_color: [155, 0, 212], brightness: 153 });
    const manualA = "manual:" + a;
    const manualB = "manual:" + b;
    const snapshotManual = async () => (await diag()).requests.find((r) => r.request_id === manualB);
    await manual([a, b]);
    const originalB = await snapshotManual();
    assert.ok(originalB);
    assert.equal((await diag()).winners[a], manualA);
    await openPanel();
    await click("[data-admin-view=settings]");
    await visible("[data-settings-view=diagnostics]");
    await click("[data-settings-view=diagnostics]");
    const release = '[data-release-manual="' + a + '"]';
    await visible(release + ":enabled");
    await click(release);
    await waitFor(async () => (await diag()).winners[a] === modePrefix(base.mode_id), "Base wins again on A");
    assert.deepEqual(await snapshotManual(), originalB);
    assert.deepEqual(await api("/api/states/" + c), unowned);
    assert.ok(!(await diag()).requests.some((r) => r.request_id === manualA));
    await manual([a]);
    const request = "slm-c-masking";
    await act("notify", { request_id: request, name: "Aviso P90 C", targets: [a], priority: 90,
      duration: 18, rgb_color: [255, 0, 0], brightness_pct: 50 });
    const before = (await diag()).requests.find((r) => r.request_id === request);
    assert.ok(before && before.expires_at);
    await click("[data-refresh-diagnostics]");
    await visible(release + ":enabled");
    await click(release);
    await waitFor(async () => !(await diag()).requests.some((r) => r.request_id === manualA), "manual cleared under P90");
    const after = (await diag()).requests.find((r) => r.request_id === request);
    assert.equal(after.expires_at, before.expires_at);
    assert.equal(after.activated_at, before.activated_at);
    assert.equal((await diag()).winners[a], request);
    await waitFor(async () => (await diag()).winners[a] === modePrefix(base.mode_id), "natural expiry returns current Base", 24);
    assert.deepEqual(await snapshotManual(), originalB);
    return { a, b, c, confirmed: true, didNotModifyBOrC: true, request, expires: before.expires_at,
      currentWinnerAfterExpiry: modePrefix(base.mode_id) };
  });
}));
if (evidence.checks.some((row) => row.result !== "Aprobada")) process.exitCode = 1;
