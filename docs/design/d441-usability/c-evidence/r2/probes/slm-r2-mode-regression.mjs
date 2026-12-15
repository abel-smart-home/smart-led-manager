import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { waitFor } from "../../../../../../tests/frontend/ha-browser-session.mjs";

export async function checkModeDeletion({ api, run, send, ws, mutate, saveAdmin, openPanel, a, zone, output }) {
  const folder = join(output, "d441-b4");
  await mkdir(folder, { recursive: true });
  const act = (action, data) => api(`/api/services/smart_led_manager/${action}`, data);
  const runtime = async () => (await ws("admin/diagnostics")).runtime;
  const click = (selector) => run(`click(${JSON.stringify(selector)})`);
  const visible = (selector) => waitFor(() => run(`!!pick(${JSON.stringify(selector)})`), selector);
  const deleteButton = (id) => `[data-mode-delete="${id}"]`;
  const dialog = "[data-mode-delete-dialog]";
  const cancel = "[data-mode-delete-cancel]";
  const confirm = "[data-mode-delete-confirm]";
  const modeRequest = (id) => `smart_led_manager:mode:${id}`;
  const create = (name, extra = {}) => saveAdmin("mode", {
    name, zone_id: zone.zone_id, targets: [a], priority: 60, rgb_color: [101, 42, 170], brightness: 127, ...extra,
  });
  const cine = await create("Cine B.4", { expose_switch: true });
  const lectura = await create("Lectura B.4");
  const apagada = await create("Apagada B.4", { turn_on: false });
  const scriptPath = "/api/config/script/config/slm_b4_mode_dependency";
  const automationPath = "/api/config/automation/config/slm_b4_mode_dependency";
  const action = { action: "smart_led_manager.activate_mode", data: { mode_id: cine.mode_id } };
  await api(scriptPath, { alias: "Script de prueba B.4", sequence: [action] });
  await api(automationPath, { alias: "Automatización de prueba B.4", triggers: [], conditions: [], actions: [action] });
  const scriptBefore = await api(scriptPath);
  const automationBefore = await api(automationPath);

  async function openModes() {
    await openPanel();
    await click("[data-admin-view=modes]");
    await visible("[data-admin-create]:enabled");
  }
  async function capture(name, focus) {
    if (focus) await run(`pick(${JSON.stringify(focus)}).scrollIntoView({block:'center'})`);
    await run("document.fonts.ready.then(() => true)");
    assert.ok(await run("pick('main').scrollWidth <= pick('main').clientWidth + 1"));
    const screen = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
    await writeFile(join(folder, name + ".png"), Buffer.from(screen.data, "base64"));
  }
  async function showDelete(id) {
    await visible(deleteButton(id) + ":enabled");
    await click(deleteButton(id));
    await visible(dialog + "[open]");
    assert.ok(await run(`pick(${JSON.stringify(cancel)}).matches(':focus')`));
  }
  async function confirmDeleted(id) {
    await visible(confirm + ":enabled");
    await click(confirm);
    await waitFor(() => run(`!pick(${JSON.stringify(dialog)}) &&
      pick('.notice')?.textContent.includes('Modo retirado de la configuración actual.')`), `applied deletion ${id}`);
    const status = await run("pick('.notice')?.textContent");
    assert.match(status, /Guardado permanente sin confirmar por Home Assistant\./);
    assert.doesNotMatch(status, /Modo eliminado correctamente/);
    assert.ok(!(await ws("admin/get")).admin.modes.some((mode) => mode.mode_id === id));
  }

  await openModes();
  for (const [device, width, height] of [["desktop", 1280, 900], ["mobile", 390, 844]]) {
    for (const theme of ["light", "dark"]) {
      const suffix = device + "-" + theme;
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
      await act("deactivate_mode", { mode_id: cine.mode_id });
      await waitFor(() => run(`pick('[data-mode-active="${cine.mode_id}"]')?.dataset.on === 'false'`), "inactive mode");
      const actions = await run(`[...pick(${JSON.stringify(deleteButton(cine.mode_id))}).parentElement.children]
        .map((button) => button.textContent.trim())`);
      assert.deepEqual(actions, ["Activar", "Editar", "Eliminar"]);
      await capture("ref-09-" + suffix, deleteButton(cine.mode_id));
      await showDelete(cine.mode_id);
      assert.match(await run(`pick(${JSON.stringify(dialog)}).textContent`), /Modo inactivo/);
      await capture("ref-10-" + suffix);
      await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
      await waitFor(() => run(`!pick(${JSON.stringify(dialog)})`), "Escape closes the deletion dialog");
      assert.ok(await run(`pick(${JSON.stringify(deleteButton(cine.mode_id))}).matches(':focus')`));
      await act("activate_mode", { mode_id: cine.mode_id });
      await waitFor(() => run(`pick('[data-mode-active="${cine.mode_id}"]')?.dataset.on === 'true'`), "selected mode");
      await showDelete(cine.mode_id);
      assert.match(await run(`pick(${JSON.stringify(dialog)}).textContent`), /está seleccionado/);
      await capture("ref-11-" + suffix);
      await click(cancel);
    }
  }

  await showDelete(lectura.mode_id);
  await confirmDeleted(lectura.mode_id);
  assert.equal(await run("panel().shadowRoot.activeElement?.dataset.adminEdit"), apagada.mode_id);
  await capture("focus-after-inactive-deletion", `[data-admin-edit="${apagada.mode_id}"]`);

  await act("activate_mode", { mode_id: cine.mode_id });
  await waitFor(() => run(`pick('[data-mode-active="${cine.mode_id}"]')?.dataset.on === 'true'`), "selected mode before conflict");
  await showDelete(cine.mode_id);
  assert.match(await run(`pick(${JSON.stringify(dialog)}).textContent`), /está seleccionado/);
  await act("activate_mode", { mode_id: apagada.mode_id });
  await waitFor(() => run(`pick('[data-mode-active="${apagada.mode_id}"]')?.dataset.on === 'true'`), "selection changed behind the dialog");
  await visible(confirm + ":enabled");
  await click(confirm);
  await waitFor(() => run("pick('.message.error')?.textContent.includes('selección cambió')"), "concurrent selection rejected");
  assert.ok((await ws("admin/get")).admin.modes.some((mode) => mode.mode_id === cine.mode_id));
  await capture("selection-conflict", ".message.error");

  const adHoc = "d441-b4-ad-hoc";
  await act("notify", { request_id: adHoc, name: "Aviso ad hoc B.4", targets: [a],
    rgb_color: [210, 20, 40], brightness: 127, duration: 13, priority: 98 });
  const beforeAdHoc = (await runtime()).requests.find((item) => item.request_id === adHoc);
  await click(`[data-admin-edit="${apagada.mode_id}"]`);
  await visible("[data-path=name]");
  await run("change('[data-path=name]', 'Borrador descartable de prueba', 'input')");
  await showDelete(apagada.mode_id);
  const editorText = await run(`pick(${JSON.stringify(dialog)}).textContent`);
  assert.match(editorText, /Apagada B\.4/);
  assert.doesNotMatch(editorText, /Borrador descartable/);
  await capture("editor-apagada");
  await click(cancel);
  assert.equal(await run("pick('[data-path=name]').value"), "Borrador descartable de prueba");
  await showDelete(apagada.mode_id);
  await confirmDeleted(apagada.mode_id);
  const afterAdHoc = await runtime();
  assert.deepEqual(afterAdHoc.requests.find((item) => item.request_id === adHoc), beforeAdHoc);
  assert.equal(afterAdHoc.winners[a], adHoc);
  await waitFor(async () => (await runtime()).winners[a] !== adHoc, "the unchanged ad hoc deadline");

  const saved = await mutate("create", { rule: {
    type: "notice", name: "Aviso guardado B.4", targets: [a], rgb_color: [200, 40, 30],
    duration: 12, priority: 96, temporary_policy: "resume", max_wait: 60,
  } });
  const savedId = "smart_led_manager:notice:" + saved.id;
  await act("activate_mode", { mode_id: cine.mode_id });
  await act("run_notice", { notice_id: saved.id });
  const beforeSaved = await runtime();
  await openModes();
  await showDelete(cine.mode_id);
  await confirmDeleted(cine.mode_id);
  const afterSaved = await runtime();
  assert.equal(afterSaved.winners[a], savedId);
  assert.deepEqual(afterSaved.requests.find((item) => item.request_id === savedId),
    beforeSaved.requests.find((item) => item.request_id === savedId));
  assert.ok(afterSaved.temporary.find((item) => item.request_id === savedId).remaining
    <= beforeSaved.temporary.find((item) => item.request_id === savedId).remaining);
  await waitFor(async () => (await runtime()).winners[a] !== savedId, "the saved notice finishes naturally");
  assert.ok(!(await runtime()).requests.some((item) => [modeRequest(cine.mode_id), modeRequest(apagada.mode_id)].includes(item.request_id)));
  assert.deepEqual(await api(scriptPath), scriptBefore);
  assert.deepEqual(await api(automationPath), automationBefore);
  await mutate("delete", { rule_id: saved.id });
  await writeFile(join(folder, "handoff.json"), JSON.stringify({
    core: (await api("/api/config")).version, targets: [a], physical: false,
    external_dependencies: { script_unchanged: true, automation_unchanged: true },
    ad_hoc: { before: beforeAdHoc, after: afterAdHoc.requests.find((item) => item.request_id === adHoc) },
    saved: {
      before: beforeSaved.temporary.filter((item) => item.request_id === savedId),
      after: afterSaved.temporary.filter((item) => item.request_id === savedId),
    },
  }, null, 2) + "\n");
  console.log("B.4: installed mode list, dialog, focus, conflicts and compatible notice handoff");
}
