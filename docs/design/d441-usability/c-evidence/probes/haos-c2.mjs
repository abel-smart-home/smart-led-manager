// Disposable, loopback-only HAOS experiment for the remaining D.4.4.1-C checks.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { waitFor, withPanelBrowser } from "../../../../../tests/frontend/ha-browser-session.mjs";
import { connectDevTools } from "../../../../../tests/frontend/ha-chromium.mjs";
import { withCiTrace } from "../../../../../tests/frontend/ha-ci-trace.mjs";

const [chrome, output, vbox, vm, phase = "faults", expectedCore] = process.argv.slice(2);
assert.ok(["faults", "catalog", "matrix"].includes(phase));
const origin = "http://127.0.0.1:" + (phase === "matrix" ? 18127 : 18126);
const git = (...args) => execFileSync("git", args).toString().trim();
const sha = "dab1c5e47c059128683573c060bcf80fa783e8ba";
const tree = git("rev-parse", sha + ":custom_components/smart_led_manager");
assert.equal(tree, "1de2fd0726d74941ebbccd0af535c0ba4128f2ef");
assert.match(execFileSync(vbox, ["showvminfo", vm, "--machinereadable"], { encoding: "utf8" }), /^name="SLM-D441C2-Lab"$/m);
await mkdir(output, { recursive: true });
const evidence = { sha, tree, core: null, results: [] };
const save = () => writeFile(join(output, "checks.json"), JSON.stringify(evidence, null, 2) + "\n");
const ms = (duration) => new Promise((done) => setTimeout(done, duration));
async function shell(command) {
  assert.match(command, /^[A-Za-z0-9_./ -]+$/);
  execFileSync(vbox, ["controlvm", vm, "keyboardputstring", command], { stdio: "ignore" });
  execFileSync(vbox, ["controlvm", vm, "keyboardputscancode", "1c", "9c"], { stdio: "ignore" });
  await ms(450);
}

await withCiTrace(join(output, "browser-trace.json"), (trace) => withPanelBrowser({
  chrome, origin, trace,
  async prepare(api) {
    evidence.core = (await api("/api/config")).version;
    if (phase === "matrix") assert.equal(evidence.core, expectedCore);
    return waitFor(async () => {
      const lights = (await api("/api/states")).filter(({entity_id}) => entity_id.startsWith("light."));
      const a = lights.find(({ attributes }) => attributes.supported_color_modes?.some((mode) => ["rgb", "hs"].includes(mode)));
      const b = a && lights.find(({entity_id}) => entity_id !== a.entity_id);
      return b && [a.entity_id, b.entity_id];
    }, "two installed Demo lights", 90);
  },
}, async ({ api, run, send, entryId, panelUrl, devtoolsOrigin, trace }) => {
  const ws = (name, fields = {}) => run("deepFind('home-assistant').hass.callWS(" + JSON.stringify({
    type: "smart_led_manager/" + name, entry_id: entryId, ...fields,
  }) + ")");
  const act = (name, data) => api("/api/services/smart_led_manager/" + name, data);
  const admin = async () => (await ws("admin/get")).admin;
  const runtime = async () => (await ws("admin/diagnostics")).runtime;
  const current = () => ws("editor/status");
  const applied = (revision) => waitFor(async () => {
    const state = await current();
    return state.status === "ready" && (!revision || state.applied_revision === revision) && state.applied_revision;
  }, "applied configuration", 60);
  async function mutate(kind, operation, fields = {}) {
    const receipt = await ws("admin/mutate", { revision: await applied(), kind, operation, ...fields });
    await applied(receipt.revision);
    return receipt.item;
  }
  const create = (kind, item) => mutate(kind, "create", { item });
  const click = (selector) => run("click(" + JSON.stringify(selector) + ")");
  const present = (selector) => waitFor(() => run("!!pick(" + JSON.stringify(selector) + ")"), selector);
  const change = (selector, value, event = "input") =>
    run("change(" + [selector, String(value), event].map(JSON.stringify).join(",") + ")");
  async function openPanel() {
    await send("Page.navigate", { url: panelUrl });
    await waitFor(() => run("typeof pick === 'function' && panel()?.shadowRoot?.querySelectorAll('.slm-tile').length === 5"), "five cards", 60);
  }
  async function capture(name) {
    const { data } = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
    await writeFile(join(output, name + ".png"), Buffer.from(data, "base64"));
  }
  async function check(id, body) {
    const row = { id, assertions: {}, captures: [] };
    try { row.result = await body(row); }
    catch (error) { row.result = "Interrumpida"; row.error = String(error?.message ?? error).slice(0, 320); }
    evidence.results.push(row);
    await save();
      console.log(id, row.result, row.error ?? "");
  }
  const resource = await run("performance.getEntriesByType('resource').find(({name}) => name.includes('/visual-editor-panel.mjs'))?.name");
  assert.ok(resource);
  const asset = await run("fetch(" + JSON.stringify(resource) + ").then(r=>r.arrayBuffer()).then(x=>Array.from(new Uint8Array(x)))");
  const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
  evidence.asset = digest(Buffer.from(asset));
  assert.equal(evidence.asset, digest(execFileSync("git", ["show", sha + ":custom_components/smart_led_manager/frontend/visual-editor-panel.mjs"])));
  const states = await api("/api/states");
  const a = states.find(({attributes, entity_id}) => entity_id.startsWith("light.") &&
    attributes.supported_color_modes?.some((mode) => ["rgb", "hs"].includes(mode))).entity_id;
  const b = states.find(({entity_id}) => entity_id.startsWith("light.") && entity_id !== a).entity_id;
  const zone = await create("zone", { name: "Zona C2", targets: [a] });
  const base = await create("mode", { name: "Base C2", zone_id: zone.zone_id, targets: [a], brightness: 127, rgb_color: [60, 32, 211] });
  const deleting = await create("mode", { name: "Prueba de borrado C2", zone_id: zone.zone_id, targets: [a], brightness: 128 });
  await act("activate_mode", { mode_id: base.mode_id });
  await save();
  if (phase === "matrix") {
    await check("D441-16/L04", async (row) => {
      const scriptId = "slm_c2_matrix";
      const config = "/api/config/script/config/" + scriptId;
      const route = origin + "/config/script/edit/" + scriptId;
      const nativeAction = "smart_led_manager.activate_mode";
      await api(config, { alias: "Selector nativo C2", sequence: [{ action: nativeAction, data: { mode_id: base.mode_id } }] });
      const initial = await api(config);
      const action = "deepFind('ha-automation-action-row')";
      const selector = "deepFind('ha-selector-select')";
      async function native() {
        await waitFor(() => run("typeof deepFind === 'function' && " + action + "?.action?.action === " + JSON.stringify(nativeAction)), "native action in the script");
        if (!await run("!!" + selector)) {
          await run(`(() => { const card = ${action}; const target = card.shadowRoot.querySelector('ha-automation-row');
            if (target) target.click(); else card.expand(); })()`);
        }
        await waitFor(() => run("!!" + selector + "?.selector"), "native select");
      }
      const label = () => run(`${selector}.selector.select.options.find(({value}) => value === ${JSON.stringify(base.mode_id)})?.label`);
      await click("[data-admin-view=modes]");
      await present("[data-admin-create]");
      await click("[data-back]");
      await present(".slm-tile");
      row.assertions.newProfileAndNavigation = true;
      await send("Page.navigate", { url: route });
      await native();
      assert.equal(await label(), "Base C2 — Zona C2");
      const body = await run("deepFind('ha-automation-action-row').action");
      async function setModeDraft(value) {
        await run(`(() => { const input = ${selector}; input.value = ${JSON.stringify(value)};
          input.dispatchEvent(new CustomEvent('value-changed', { detail: { value: input.value }, bubbles: true, composed: true })); })()`);
      }
      if (expectedCore === "2026.12.0") {
        await setModeDraft(deleting.mode_id);
        row.assertions.changedDraft = await run(action + ".action.data.mode_id") === deleting.mode_id;
      }
      const { targetId } = await send("Target.createTarget", { url: panelUrl, background: true });
      const target = await waitFor(async () => {
        const pages = await (await fetch(devtoolsOrigin + "/json/list")).json();
        return pages.find((item) => item.id === targetId && item.webSocketDebuggerUrl);
      }, "separate tab in the same profile");
      const second = await connectDevTools(target, trace);
      try {
        const revision = await applied();
        const payload = { type: "smart_led_manager/admin/mutate", entry_id: entryId, revision,
          kind: "zone", operation: "update", item_id: zone.zone_id, item: {name:"Nombre publicado C2"} };
        await waitFor(() => second.run("!!document.querySelector('home-assistant')?.hass?.connected"), "second browser tab");
        const receipt = await second.run("document.querySelector('home-assistant').hass.callWS(" + JSON.stringify(payload) + ")");
        await applied(receipt.revision);
        row.assertions.open = await label();
        const currentDraft = await run(action + ".action");
        if (row.assertions.changedDraft) {
          assert.equal(currentDraft.data.mode_id, deleting.mode_id);
          row.assertions.draftPreserved = true;
          await setModeDraft(base.mode_id);
          await waitFor(() => run(action + ".action.data.mode_id === " + JSON.stringify(base.mode_id)), "restore unsaved action to its initial value");
        } else assert.deepEqual(currentDraft, body);
        assert.deepEqual(await api(config), initial);
        await send("Page.reload", { ignoreCache:false });
        await native();
        const reloaded = await label();
        assert.equal(reloaded, "Base C2 — Nombre publicado C2");
        row.assertions.normalReload = reloaded;
        assert.equal(await run(selector + ".value"), base.mode_id);
        assert.deepEqual(await api(config), initial);
        row.assertions.stableId = true;
        await capture("native-after-normal-reload");
        row.captures.push("native-after-normal-reload.png");
      } finally {
        second.close();
        await send("Target.closeTarget", { targetId });
      }
      return "Parcial";
    });
    return;
  }
  if (phase === "catalog") {
    const ruleCatalog = async () => (await ws("smart_rules/get")).rules.map(({ rule }) => rule);
    async function createRule(rule) {
      const result = await ws("smart_rules/mutate", { revision: await applied(), operation: "create", rule });
      await applied(result.revision);
      return result.rule;
    }
    async function smart(category) {
      await openPanel();
      await click("[data-rules]");
      await click("[data-smart-category=" + category + "]");
    }
    const slider = "[data-brightness-input]";
    const field = (path, value, event = "change") => change('[data-path="' + path + '"]', value, event);
    const named = async (name) => (await ruleCatalog()).find((item) => item.name === name);
    async function confirmSave() {
      await present("[data-save]:enabled");
      await click("[data-save]");
      await present(".notice");
      await applied();
    }
    async function openRule(id, category = "smartRules") {
      await smart(category);
      const button = '[data-edit="' + id + '"]';
      await present(button);
      await click(button);
      await present(slider);
    }
    function sensor(id, state, device_class, unit_of_measurement) {
      return api("/api/states/" + id, { state, attributes: { friendly_name: id.slice(7), device_class, unit_of_measurement } });
    }
    const sources = [
      ["sensor.slm_c2_celsius", "21.7", "temperature", "°C"],
      ["sensor.slm_c2_fahrenheit", "70.5", "temperature", "°F"],
      ["sensor.slm_c2_watts", "302.5", "power", "W"],
      ["sensor.slm_c2_kilowatts", "0.31", "power", "kW"],
      ["sensor.slm_c2_humidity", "48.5", "humidity", "%"],
      ["sensor.slm_c2_energy", "1.35", "energy", "kWh"],
    ];
    for (const args of sources) await sensor(...args);
    const cover = states.find(({ entity_id, state }) => entity_id.startsWith("cover.") && state === "closed")?.entity_id;
    const temp = sources[0][0];
    const opt = "/api/config/config_entries/options/flow";
    async function native(step, selection) {
      const initial = await api(opt, { handler: entryId });
      const path = opt + "/" + initial.flow_id;
      const menu = step.endsWith("mode") ? "modes" : "rules";
      assert.equal((await api(path, { next_step_id: menu })).step_id, menu);
      assert.equal((await api(path, { next_step_id: step })).step_id, step);
      const form = await api(path, selection);
      assert.equal(form.type, "form");
      return { path, form };
    }
    function defaultFields(form) {
      return Object.fromEntries(form.data_schema.filter((item) => Object.hasOwn(item, "default"))
        .map(({name, default: value}) => [name, value]));
    }
    async function submit(options, edit) {
      const result = await api(options.path, { ...defaultFields(options.form), ...edit });
      assert.equal(result.type, "create_entry", JSON.stringify(result.errors));
      await applied();
    }
    const stateRule = await createRule({ type: "state", name: "Estado C2", source: cover, state: "open",
      operator: "equals", enabled: false, targets: [b], rgb_color: [81, 41, 192], brightness: 127 });
    await check("D441-09/L03", async (row) => {
      const config = await native("edit_mode", { mode_id: base.mode_id });
      row.assertions.modeOptions = config.form.data_schema.find(({name}) => name === "brightness_intent").selector.select.options;
      assert.deepEqual(row.assertions.modeOptions, ["keep","set","keep_light"]);
      await submit(config, { brightness_intent: "set", brightness_pct: 75 });
      assert.equal((await admin()).modes.find(({mode_id}) => mode_id === base.mode_id).brightness, 191);
      const unset = await native("edit_mode", { mode_id: base.mode_id });
      await submit(unset, { brightness_intent: "keep_light" });
      assert.equal((await admin()).modes.find(({mode_id}) => mode_id === base.mode_id).brightness, null);
      const rule = await native("edit_rule", {rule_id: stateRule.id});
      const ruleOptions = rule.form.data_schema.find(({name}) => name === "brightness_intent").selector.select.options;
      assert.deepEqual(ruleOptions, ["keep","set"]);
      await submit(rule, { brightness_intent: "keep" });
      assert.equal((await named("Estado C2")).brightness, 127);
      const converted = await native("edit_rule", { rule_id: stateRule.id });
      await submit(converted, { brightness_intent: "set", brightness_pct: 50 });
      assert.equal((await named("Estado C2")).brightness, 127);
      row.assertions.convertedMode = 191;
      row.assertions.keptMode = null;
      row.assertions.ruleKeptRaw = 127;
      const script = "/api/config/script/config/slm_c2_legacy";
      const sample = { alias: "Compatibilidad raw C2", sequence: [{ action: "smart_led_manager.activate",
        data: { request_id: "c2-legacy", targets: [b], brightness: 127, rgb_color: [70, 50, 101] } }] };
      await api(script, sample);
      const registered = await api(script);
      await api("/api/services/script/slm_c2_legacy", {});
      const request = await waitFor(async () => (await runtime()).requests.find(({request_id}) => request_id === "c2-legacy"), "old raw script");
      assert.equal(request.command.brightness, 127);
      assert.deepEqual(await api(script), registered);
      row.assertions.legacyScript = true;
      await act("cancel", { request_id: "c2-legacy" });
      return "Parcial";
    });
    const modesRaw = [];
    await check("D441-10/L03", async (row) => {
      for (const brightness of [1, 2, 127, 128, 254, 255]) {
        const item = await create("mode", { name: "Raw C2 " + brightness, zone_id: zone.zone_id, targets: [a], brightness });
        modesRaw.push({ id: item.mode_id, brightness });
        for (const iteration of [1, 2]) {
          const form = await native("edit_mode", { mode_id: item.mode_id });
          await submit(form, { name: "Raw C2 " + brightness + " edición " + iteration, brightness_intent: "keep" });
          assert.equal((await admin()).modes.find(({mode_id}) => mode_id === item.mode_id).brightness, brightness);
          (row.assertions.edits ??= []).push([brightness, iteration]);
        }
      }
      return "Parcial";
    });
    await check("D441-07/L02", async (row) => {
      assert.ok(cover);
      await openRule(stateRule.id);
      await change(slider, 75);
      if (!await run("pick('[data-boolean=enabled]').checked")) await click("[data-boolean=enabled]");
      await confirmSave();
      assert.equal((await named("Estado C2")).brightness, 191);
      await api("/api/services/cover/open_cover", { entity_id: cover });
      row.assertions.storedStateRuleBrightness = 191;
      await waitFor(async () => (await runtime()).requests.some(({command, request_id}) => request_id === "rule:" + stateRule.id && command.brightness === 191),
        "simple rule requests exact raw after activating the Demo cover");
      row.assertions.simple = 191;
      await smart("advancedTemplate");
      await present('[data-path="conditions.type"]');
      await field("name", "Continua gráfica C2", "input");
      await field("conditions.conditions.0.entity_id", cover);
      await field("conditions.conditions.0.state", "open");
      await field("priority", 90, "input");
      if (await run("!panel()._draft.target_selection.entities.includes(" + JSON.stringify(b) + ")")) {
        await change('[data-add-choice="target_selection.entities"]', b, "change");
      }
      await change(slider, 50);
      const before = await api("/api/states/" + b);
      await click("[data-simulate-plan]");
      await present("[data-preview-result]");
      assert.deepEqual(await api("/api/states/" + b), before);
      if (!await run("pick('[data-boolean=enabled]').checked")) await click("[data-boolean=enabled]");
      await confirmSave();
      assert.equal((await named("Continua gráfica C2")).brightness, 128);
      row.assertions.advancedContinuous = 128;
      return "Parcial";
    });
    await check("D441-08/L02", async (row) => {
      await smart("temperature");
      await present("[data-path=source]");
      await field("source", temp);
      await present(slider);
      await change(slider, 75);
      row.assertions.temperature = await run("({ unit: panel()._draft.source_unit, brightness: panel()._draft.brightness })");
      assert.deepEqual(row.assertions.temperature, {unit:"°C",brightness:191});
      const notice = await createRule({ type: "notice", name: "Aviso C2", targets: [a,b], brightness: 204,
        rgb_color: [110, 20, 150], duration: 8, priority: 89, enabled: true });
      await openRule(notice.id, "notifications");
      await change(slider, 30);
      await field("duration", 10.5, "input");
      await field("animation","pulse");
      await click("[data-temporal-policy=resume]");
      const before = await api("/api/states/" + a);
      await click("[data-timing-action=start]");
      await click("[data-timing-action=interrupt]");
      assert.deepEqual(await api("/api/states/" + a), before);
      await confirmSave();
      const saved = await named("Aviso C2");
      row.assertions.catalog = { brightness:saved.brightness, duration:saved.duration, animation:saved.animation, policy:saved.temporary_policy };
      assert.deepEqual(row.assertions.catalog, {brightness:77,duration:10.5,animation:"pulse",policy:"resume"});
      await act("run_notice", { notice_id: notice.id });
      const id = "smart_led_manager:notice:" + notice.id;
      await waitFor(async () => (await runtime()).requests.some(({request_id,command}) => request_id === id && command.brightness === 77), "notice runtime");
      row.assertions.ran = true;
      return "Parcial";
    });
    await check("D441-12/L02", async (row) => {
      row.assertions.units = [];
      for (const [id, reading, category, unit] of sources) {
        const template = category === "humidity" ? "humidity" : category;
        if (["power","energy"].includes(template)) {
          await smart("energyMenu");
          await click("[data-smart-category=" + template + "]");
        } else await smart(template);
        await present("[data-path=source]");
        await field("source", id);
        await present(slider);
        const ui = await run("({unit:panel()._draft.source_unit,control:pick('[data-brightness-input]').getAttribute('aria-valuetext'),priority:pick('[data-path=priority]')?.closest('label')?.textContent.trim(),transition:pick('[data-path=transition]')?.closest('label')?.textContent.trim()})");
        assert.equal(ui.unit, unit);
        assert.match(ui.control, /%$/);
        assert.doesNotMatch(ui.priority, /%/);
        assert.match(ui.transition, /\(s\)/);
        row.assertions.units.push({ id, reading, ...ui });
      }
      return "Parcial";
    });
    await check("D441-15/L04", async (row) => {
      const script = "/api/config/script/config/slm_c2_reference";
      const service = "smart_led_manager.activate_mode";
      await api(script, { alias: "Referencia C2", sequence: [{ action: service, data: { mode_id: base.mode_id } }] });
      const initial = await api(script);
      const labelFor = () => run("deepFind('home-assistant').hass.callWS({type:'get_services'}).then(({smart_led_manager:m})=>m.activate_mode.fields.mode_id.selector.select.options.find(x=>x.value===" + JSON.stringify(base.mode_id) + ").label)");
      async function zones() {
        await openPanel();
        await click("[data-admin-view=zones]");
        await present("[data-admin-create]:enabled");
      }
      await zones();
      await click("[data-admin-create]");
      await field("name", "Zona temporal C2", "input");
      await click('[data-admin-target="' + b + '"]');
      await confirmSave();
      const created = (await admin()).zones.find(({ name }) => name === "Zona temporal C2");
      assert.ok(created?.zone_id);
      row.assertions.created = true;
      await zones();
      await click('[data-admin-edit="' + zone.zone_id + '"]');
      await field("name", "Zona original renombrada C2", "input");
      await click("[data-home=top]");
      await click("[data-exit-continue]");
      assert.equal(await run("pick('[data-path=name]').value"), "Zona original renombrada C2");
      await confirmSave();
      assert.equal(await labelFor(), "Base C2 — Zona original renombrada C2");
      assert.equal((await admin()).zones.find(({ zone_id }) => zone_id === zone.zone_id).name, "Zona original renombrada C2");
      assert.equal((await admin()).modes.find(({ mode_id }) => mode_id === base.mode_id).zone_id, zone.zone_id);
      row.assertions.renameAndDraft = true;
      await zones();
      await click('[data-admin-edit="' + created.zone_id + '"]');
      const deleting = click('[data-admin-delete="' + created.zone_id + '"]');
      await waitFor(async () => {
        try { await send("Page.handleJavaScriptDialog", { accept: true }); return true; }
        catch { return false; }
      }, "native confirmation for zone removal");
      await deleting;
      await present(".notice");
      await applied();
      assert.ok(!(await admin()).zones.some(({ zone_id }) => zone_id === created.zone_id));
      assert.deepEqual(await api(script), initial);
      row.assertions.removedAndScriptUnchanged = true;
      return "Parcial";
    });
    return;
  }
  const confirm = "[data-mode-delete-confirm]";
  const cancel = "[data-mode-delete-cancel]";
  const draft = "[data-path=name]";
  const deleteButton = '[data-mode-delete="' + deleting.mode_id + '"]';
  const cfg = "core.config_entries";
  const original = "slm-c2-original";
  assert.match(entryId, /^[a-z0-9]+$/i);
  const store = "smart_led_manager." + entryId;
  async function modes() {
    await openPanel();
    await click("[data-admin-view=modes]");
    await present("[data-admin-create]:enabled");
  }
  async function diagnostics() {
    await openPanel();
    await click("[data-admin-view=settings]");
    await click("[data-settings-view=diagnostics]");
    await present("[data-refresh-diagnostics]:enabled");
  }
  async function fault(file) {
    await shell("mv " + file + " " + original);
    await shell("mkdir " + file);
  }
  async function restore(file) {
    await shell("rmdir " + file);
    await shell("mv " + original + " " + file);
  }
  await shell("cd /mnt/data/supervisor/homeassistant/.storage");
  await check("D441-21/L03", async (row) => {
    await modes();
    await click('[data-admin-edit="' + deleting.mode_id + '"]');
    await present(draft);
    await change(draft, "Borrador C2");
    await click(deleteButton);
    await present(confirm + ":enabled");
    row.assertions.initialFocus = await run("panel().shadowRoot.activeElement?.outerHTML.slice(0,140)");
    await click(cancel);
    assert.equal(await run("pick('" + draft + "').value"), "Borrador C2");
    row.assertions.cancelAndDraft = true;
    await click(deleteButton);
    await present(confirm + ":enabled");
    await act("activate_mode", { mode_id: deleting.mode_id });
    await click(confirm);
    await present(".message.error");
    assert.ok((await admin()).modes.some(({mode_id}) => mode_id === deleting.mode_id));
    row.assertions.concurrentSelectionRejects = true;
    row.assertions.draftAfterConflict = await run("pick('" + draft + "').value");
    // Fault the actual Core configuration store, not the browser response.
    // Keep the original file to restore it in the disposable guest.
    await fault(cfg);
    try {
      await click(deleteButton);
      await present(confirm + ":enabled");
      await click(confirm);
      await waitFor(() => run("!!pick('.notice') || !!pick('.message.error')"), "deletion result");
      const errorEntry = await waitFor(async () => {
        const entries = await run("deepFind('home-assistant').hass.callWS({type:'system_log/list'})");
        return entries.find(({message}) => JSON.stringify(message).includes(cfg));
      }, "the installed Core logs the ConfigEntry Store write error");
      row.assertions.storeError = { name: errorEntry.name, message: errorEntry.message, count: errorEntry.count };
      row.assertions.ui = await run("({notice:pick('.notice')?.textContent.trim(),error:pick('.message.error')?.textContent.trim(),draft:pick('[data-path=name]')?.value,focus:panel().shadowRoot.activeElement?.getAttribute('data-admin-edit')})");
      row.assertions.catalogHasMode = (await admin()).modes.some(({mode_id}) => mode_id === deleting.mode_id);
      row.assertions.status = (await current()).status;
      await capture("D441-21-delete-after-store-fault");
      row.captures.push("D441-21-delete-after-store-fault.png");
      execFileSync(vbox, ["controlvm", vm, "screenshotpng", join(output, "D441-21-console.png")], { stdio: "ignore" });
      row.captures.push("D441-21-console.png");
    } finally {
      await restore(cfg);
    }
    return row.assertions.ui.notice && !row.assertions.catalogHasMode
      ? "Fallida: confirmación con fallo real de persistencia"
      : "Requiere revisión de las aserciones";
  });
  await check("D441-05/L03", async (row) => {
    const release = "[data-release-manual=" + JSON.stringify(a) + "]";
    const manual = () => act("set_manual_override", { enabled: true, targets: [a], priority: 75, rgb_color: [150, 40, 205], brightness: 153 });
    await manual();
    await diagnostics();
    await present(release + ":enabled");
    await fault(store);
    try {
      await click(release);
      await waitFor(async () => (await runtime()).manual_release[a]?.persistence_pending, "real Smart LED Manager Store write failure");
      await waitFor(() => run("Array.from(panel()._manualFeedback.values()).some(({busy}) => busy !== true)"), "release with pending persistence");
      row.assertions.storeFeedback = await run("Array.from(panel()._manualFeedback.values()).map(({label,error}) => ({label,error}))");
      assert.deepEqual(row.assertions.storeFeedback, [{label:"manualStorage",error:true}]);
      await capture("D441-05-store-failure");
      row.captures.push("D441-05-store-failure.png");
    } finally {
      await restore(store);
    }
    const pending = (await runtime()).manual_release[a];
    const repair = await ws("admin/release_manual", { entity_id: a, manual_revision: pending.revision, repair_only: true });
    row.assertions.repair = {status: repair.status, removed: repair.removed};
    assert.equal((await runtime()).manual_release[a].persistence_pending, false);

    // Disconnect the actual browser socket immediately after a frame is sent.
    await manual();
    await diagnostics();
    await present(release + ":enabled");
    const socket = "deepFind('home-assistant').hass.connection.socket";
    await run(`(() => {
        const socket = ${socket};
        const send = socket.send.bind(socket);
        window.slmReleaseFrames = 0;
        socket.send = function (value) {
          let frames = JSON.parse(value);
          if (!Array.isArray(frames)) frames = [frames];
          const release = frames.some(({type}) => type === "smart_led_manager/admin/release_manual");
          if (release) window.slmReleaseFrames++;
          send(value);
          if (release) {
            const close = socket.close.bind(socket);
            close();
          }
        };
        click(${JSON.stringify(release)});
      })()`);
    await waitFor(() => run("window.slmReleaseFrames === 1"), "one outgoing release followed by socket close");
    await waitFor(() => run("Array.from(panel()._manualFeedback.values()).some(({busy}) => busy !== true)"), "settled release after socket loss");
    row.assertions.releaseFrames = await run("window.slmReleaseFrames");
    row.assertions.feedback = await run("Array.from(panel()._manualFeedback.values()).map(({label,error}) => ({label,error}))");
    assert.ok(row.assertions.feedback.some(({error}) => error === true));
    await present("[data-refresh-diagnostics]:enabled");
    await click("[data-refresh-diagnostics]");
    await present("[data-refresh-diagnostics]:enabled");
    row.assertions.diagnosticsAvailable = Array.isArray((await runtime()).requests);
    assert.ok(row.assertions.diagnosticsAvailable);
    await capture("D441-05-recovered-diagnostics");
    row.captures.push("D441-05-recovered-diagnostics.png");
    return "Requiere cotejo";
  });
}));
