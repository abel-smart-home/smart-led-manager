// Exercise the official forms and action editors in the already isolated Core.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { waitFor } from "./ha-browser-session.mjs";

export async function checkNativeBrightness({
  api, run, send, ws, applied, saveAdmin, openNativeModeAction, origin, entryId, zone, light, output,
}) {
  const folder = join(output, "d441-b2");
  await mkdir(folder, { recursive: true });
  const evidence = { forms: [], actions: [], captures: [] };
  let viewport;
  async function layout(theme, width, height) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
    viewport = { theme, width, height };
  }
  async function capture(name) {
    await run("document.fonts.ready.then(() => true)");
    const file = name + ".png";
    const shot = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
    await writeFile(join(folder, file), Buffer.from(shot.data, "base64"));
    evidence.captures.push({ file, ...viewport });
  }
  async function installDOMHelpers() {
    await run(`window.nativeB2 = {
      buttons(root) {
        const matches = [...root.querySelectorAll('ha-button, button')];
        for (const element of root.querySelectorAll('*')) {
          if (element.shadowRoot) matches.push(...this.buttons(element.shadowRoot));
        }
        return matches;
      },
      field(key) {
        return Array.from(deepFind('ha-service-control')?.shadowRoot.querySelectorAll('ha-selector') ?? [])
          .find(field => field.key === key);
      },
      checkbox(key) {
        return Array.from(deepFind('ha-service-control')?.shadowRoot.querySelectorAll('ha-checkbox') ?? [])
          .find(field => field.key === key);
      },
    }`);
  }
  async function menu(step) {
    const item = `Array.from(deepFind('step-flow-menu')?.shadowRoot.querySelectorAll('ha-list-item') ?? [])
      .find(item => item.step === ${JSON.stringify(step)})`;
    await waitFor(() => run("!!" + item), "native option " + step);
    await run(item + ".click()");
  }
  const form = "deepFind('step-flow-form')";
  async function captureOptions(name) {
    const field = `Array.from(deepFind('ha-form', ${form}?.shadowRoot)?.shadowRoot
      .querySelectorAll('ha-selector') ?? []).find(field => field.name === 'brightness_pct')`;
    await waitFor(() => run("!!" + field), "rendered brightness selector");
    await run(`(() => {
      (${field}).scrollIntoView({ block: 'center' });
      return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))));
    })()`);
    assert.ok(await run(`(() => {
      const bounds = (${field}).getBoundingClientRect();
      return bounds.height > 0 && bounds.top >= 0 && bounds.bottom <= innerHeight;
    })()`), "brightness selector is outside the screenshot");
    await capture(name);
  }
  async function options(section, step) {
    await send("Page.navigate", { url: origin + "/config/integrations/integration/smart_led_manager" });
    const settings = `Array.from(deepFind('ha-config-entry-row[data-entry-id="${entryId}"]')?.shadowRoot
      .querySelectorAll('ha-icon-button') ?? []).find(button => /configur/i.test(button.label ?? ''))`;
    await waitFor(() => run("!!" + settings), "native Configure button");
    await run(settings + ".click()");
    await menu(section);
    await menu(step);
    await waitFor(() => run(`${form}?.step?.step_id === ${JSON.stringify(step)}`), step);
  }
  async function replaceFormFields(fields, step) {
    await waitFor(() => run(`!!deepFind('ha-form', ${form}?.shadowRoot)`), "native form controls");
    await run(`(() => {
      const host = deepFind('ha-form', ${form}.shadowRoot);
      const data = { ...host.data, ...${JSON.stringify(fields)} };
      host.dispatchEvent(new CustomEvent('value-changed', { detail: { value: data }, bubbles: true, composed: true }));
    })()`);
    if (step) await waitFor(() => run(`${form}?.step?.step_id === ${JSON.stringify(step)}`), step);
  }
  const submit = () => run(`${form}.submit().then(() => true)`);
  const getMode = async (id) => (await ws("admin/get")).admin.modes.find((item) => item.mode_id === id);
  async function editMode(id) {
    await options("modes", "edit_mode");
    await replaceFormFields({ mode_id: id });
    await submit();
    await waitFor(() => run(`${form}?.step?.step_id === 'edit_mode_form'`), "native mode editor");
  }

  const mode = await saveAdmin("mode", {
    name: "B.2 · Precisión", zone_id: zone.zone_id, targets: [light], brightness: 127, turn_on: false,
  });
  await layout("light", 1280, 900);
  await options("modes", "add_mode");
  await captureOptions("01-crear-modo");
  await replaceFormFields({ name: "B.2 · Creado", zone_id: zone.zone_id, targets: [light], brightness_intent: "set" });
  await submit();
  const error = `${form}?.step?.errors?.base === 'invalid_brightness_percentage'`;
  await waitFor(() => run(error), "native brightness validation error");
  await capture("02-error-porcentaje");
  await replaceFormFields({ name: "B.2 · Creado", zone_id: zone.zone_id, targets: [light], brightness_intent: "set", brightness_pct: 30 });
  await submit();
  await applied();
  const created = (await ws("admin/get")).admin.modes.find((item) => item.name === "B.2 · Creado");
  assert.equal(created?.brightness, 77);
  evidence.forms.push({ action: "create", percent: 30, raw: 77 });

  await editMode(mode.mode_id);
  const data = `deepFind('ha-form', ${form}.shadowRoot).data`;
  await waitFor(() => run(`${data}.brightness_pct === 50 && ${data}.brightness_intent === 'keep'`), "suggested exact round trip");
  assert.equal(await run(`${data}.turn_on`), false);
  await captureOptions("03-editar-127-y-apagada");
  await replaceFormFields({ name: "B.2 · Precisión conservada", brightness_intent: "set", brightness_pct: 70 });
  await replaceFormFields({ brightness_pct: 50 });
  await captureOptions("04-establecer-50");
  await submit();
  await applied();
  assert.equal((await getMode(mode.mode_id)).brightness, 127);
  evidence.forms.push({ action: "edit", original: 127, percent: 50, raw: 127 });
  await layout("dark", 390, 844);
  await editMode(mode.mode_id);
  await replaceFormFields({ brightness_intent: "keep_light" });
  await captureOptions("05-conservar-brillo-luz");
  await submit();
  await applied();
  assert.equal((await getMode(mode.mode_id)).brightness, null);
  evidence.forms.push({ action: "keep_light", raw: null });
  await options("rules", "add_state_rule");
  await captureOptions("06-regla-de-estado");

  // The current HA editor loads defaults when an action starts with no data.
  // Native save writes the real script/automation file via Core.
  for (const context of ["script", "automation"]) {
    await layout(context === "script" ? "light" : "dark", context === "script" ? 1280 : 390, context === "script" ? 900 : 844);
    const isScript = context === "script";
    const key = isScript ? "sequence" : "actions";
    for (const service of ["activate", "notify", "set_scene", "set_manual_override"]) {
      const call = "smart_led_manager." + service;
      const id = `slm_b2_${context}_${service}`;
      const route = origin + `/config/${context}/edit/${id}`;
      const path = `/api/config/${context}/config/${id}`;
      const base = { alias: `B.2 ${context} ${service}`, ...(!isScript && { triggers: [], conditions: [] }) };
      const shared = { targets: [light], rgb_color: [55, 40, 120], ...(service === "set_manual_override" && { enabled: true }) };
      const manual = service === "set_manual_override";
      const requestedId = manual ? `manual:${light}` : id;
      async function executeAndVerify(raw) {
        const entity = await waitFor(async () => (await api("/api/states")).find((state) =>
          state.entity_id.startsWith(context + ".") && state.attributes.friendly_name === base.alias), id + " entity");
        if (isScript) await api("/api/services/script/" + entity.entity_id.slice(7), {});
        else await api("/api/services/automation/trigger", { entity_id: entity.entity_id });
        await waitFor(async () => {
          const snapshot = await ws("admin/diagnostics");
          return snapshot.runtime?.requests.find((request) => request.request_id === requestedId)
            ?.command.brightness === raw;
        }, `native ${context} ${service} creates raw ${raw}`);
      }
      await api(path, { ...base, [key]: [{ action: call }] });
      await openNativeModeAction(route, call);
      await installDOMHelpers();
      const checkbox = (field) => `nativeB2.checkbox(${JSON.stringify(field)})`;
      const dataExpression = "deepFind('ha-service-control')?.value?.data ?? {}";
      await waitFor(() => run(`!!${checkbox("brightness_pct")} && !!${checkbox("brightness")}`), "optional brightness fields");
      assert.ok(await run(`!${checkbox("brightness_pct")}.checked && !${checkbox("brightness")}.checked`), service + " has an implicit brightness field");
      const initial = await run(`(${dataExpression})`);
      assert.ok(!Object.hasOwn(initial, "brightness") && !Object.hasOwn(initial, "brightness_pct"));
      if (service === "notify" && isScript) {
        await run("nativeB2.field('brightness_pct').scrollIntoView({block:'center'})");
        await capture("07-aviso-sin-brillo");
      }
      await run(`${checkbox("brightness_pct")}.click()`);
      const change = (field, value) => run(`nativeB2.field(${JSON.stringify(field)}).dispatchEvent(
        new CustomEvent('value-changed', { detail: { value: ${JSON.stringify(value)} }, bubbles: true, composed: true })
      )`);
      for (const [field, value] of Object.entries({
        ...shared, ...(!manual && { request_id: id }), brightness_pct: 50,
      })) {
        const toggle = checkbox(field);
        if (await run(`!!${toggle} && !${toggle}.checked`)) await run(toggle + ".click()");
        await change(field, value);
      }
      const graph = await run(`deepFind('ha-automation-action-row').action.data`);
      assert.equal(graph.brightness_pct, 50);
      assert.ok(!Object.hasOwn(graph, "brightness"));
      if (service === "notify") {
        await run("nativeB2.field('brightness_pct').scrollIntoView({block: 'center'})");
        await capture(`08-${context}-porcentaje`);
      }
      const editor = `deepFind('ha-${context}-editor')`;
      const save = `nativeB2.buttons(${editor}.shadowRoot).find(button =>
        button.textContent.trim() === 'Guardar' && !button.disabled && button.getBoundingClientRect().width > 0)`;
      await waitFor(() => run("!!" + save), "native Guardar " + context);
      await run(save + ".click()");
      await waitFor(async () => (await api(path))[key][0].data?.brightness_pct === 50, "saved percentage");
      const newer = (await api(path))[key][0].data;
      assert.ok(!Object.hasOwn(newer, "brightness"));
      await executeAndVerify(128);

      await api(path, { ...base, [key]: [{ action: call, data: {
        ...shared, ...(!manual && { request_id: id }), brightness: 127,
      } }] });
      await openNativeModeAction(route, call);
      await installDOMHelpers();
      await waitFor(() => run(`!!${checkbox("brightness")} && ${checkbox("brightness")}.checked`), "legacy brightness checkbox");
      assert.equal(await run("nativeB2.field('brightness').value"), 127);
      assert.ok(await run(`!${checkbox("brightness_pct")}.checked`));
      if (service === "notify") {
        await run("nativeB2.field('brightness').scrollIntoView({block:'center'})");
        await capture(`09-${context}-brillo-tecnico`);
      }
      await change("rgb_color", [88, 22, 111]);
      await waitFor(() => run("!!" + save), "native Guardar legacy " + context);
      await run(save + ".click()");
      await waitFor(async () => (await api(path))[key][0].data?.rgb_color?.[0] === 88, "saved legacy action");
      const legacy = (await api(path))[key][0].data;
      assert.equal(legacy.brightness, 127);
      assert.ok(!Object.hasOwn(legacy, "brightness_pct"));
      await executeAndVerify(127);
      evidence.actions.push({ context, service, implicit: initial, percent: newer, legacy, runtime: [128, 127] });
      if (isScript && service === "notify") {
        await run(`${checkbox("brightness_pct")}.click()`);
        await change("brightness_pct", 50);
        const conflict = await run("deepFind('ha-automation-action-row').action.data");
        assert.equal(conflict.brightness, 127);
        assert.equal(conflict.brightness_pct, 50);
        await run("nativeB2.field('brightness_pct').scrollIntoView({block:'center'})");
        await capture("10-conflicto-de-campos");
        evidence.conflict = await run(`document.querySelector('home-assistant').hass.callWS({
          type: 'call_service', domain: 'smart_led_manager', service: 'notify',
          service_data: ${JSON.stringify({ ...conflict, request_id: "b2-rejected" })}
        }
        ).then(() => null, error => error.message)`);
        assert.ok(evidence.conflict);
        assert.ok(!(await ws("admin/diagnostics")).runtime.requests.some((request) => request.request_id === "b2-rejected"));
        await change("brightness_pct", undefined);
        await run(`${checkbox("brightness_pct")}?.checked && ${checkbox("brightness_pct")}.click()`);
        await waitFor(() => run(
          "!Object.hasOwn(deepFind('ha-automation-action-row').action.data, 'brightness_pct')",
        ), "cleared conflicting field");
      }
    }
  }
  const core = (await api("/api/config")).version;
  const revision = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  const component = execFileSync("git", ["rev-parse", "HEAD:custom_components/smart_led_manager"], { encoding: "utf8" }).trim();
  const browser = await run("navigator.userAgent");
  await writeFile(join(folder, "environment.json"), JSON.stringify({ core, revision, component, browser, ...evidence }, null, 2) + "\n");
  console.log(`B.2 Core ${core}: ${evidence.forms.length} persisted mode checks, ${evidence.actions.length} native action round trips, ${evidence.captures.length} screenshots`);
}
