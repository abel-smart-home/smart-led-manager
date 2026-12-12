import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { reportFailure, waitFor } from "./ha-browser-session.mjs";

export async function checkPanelNavigation({ run, send, openPanel, saveAdmin, applied, ws, zone, light, output }) {
  const folder = join(output, "d441-b5");
  await mkdir(folder, { recursive: true });
  const menu = "[data-ha-menu]";
  const exit = "[data-exit-dialog][open]";
  const route = "/smart-led-manager-editor";
  const nativeDrawer = "deepFind('home-assistant-main')?.shadowRoot.querySelector('ha-drawer')";
  const exists = (selector) => run(`!!pick(${JSON.stringify(selector)})`);
  const ready = (selector) => waitFor(() => exists(selector), selector);
  const click = (selector) => run(`click(${JSON.stringify(selector)})`);
  const drawer = () => run(`${nativeDrawer}?.open === true`);
  const onMap = () => run("location.pathname === '/map' || location.pathname.startsWith('/map/')");
  const setSize = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  const setTheme = (theme) => send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
  async function openDrawer(label) {
    await waitFor(() => run(`(() => {
      const drawer = deepFind('home-assistant-main')?.shadowRoot.querySelector('ha-drawer');
      const modal = drawer?.shadowRoot.querySelector('wa-drawer');
      const dialog = modal?.shadowRoot?.querySelector('[part=dialog]');
      return drawer?.type === 'modal' && drawer.open === false && modal?.open === false &&
        !dialog?.getAnimations({subtree:true}).some((animation) => animation.playState === 'running');
    })()`), "the native drawer finishes closing");
    await click(menu);
    await waitFor(drawer, label);
  }
  async function shot(name) {
    const screenshot = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
    await writeFile(join(folder, name + ".png"), Buffer.from(screenshot.data, "base64"));
  }
  const sidebar = (id) => run(`(() => {
    const item = deepFind(${JSON.stringify(`#sidebar-panel-${id}`)});
    if (!item) throw Error('Native sidebar link did not render');
    (item.shadowRoot?.querySelector('a') ?? item).click();
  })()`);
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
    await waitFor(() => run(`${nativeDrawer}?.type === 'modal' && pick('main').clientWidth >= ${width} - 32`),
      `narrow Home Assistant layout at ${width} × ${height}`);
    assert.ok(await run(`(() => {
      const { width, height } = pick('${menu}').getBoundingClientRect();
      return width >= 44 && height >= 44 && pick('main').scrollWidth <= pick('main').clientWidth + 1;
    })()`), `menu must fit at ${width} × ${height}`);
  }
  await setSize(390, 844);
  await send("Page.bringToFront");
  await waitFor(() => run(`${nativeDrawer}?.type === 'modal' && pick('main').clientWidth >= 358`), "stable mobile layout before testing focus");
  for (const theme of ["light", "dark"]) {
    await setTheme(theme);
    await shot("mobile-" + theme + "-home");
  }
  assert.equal(await run(`pick('${menu}').getAttribute('aria-label')`), "Abrir menú de Home Assistant");
  await run(`(() => {
    const main = deepFind('home-assistant-main');
    window.b5MenuEvents = 0;
    main.addEventListener('hass-toggle-menu', () => { window.b5MenuEvents++; });
  })()`);
  try {
    await waitFor(() => run(`(() => {
      const button = pick('${menu}');
      button.focus();
      return button.matches(':focus');
    })()`), "keyboard focus on the Home Assistant menu control");
  } catch (error) {
    await reportFailure(error, "B.5 initial focus diagnostics", () => run(`({active: document.activeElement?.tagName,
      underFocus: panel()?.shadowRoot.activeElement?.tagName, bodyFocus: document.hasFocus(),
      drawerOpen: ${nativeDrawer}?.open, appModal: Boolean(deepFind('dialog:modal'))})`));
  }
  const space = { key: " ", code: "Space", windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32 };
  await send("Input.dispatchKeyEvent", { type: "keyDown", ...space, text: " ", unmodifiedText: " " });
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...space });
  try {
    await waitFor(drawer, "the real Home Assistant drawer opens by keyboard");
  } catch (error) {
    await reportFailure(error, "B.5 keyboard diagnostics", () => run(`(() => {
      const main = deepFind('home-assistant-main');
      return {events: window.b5MenuEvents, focus: pick('${menu}')?.matches(':focus'), narrow: main?.narrow,
        drawer: main?.shadowRoot.querySelector('ha-drawer')?.open, active: document.activeElement?.tagName};
    })()`));
  }
  assert.equal(await run("window.b5MenuEvents"), 1);
  await shot("mobile-dark-native-drawer");
  await sidebar("map");
  await waitFor(async () => await onMap() && !await exists("[data-exit-dialog]"), "clean native departure");
  await returnToHome();
  await editMode();
  await run("pick('[data-admin-expanded=haGuide]').open = true; pick('[data-ha-selector-refresh]').scrollIntoView({block:'center'})");
  assert.match(await run("pick('[data-ha-selector-refresh]').textContent"), /guarda primero tus cambios y recarga la página del editor/);
  await shot("mobile-dark-selector-guidance");
  await run("pick('h1').scrollIntoView({block:'start'}); change('[data-path=name]', 'Borrador de navegación', 'input'); change('[data-brightness-input]', '73', 'input')");
  const draft = await run("panel()._draftStamp()");
  assert.equal(await run("panel()._dirty()"), true);
  await shot("mobile-dark-editor");
  await openDrawer("drawer with a draft");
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
  await openDrawer("drawer after external revision");
  await sidebar("map");
  await ready(exit);
  await ready("[data-exit-save]:enabled");
  await click("[data-exit-save]:enabled");
  await ready(".message.error");
  assert.equal(await run("location.pathname"), route);
  assert.equal(await run("panel()._draftStamp()"), draft);
  assert.equal((await ws("admin/get")).admin.modes.find((item) => item.mode_id === mode.mode_id).brightness, 127);
  await shot("mobile-dark-save-conflict");
  await openDrawer("drawer before deliberate discard");
  await sidebar("map");
  await ready(exit);
  const destination = await run("panel()._externalExit?.path");
  assert.equal(destination, "/map");
  await click("[data-exit-discard]");
  try {
    await waitFor(onMap, "discarded draft allows departure");
  } catch (error) {
    await reportFailure(error, "B.5 discard diagnostics", () => run(`({ path: location.pathname, view: panel()?._view,
      hasDraft: Boolean(panel()?._draft), dirty: panel()?._dirty(), dialog: panel()?._exitView,
      destination: panel()?._externalExit?.path, native: typeof panel()?.closest('ha-panel-custom')?.navigate })`));
  }
  await returnToHome();

  await editMode();
  await run("change('[data-path=name]', 'Modo guardado B.5', 'input')");
  await openDrawer("drawer before a confirmed save");
  await sidebar("map");
  await ready(exit);
  await ready("[data-exit-save]:enabled");
  await click("[data-exit-save]:enabled");
  await waitFor(onMap, "confirmed save completes requested departure");
  await applied();
  const persisted = (await ws("admin/get")).admin.modes.find((item) => item.mode_id === mode.mode_id);
  assert.equal(persisted.name, "Modo guardado B.5");
  assert.equal(persisted.brightness, 127);
  await openPanel();
  console.log("B.5: installed sidebar, keyboard, draft cancellation, conflict, discard and confirmed navigation");
}
