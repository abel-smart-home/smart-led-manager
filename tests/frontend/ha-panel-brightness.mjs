import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { waitFor } from "./ha-browser-session.mjs";

const slider = "[data-brightness-input]";
const keep = "[data-admin-boolean=keep_brightness]";
const nameField = "[data-path=name]";

// Runs in the already provisioned disposable Core used by ha-browser.mjs.
export async function checkPanelBrightness({ api, run, send, ws, mutate, saveAdmin, openPanel, zone, light, sources, output }) {
  const click = (selector) => run(`click(${JSON.stringify(selector)})`);
  const change = (selector, value, event = "input") =>
    run(`change(${JSON.stringify(selector)}, ${JSON.stringify(String(value))}, ${JSON.stringify(event)})`);
  const visible = (selector) => waitFor(() => run(`!!pick(${JSON.stringify(selector)})`), selector);
  const value = (selector) => run(`pick(${JSON.stringify(selector)}).value`);
  async function home() {
    if (await run("!!pick('[data-home=top]')")) await click("[data-home=top]");
    if (await run("!!pick('[data-exit-dialog]')?.open")) await click("[data-exit-discard]");
    await visible(".slm-tile");
  }
  async function editMode(id) {
    await home();
    await click("[data-admin-view=modes]");
    const edit = `[data-admin-edit="${id}"]:enabled`;
    await visible(edit);
    await click(edit);
    await visible("[data-path=turn_on]");
  }
  async function smart(category) {
    await home();
    await click("[data-rules]");
    await click(`[data-smart-category=${category}]`);
  }
  const catalogMode = async (id) => (await ws("admin/get")).admin.modes.find((mode) => mode.mode_id === id);
  const catalogRule = async (id) => (await ws("smart_rules/get")).rules.find(({ rule }) => rule.id === id).rule;
  async function confirmedSave() {
    await visible("[data-save]:enabled");
    await click("[data-save]");
    await waitFor(() => run("!!pick('.notice') && !pick('[data-brightness-input]')"), "confirmed brightness save");
  }

  const definition = { zone_id: zone.zone_id, targets: [light], rgb_color: [115, 52, 221] };
  const mode = await saveAdmin("mode", { ...definition, name: "B.1 · Brillo", brightness: 127 });
  const preserving = await saveAdmin("mode", { ...definition, name: "B.1 · Conservar", brightness: null });
  const off = await saveAdmin("mode", { ...definition, name: "B.1 · Apagada", brightness: 254, turn_on: false });
  await openPanel();
  await editMode(mode.mode_id);
  assert.equal(await value(slider), "50");
  await change(slider, 70);
  await change(slider, 50);
  await click(keep);
  assert.ok(await run(`pick('${slider}').disabled && pick('[data-admin-effect-meta]').textContent.includes('ilustrativo')`));
  await change("[data-path=turn_on]", "off", "change");
  assert.ok(await run(`!!pick('.slm-strip-off') && !pick('${slider}')`));
  await change("[data-path=turn_on]", "on", "change");
  await click(keep);
  assert.equal(await value(slider), "50");
  await change(nameField, "B.1 · Brillo renombrado");
  await change("[data-admin-color-input]", "#6622cc", "change");
  await confirmedSave();
  assert.equal((await catalogMode(mode.mode_id)).brightness, 127);
  await editMode(mode.mode_id);
  await change(nameField, "B.1 · Brillo confirmado");
  await confirmedSave();
  assert.equal((await catalogMode(mode.mode_id)).brightness, 127);

  await editMode(mode.mode_id);
  const sliderPoint = (fraction) => run(`(() => {
    const control = pick('${slider}');
    control.scrollIntoView({block: 'center'});
    const bounds = control.getBoundingClientRect();
    return { x: bounds.left + bounds.width * ${fraction}, y: bounds.top + bounds.height / 2 };
  })()`);
  const mouse = await sliderPoint(0.75);
  await send("Input.dispatchMouseEvent", { ...mouse, type: "mousePressed", button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { ...mouse, type: "mouseReleased", button: "left", clickCount: 1 });
  assert.ok(Number(await value(slider)) > 60);
  await change(slider, 50);
  await run(`pick('${slider}').focus()`);
  for (const type of ["rawKeyDown", "keyUp"]) {
    await send("Input.dispatchKeyEvent", { type, key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
  }
  assert.ok(await run(`pick('${slider}').matches(':focus-visible') && pick('${slider}').getAttribute('aria-valuetext') === '51 %'`));
  await click(keep);
  await click(keep);
  assert.equal(await value(slider), "51");
  await click("[data-home=top]");
  await click("[data-exit-continue]");
  assert.equal(await value(slider), "51");
  await home();
  assert.equal((await catalogMode(mode.mode_id)).brightness, 127);

  await editMode(preserving.mode_id);
  await change(nameField, "B.1 · Conservar brillo");
  await confirmedSave();
  assert.equal((await catalogMode(preserving.mode_id)).brightness, null);
  await editMode(preserving.mode_id);
  await click(keep);
  assert.equal(await value(slider), "100");
  await home();

  const rule = await mutate("create", { rule: {
    type: "state", name: "B.1 · Estado", source: sources.presence[0], state: "on", operator: "equals",
    enabled: false, targets: [light], brightness: 2, rgb_color: [64, 32, 232],
  } });
  const notice = await mutate("create", { rule: {
    type: "notice", name: "B.1 · Aviso", enabled: false, targets: [light], brightness: 204,
    duration: 5, rgb_color: [124, 62, 212], animation: "pulse", period: 2,
  } });
  async function editRule(item, category) {
    await smart(category);
    const edit = `[data-edit="${item.id}"]`;
    await visible(edit);
    await click(edit);
    await visible(slider);
  }
  await editRule(rule, "smartRules");
  await change(slider, 50);
  await change(slider, 1);
  await change(nameField, "B.1 · Estado renombrado");
  await confirmedSave();
  assert.equal((await catalogRule(rule.id)).brightness, 2);
  await editRule(notice, "notifications");
  const before = await api("/api/states/" + light);
  await click("[data-timing-action=start]");
  await change(slider, 30);
  assert.equal(await run("pick('.slm-timing-strip span').style.getPropertyValue('--preview-intensity')"), "0.3");
  assert.deepEqual(await api("/api/states/" + light), before);
  await confirmedSave();
  assert.equal((await catalogRule(notice.id)).brightness, 77);
  await openPanel();
  await editRule(notice, "notifications");
  assert.equal(await value(slider), "30");
  await home();
  console.log("B.1: Core confirmado para 127, null, 2, 204 → 77, foco, descarte y simulación sin órdenes");

  const folder = join(output, "d441-b1");
  await mkdir(folder, { recursive: true });
  const cases = [
    ["04", () => editMode(mode.mode_id), slider],
    ["05", () => editMode(preserving.mode_id), slider],
    ["06", () => editMode(off.mode_id), ".slm-strip-off"],
    ["07", () => smart("advancedTemplate"), slider],
    ["08", () => editRule(notice, "notifications"), slider],
    ["14", () => smart("temperature"), slider],
  ];
  const dimensions = [["desktop", 1280, 900], ["mobile", 390, 844]];
  const captures = [];
  for (const [device, width, height] of dimensions) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    for (const theme of ["light", "dark"]) {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
      for (const [ref, open, focus] of cases) {
        await open();
        await visible(focus);
        await run(`document.fonts.ready.then(() => {
          pick(${JSON.stringify(focus)}).scrollIntoView({block:'center'});
          return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))));
        })`);
        const layout = await run(`({
          width: pick('main').clientWidth, scrollWidth: pick('main').scrollWidth,
          theme: getComputedStyle(pick('main')).getPropertyValue('--primary-background-color').trim(),
        })`);
        assert.ok(layout.scrollWidth <= layout.width + 1, `B.1 overflow in REF-D441-${ref} ${device} ${theme}`);
        const shot = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
        const file = `REF-D441-${ref}-${device}-${theme}.png`;
        await writeFile(join(folder, file), Buffer.from(shot.data, "base64"));
        captures.push({ file, ref, device, theme, width, height, background: layout.theme });
      }
    }
  }
  assert.equal(captures.length, 24);
  await editMode(mode.mode_id);
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  const start = await sliderPoint(0.5);
  const end = await sliderPoint(0.75);
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
  await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [end] });
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  assert.ok(Number(await value(slider)) > 60);
  await send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await home();
  const core = (await api("/api/config")).version;
  const renderer = await run(`({
    browser: navigator.userAgent,
    frontend: [...new Set(performance.getEntriesByType('resource').map(({name}) => new URL(name).pathname)
      .filter((path) => path.startsWith('/frontend_latest/')))].slice(0, 5),
  })`);
  const git = (revision) => execFileSync("git", ["rev-parse", revision], { encoding: "utf8" }).trim();
  await writeFile(join(folder, "environment.json"), JSON.stringify({
    core, ...renderer, checkout: git("HEAD"), component: git("HEAD:custom_components/smart_led_manager"),
    fixture: "Disposable Linux Core, Demo lighting", captures,
  }, null, 2) + "\n");
  console.log(`B.1: ${captures.length} captures of the installed panel on Core ${core}`);
}
