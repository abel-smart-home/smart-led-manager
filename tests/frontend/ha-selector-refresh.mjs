import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { waitFor } from "./ha-browser-session.mjs";

export async function checkSelectorRefresh({ api, run, send, ws, entryId, profile, applied, saveAdmin, openPanel, openNativeModeAction, zone, light, output }) {
  const directory = join(output, "d441-b5");
  await mkdir(directory, { recursive: true });
  const core = (await api("/api/config")).version;
  const script = "slm_b5_selector";
  const configuration = "/api/config/script/config/" + script;
  const action = "activate_mode";
  const service = "smart_led_manager." + action;
  const path = await run("location.origin + '/config/script/edit/' + " + JSON.stringify(script));
  const metadata = `document.querySelector('home-assistant').hass`;
  const selector = "deepFind('ha-selector-select')";
  const live = (id) => run(`${selector}?.selector?.select?.options?.find((option) => option.value === ${JSON.stringify(id)})?.label ?? null`);

  await openPanel();
  const mode = await saveAdmin("mode", {
    name: "Selector B.5", zone_id: zone.zone_id, targets: [light], expose_switch: true,
  });
  await api(configuration, { alias: "Script de selector B.5", sequence: [{ action: service, data: { mode_id: mode.mode_id } }] });
  const original = await api(configuration);
  const traces = [];
  await openNativeModeAction(path, service);
  await waitFor(async () => await live(mode.mode_id) === `Selector B.5 — ${zone.name}`, "initial native selector label");

  const catalogUrl = new URL("/smart-led-manager-editor", path).href;
  const {targetId} = await send("Target.createTarget", {url: catalogUrl, background: true});
  const [port] = (await readFile(join(profile, "DevToolsActivePort"), "utf8")).split(/\r?\n/);
  const target = await waitFor(async () => {
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    return pages.find((page) => page.id === targetId && page.webSocketDebuggerUrl);
  }, "second tab target");
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  let request = 0;
  async function inCatalog(expression) {
    const id = ++request;
    const reply = new Promise((resolve, reject) => {
      function receive({data}) {
        const response = JSON.parse(data);
        if (response.id !== id) return;
        socket.removeEventListener("message", receive);
        const error = response.error?.message ?? response.result?.exceptionDetails?.exception?.description;
        if (error) reject(Error(error));
        else resolve(response.result.result.value);
      }
      socket.addEventListener("message", receive);
    });
    socket.send(JSON.stringify({id, method: "Runtime.evaluate", params: {expression, awaitPromise: true, returnByValue: true}}));
    return reply;
  }
  try {
    await once(socket, "open");
    const user = await waitFor(() => inCatalog("document.querySelector('home-assistant')?.hass?.user?.id"), "second tab in the same Home Assistant session");
    assert.equal(user, await run(`${metadata}.user.id`));

    for (const [name, changes, wanted] of [
      ["rename", { kind: "mode", operation: "update", item_id: mode.mode_id,
        item: { name: "Selector renombrado B.5" } }, `Selector renombrado B.5 — ${zone.name}`],
      ["delete", { kind: "mode", operation: "delete", item_id: mode.mode_id, selected: false }, null],
    ]) {
      const previous = (await applied()).applied_revision;
      const payload = {type: "smart_led_manager/admin/mutate", entry_id: entryId, revision: previous, ...changes};
      const receipt = await inCatalog(`${metadata}.callWS(${JSON.stringify(payload)})`);
      await applied(receipt.revision);
      const published = await run(`${metadata}.callWS({type:'get_services'}).then(({smart_led_manager}) => [
        'activate_mode','deactivate_mode','set_zone_mode'].map(key => smart_led_manager[key].fields.mode_id.selector.select.options
          .find((option) => option.value === ${JSON.stringify(mode.mode_id)})?.label ?? null))`);
      assert.deepEqual(published, [wanted, wanted, wanted]);
      const open = await live(mode.mode_id);
      await run(`(() => {
        const row = deepFind('ha-automation-action-row');
        const toggle = row.shadowRoot.querySelector('ha-automation-row');
        if (toggle) { toggle.click(); toggle.click(); }
        else row.expand();
      })()`);
      await waitFor(() => run(`!!${selector}?.selector`), "reopened native action");
      const reopened = await live(mode.mode_id);
      await send("Page.reload", {ignoreCache: false});
      await waitFor(() => run(`typeof deepFind === 'function' && deepFind('ha-automation-action-row')?.action?.action === ${JSON.stringify(service)}`), "native script after normal reload");
      if (!await run(`!!${selector}`)) await run("deepFind('ha-automation-action-row').shadowRoot.querySelector('ha-automation-row').click()");
      await waitFor(() => run(`!!${selector}?.selector`), "selector after normal refresh");
      assert.equal(await live(mode.mode_id), wanted);
      assert.deepEqual(await api(configuration), original);
      const screenshot = await send("Page.captureScreenshot", {format: "png", fromSurface: true});
      await writeFile(join(directory, `native-selector-${name}.png`), Buffer.from(screenshot.data, "base64"));
      traces.push({ name, id: mode.mode_id, previous, applied: receipt.revision, published,
        open, reopened, reloaded: wanted, level: open === wanted ? "A" : reopened === wanted ? "B" : "C" });
      if (name === "rename") {
        await api(`/api/services/script/${script}`, {});
        assert.equal((await ws("admin/get")).admin.status[zone.zone_id].selected_mode_id, mode.mode_id);
        await api("/api/services/smart_led_manager/deactivate_mode", {mode_id: mode.mode_id});
      }
    }
    const rejection = await run(`${metadata}.callWS({type:'call_service',domain:'smart_led_manager',service:'activate_mode',
      service_data:{mode_id:${JSON.stringify(mode.mode_id)}}}).then(() => null, (error) => error.code)`);
    assert.equal(rejection, "service_validation_error");
    const browser = (await send("Browser.getVersion")).product;
    await writeFile(join(directory, "selector-refresh.json"), JSON.stringify({ core, browser, traces, rejection }, null, 2) + "\n");
  } finally {
    socket.close();
    await send("Target.closeTarget", {targetId});
  }
  await openPanel();
  console.log("B.5: native selector normal refresh, stable ID, historic script and deleted reference",
    core, traces.map(({name, level}) => `${name}=${level}`).join(", "));
}
