import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { waitFor } from "./ha-browser-session.mjs";

export async function checkPanelNavigation({ run, send, openPanel, saveAdmin, applied, ws, zone, light, output }) {
  const folder = join(output, "d441-b5");
  await mkdir(folder, { recursive: true });
  const menu = "[data-ha-menu]";
  const exit = "[data-exit-dialog][open]";
  const route = "/smart-led-manager-editor";
  const exists = (selector) => run(`!!pick(${JSON.stringify(selector)})`);
  const ready = (selector) => waitFor(() => exists(selector), selector);
  const click = (selector) => run(`click(${JSON.stringify(selector)})`);
  const drawer = () => run("deepFind('ha-drawer')?.open === true");
  const setSize = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  const setTheme = (theme) => send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
  async function shot(name) {
    const screenshot = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
    await writeFile(join(folder, name + ".png"), Buffer.from(screenshot.data, "base64"));
  }
  const sidebar = (id) => run(`(() => {
    const item = deepFind(${JSON.stringify(`#sidebar-panel-${id}`)});
    if (!item) throw Error('Native sidebar link did not render');
    (item.shadowRoot?.querySelector('a') ?? item).click();
  })()`);
  const key = async (name, code) => {
    await send("Input.dispatchKeyEvent", {type: "rawKeyDown", key: name, code: name, windowsVirtualKeyCode: code});
    await send("Input.dispatchKeyEvent", {type: "keyUp", key: name, code: name, windowsVirtualKeyCode: code});
  };
  const mode = await saveAdmin("mode", {
    name: "Modo de navegación B.5", zone_id: zone.zone_id, targets: [light],
    brightness: 127, rgb_color: [60, 20, 140], priority: 60,
  });
  async function editMode() {
    await click("[data-admin-view=modes]");
    const item = `[data-admin-edit="${mode.mode_id}"]:enabled`;
    await ready(item);
    await click(item);
    await ready("[data-path=name]");
  }
  async function returnToHome() {
    await run("history.back()");
    await waitFor(() => run(`location.pathname === '${route}' && !!pick('main')`), "return to Smart LED Manager");
    if (!await exists(".slm-tile")) await click("[data-home=top]");
    await ready(".slm-tile");
  }
  await openPanel();
  await setSize(1280, 900);
  for (const theme of ["light", "dark"]) {
    await setTheme(theme);
    await waitFor(() => run("panel()._narrow === false && !pick('[data-ha-menu]')"), "wide panel without duplicate menu");
    await shot("desktop-" + theme + "-home");
  }
  for (const [width, height] of [[320, 740], [360, 780], [390, 844], [430, 900], [844, 390]]) {
    await setSize(width, height);
    await ready(menu);
    assert.ok(await run(`(() => {
      const { width, height } = pick('${menu}').getBoundingClientRect();
      return width >= 44 && height >= 44 && pick('main').scrollWidth <= pick('main').clientWidth + 1;
    })()`), `menu must fit at ${width} × ${height}`);
  }
  await setSize(390, 844);
  for (const theme of ["light", "dark"]) {
    await setTheme(theme);
    await shot("mobile-" + theme + "-home");
  }
  assert.equal(await run(`pick('${menu}').getAttribute('aria-label')`), "Abrir menú de Home Assistant");
  await run(`pick('${menu}').focus()`);
  await key("Enter", 13);
  await waitFor(drawer, "the real Home Assistant drawer opens by keyboard");
  await shot("mobile-dark-native-drawer");
  await sidebar("map");
  await waitFor(() => run("location.pathname === '/map' && !pick('[data-exit-dialog]')"), "clean native departure");
  await returnToHome();
  await editMode();
  await run("pick('[data-admin-expanded=haGuide]').open = true; pick('[data-ha-selector-refresh]').scrollIntoView({block:'center'})");
  assert.match(await run("pick('[data-ha-selector-refresh]').textContent"), /guarda primero tus cambios y recarga la página del editor/);
  await shot("mobile-dark-selector-guidance");
  await run("pick('h1').scrollIntoView({block:'start'}); change('[data-path=name]', 'Borrador de navegación', 'input'); change('[data-brightness-input]', '73', 'input')");
  const draft = await run("panel()._draftStamp()");
  assert.equal(await run("panel()._dirty()"), true);
  await shot("mobile-dark-editor");
  await click(menu);
  await waitFor(drawer, "drawer with a draft");
  assert.equal(await run("panel()._draftStamp()"), draft);
  await sidebar("map");
  await ready(exit);
  assert.equal(await run("location.pathname"), route);
  assert.ok(await run("pick('[data-exit-continue]').matches(':focus')"));
  await shot("mobile-dark-draft-guard");
  await click("[data-exit-continue]");
  assert.equal(await run("panel()._draftStamp()"), draft);

  // Change configuration independently; the protected save must report conflict
  // without following the abandoned destination or replacing the draft.
  await saveAdmin("mode", { name: "Modo concurrente B.5", zone_id: zone.zone_id, targets: [light] });
  if (!await drawer()) await click(menu);
  await waitFor(drawer, "drawer after external revision");
  await sidebar("map");
  await ready(exit);
  await ready("[data-exit-save]:enabled");
  await click("[data-exit-save]:enabled");
  await ready(".message.error");
  assert.equal(await run("location.pathname"), route);
  assert.equal(await run("panel()._draftStamp()"), draft);
  assert.equal((await ws("admin/get")).admin.modes.find((item) => item.mode_id === mode.mode_id).brightness, 127);
  await shot("mobile-dark-save-conflict");
  if (!await drawer()) await click(menu);
  await waitFor(drawer, "drawer before deliberate discard");
  await sidebar("map");
  await ready(exit);
  await click("[data-exit-discard]");
  await waitFor(() => run("location.pathname === '/map'"), "discarded draft allows departure");
  await returnToHome();

  await editMode();
  await run("change('[data-path=name]', 'Modo guardado B.5', 'input')");
  await click(menu);
  await waitFor(drawer, "drawer before a confirmed save");
  await sidebar("map");
  await ready(exit);
  await ready("[data-exit-save]:enabled");
  await click("[data-exit-save]:enabled");
  await waitFor(() => run("location.pathname === '/map'"), "confirmed save completes requested departure");
  await applied();
  const persisted = (await ws("admin/get")).admin.modes.find((item) => item.mode_id === mode.mode_id);
  assert.equal(persisted.name, "Modo guardado B.5");
  assert.equal(persisted.brightness, 127);
  await openPanel();
  console.log("B.5: installed sidebar, keyboard, draft cancellation, conflict, discard and confirmed navigation");
}
