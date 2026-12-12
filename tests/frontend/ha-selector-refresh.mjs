import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { waitFor } from "./ha-browser-session.mjs";

export async function checkSelectorRefresh({ api, run, send, ws, entryId, applied, saveAdmin, openPanel, openNativeModeAction, zone, light, output }) {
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

  const tab = "slm-b5-catalog";
  const popup = await send("Runtime.evaluate", {
    expression: `!!(window.slmB5Catalog = window.open('/smart-led-manager-editor', '${tab}'))`,
    userGesture: true, returnByValue: true,
  });
  assert.equal(popup.result?.value, true, "a second same-session tab opened");
  await waitFor(() => run("!!window.slmB5Catalog?.document.querySelector('home-assistant')?.hass?.user"), "second tab in the same Home Assistant session");
  assert.equal(await run(`window.slmB5Catalog.document.querySelector('home-assistant').hass.user.id === ${metadata}.user.id`), true);

  for (const [name, changes, wanted] of [
    ["rename", { kind: "mode", operation: "update", item_id: mode.mode_id,
      item: { name: "Selector renombrado B.5" } }, `Selector renombrado B.5 — ${zone.name}`],
    ["delete", { kind: "mode", operation: "delete", item_id: mode.mode_id, selected: false }, null],
  ]) {
    const previous = (await applied()).applied_revision;
    const payload = {type: "smart_led_manager/admin/mutate", entry_id: entryId, revision: previous, ...changes};
    const receipt = await run(`window.open('', '${tab}').document.querySelector('home-assistant').hass.callWS(${JSON.stringify(payload)})`);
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
  await run(`window.open('', '${tab}').close()`);
  await openPanel();
  console.log("B.5: native selector normal refresh, stable ID, historic script and deleted reference");
}
