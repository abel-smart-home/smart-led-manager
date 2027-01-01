// Capture the installed panel, including the native Home Assistant shell.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { reportFailure, waitFor, withPanelBrowser } from "./ha-browser-session.mjs";
import { checkPanelBrightness } from "./ha-panel-brightness.mjs";
import { checkNativeBrightness } from "./ha-native-brightness.mjs";
import { checkManualRelease } from "./ha-manual-release.mjs";
import { checkModeDeletion } from "./ha-mode-deletion.mjs";
import { checkPanelNavigation } from "./ha-panel-navigation.mjs";
import { checkSelectorRefresh } from "./ha-selector-refresh.mjs";
import { checkB5Core } from "./ha-b5-core.mjs";
import { diagnosticPath, withCiTrace } from "./ha-ci-trace.mjs";

const origin = "http://127.0.0.1:8123";
const [chrome, output] = process.argv.slice(2);
assert.ok(chrome && output, "Pass the browser executable and an output directory");
const { version: integrationVersion } = JSON.parse(await readFile(
  new URL("../../custom_components/smart_led_manager/manifest.json", import.meta.url),
  "utf8",
));
await checkB5Core(chrome, output);
const light = "light.office";
const kitchenWindow = "cover.kitchen_window";
const backyard = "binary_sensor.movement_backyard";
const basement = "binary_sensor.basement_floor_wet";
const sources = {
  temperature: ["sensor.office_temperature", "Temperatura Oficina", "temperature", "°C", "23"],
  humidity: ["sensor.office_humidity", "Humedad Oficina", "humidity", "%", "55"],
  power: ["sensor.living_power", "Potencia Sala", "power", "W", "220"],
  energy: ["sensor.living_energy", "Energía acumulada Sala", "energy", "kWh", "8"],
  security: ["binary_sensor.front_door", "Puerta de entrada", "door", null, "on"],
  presence: ["binary_sensor.living_motion", "Movimiento Sala", "motion", null, "on"],
};

await withCiTrace(join(output, "ci-browser.json"), runBrowser);

async function runBrowser(trace) {
  const sentCommands = new Map();
  trace.phase("installed Core 2026.11.3");
  const image = execFileSync("docker", ["inspect", "--format", "{{.Image}}", "slm-ha"], { encoding: "utf8" }).trim();
  trace.note("core.image", { image: "ghcr.io/home-assistant/home-assistant:2026.11.3", digest: image }, true);
  return withPanelBrowser({
  chrome,
  origin,
  trace,
  async prepare(api) {
    await waitFor(async () => {
      try {
        await Promise.all([kitchenWindow, backyard, basement].map((entity) => api("/api/states/" + entity)));
        return true;
      } catch { return false; }
    }, "the installed Demo integration", 90);
    await api("/api/states/" + light, {
      state: "off", attributes: { friendly_name: "Luz Oficina", supported_color_modes: ["rgb"] },
    });
    for (const [id, name, deviceClass, unit, state] of Object.values(sources)) {
      await api("/api/states/" + id, {
        state, attributes: { friendly_name: name, device_class: deviceClass, ...(unit && { unit_of_measurement: unit }) },
      });
    }
    await api("/api/states/input_select.office_scene", {
      state: "Lectura", attributes: { friendly_name: "Escena Oficina", options: ["Lectura", "Reposo"] },
    });
    await api("/api/states/sensor.office_phase", {
      state: "Inactivo", attributes: { friendly_name: "Fase Oficina" },
    });
    await api("/api/states/light.external", { state: "off", attributes: { friendly_name: "Luz externa" } });
    await api("/api/states/light.mixed_group", {
      state: "off", attributes: { friendly_name: "Grupo mixto", entity_id: [light, "light.external"] },
    });
    return [light];
  },
  onEvent(event) {
    if (event.method === "Network.webSocketFrameSent" || event.method === "Network.webSocketFrameReceived") {
      try {
        const payload = JSON.parse(event.params.response.payloadData);
        if (event.method.endsWith("Sent") && payload.id) sentCommands.set(payload.id, payload.type);
        if (payload.success === false) console.log("WebSocket", sentCommands.get(payload.id), payload.error?.code);
      } catch { /* Non-JSON control frame. */ }
    }
    if (event.method === "Runtime.exceptionThrown") {
      console.log("Browser", event.params.exceptionDetails.text, event.params.exceptionDetails.exception?.className);
    }
    if (event.method === "Network.responseReceived" && event.params.response.status >= 400) {
      console.log("HTTP", event.params.response.status, diagnosticPath(event.params.response.url));
    }
  },
}, async ({ api, run, send, entryId, panelUrl, profile, devtoolsOrigin }) => {
  const referenceRule = await mutate("create", {rule:{
    type:"numeric", name:"Temperatura de Oficina", source:sources.temperature[0],
    targets:[light], mode:"interpolate", points:[{value:16,rgb:[0,0,255]},{value:36,rgb:[255,0,0]}],
    activation:{operator:"above",threshold:30}, priority:40,
  }});
  const planViews = {notice:"notifications", schedule:"scheduleTemplate", advanced:"advancedTemplate"};
  const smartViews = ["home", "smart", "energyMenu", "smartRules", "notifications", ...Object.keys(sources), ...Object.keys(planViews)];
  await mkdir(output, { recursive: true });
  const sets = [
    ["desktop", "light", 1280, 900],
    ["mobile", "dark", 390, 844],
  ];
  async function checkNavigation(view) {
    const info = await run(`(() => {
      const left = pick('[data-back=top]'), right = pick('[data-home=top]');
      return { count: panel().shadowRoot.querySelectorAll('[data-home=top]').length,
        position: left && right && right.getBoundingClientRect().left > left.getBoundingClientRect().left,
        icon: !!right?.querySelector('svg[aria-hidden=true]'),
        label: right?.textContent.trim(),
        width: pick('main').scrollWidth <= pick('main').clientWidth + 1 };
    })()`);
    if (view === "home") assert.equal(info.count, 0);
    else assert.ok(info.count === 1 && info.position && info.icon && info.label === "Inicio", `Invalid navigation in ${view}`);
    assert.ok(info.width, `Horizontal overflow in ${view}`);
  }
  for (const [device, theme, width, height] of sets) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
    for (const view of smartViews) {
      await send("Page.navigate", { url: panelUrl });
      try {
        await waitFor(() => run("typeof pick === 'function' && !!pick('.slm-tile')"), "the installed panel", 40);
      } catch (error) {
        await reportFailure(error, "Installed panel diagnostics", () => run(`({path: location.pathname, ready: document.readyState,
          tags: Array.from(document.body.children, (element) => element.tagName),
          panelRegistered: !!customElements.get('smart-led-manager-visual-editor')})`));
      }
      if (view !== "home") await run("click('[data-rules]')");
      if (view === "smartRules" || view === "notifications") {
        await run(`click('[data-smart-category=${view}]')`);
        await waitFor(() => run("!!pick('[data-create]:enabled')"), "the shared catalog");
        if (view === "smartRules") assert.match(await run("pick('.rule').textContent"), /Temperatura de Oficina/);
      }
      if (view === "energyMenu") await run("click('[data-smart-category=energyMenu]')");
      if (Object.hasOwn(sources, view)) {
        if (["power", "energy"].includes(view)) await run("click('[data-smart-category=energyMenu]')");
        await run("click('[data-smart-category=" + view + "]')");
        await waitFor(() => run("!!pick('.template-editor')"), view);
        const [entity, name] = sources[view];
        await run(`pick(".template-source").open = true;
          change('[data-path="name"]', ${JSON.stringify(name)}, 'input');
          change('[data-path="source"]', ${JSON.stringify(entity)}, 'change');
          change('[data-add-choice="target_selection.entities"]', "${light}", 'change');`);
        if (["security", "presence"].includes(view)) await run("change('[data-path=state]', 'on', 'change')");
        assert.ok(await run("!!pick('[data-save]:enabled')"), "Invalid draft for " + view);
      }
      if (Object.hasOwn(planViews, view)) {
        await run(`click('[data-smart-category=${planViews[view]}]')`);
        if (view === "notice") {
          await waitFor(() => run("!!pick('[data-create]:enabled')"), "the notice catalog");
          await run("click('[data-create]')");
        }
        const editor = view === "advanced" ? '[data-path="conditions.type"]' : ".plan-editor";
        await waitFor(() => run(`!!pick(${JSON.stringify(editor)})`), view);
        const title = {notice:"Límite de energía", schedule:"Iluminación nocturna", advanced:"Iluminar si hay presencia"}[view];
        await run(`change('[data-path="name"]', ${JSON.stringify(title)}, 'input');
          change('[data-add-choice="target_selection.entities"]', "${light}", 'change');`);
        if (view === "notice") {
          assert.equal(await run("!!pick('[data-path=max_wait]')"), false);
          await run(`change('[data-path="name"]', 'Lavadora terminada', 'input');
            change('[data-path=duration]', '10', 'input');
            change('[data-color]', '#21c157', 'change');
            click('[data-temporal-policy=resume]'); click('[data-boolean=pause_unavailable]')`);
          assert.match(await run("pick('[data-timing-summary]').textContent"), /310 s/);
        } else {
          if (view === "advanced") {
            await run(`change('[data-path="conditions.conditions.0.entity_id"]', '${sources.presence[0]}', 'change');
              change('[data-path="conditions.conditions.0.state"]', 'on', 'change')`);
            assert.ok(await run(`!pick('.plan-editor') && !pick('[data-plan-advanced]') &&
              !pick('[data-path=source]') && pick('main').textContent.includes('Regla continua')`));
          }
          await run("click('[data-simulate-plan]')");
          await waitFor(() => run("!!pick('[data-preview-result][role=status]')"), "the local activation preview");
        }
      }
      await run("document.fonts.ready.then(() => true)");
      await delay(700); // Allow the native startup overlay to finish fading.
      await checkNavigation(view);
      const screenshot = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
      await writeFile(join(output, device + "-" + view + ".png"), Buffer.from(screenshot.data, "base64"));
      console.log(device, view, await run("pick('h1').textContent"));
      if (view === "notice") {
        const before = await api("/api/states/" + light);
        const beforeRevision = await run("panel()._revision");
        await run("pick('.slm-timing').scrollIntoView({block:'start'})");
        await captureSetting(device, "notice-behavior");
        await run("pick('[data-timing-preview]').scrollIntoView({block:'center'})");
        await captureSetting(device, "notice-simulation");
        await run(`click('[data-timing-action=start]');
          for (let i=0; i<3; i++) click('[data-timing-action=advance]');
          click('[data-timing-action=interrupt]'); click('[data-timing-action=offline]');
          for (let i=0; i<15; i++) click('[data-timing-action=advance]');`);
        assert.match(await run(`pick('[data-time-target="0"]').textContent`), /7 s restantes/);
        assert.match(await run(`pick('[data-time-target="1"]').textContent`), /7 s restantes/);
        await run("click('[data-timing-action=expire]')");
        assert.match(await run(`pick('[data-time-target="1"]').textContent`), /Aviso finalizado/);
        await run("click('[data-timing-action=stop]')");
        assert.deepEqual(await api("/api/states/" + light), before);
        assert.equal(await run("panel()._revision"), beforeRevision);
      }
      if (view === "home") {
        const layout = await run(`({
          columns: getComputedStyle(pick(".slm-grid")).gridTemplateColumns.split(" ").length,
          width: pick(".slm-home").getBoundingClientRect().width,
          targets: [...pick(".slm-grid").children].map((button) => button.getBoundingClientRect().height),
        })`);
        assert.equal(layout.columns, device === "desktop" ? 2 : 1);
        assert.ok(layout.width <= 1000 && layout.targets.length === 5 && layout.targets.every((size) => size >= 44));
        await send("Page.bringToFront");
        assert.ok(await run(`(() => {
          const tile = pick("[data-rules]");
          tile.focus();
          return tile.matches(":focus");
        })()`), "The smart lighting tile did not accept keyboard focus");
        const space = { key: " ", code: "Space", windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32 };
        await send("Input.dispatchKeyEvent", { type: "keyDown", ...space, text: " ", unmodifiedText: " " });
        await send("Input.dispatchKeyEvent", { type: "keyUp", ...space });
        await waitFor(() => run("!!pick('[data-smart-category=smartRules]')"), "keyboard navigation");
      }
    }
  }

  const notice = {type:"notice", name:"Aviso original", targets:[light], rgb_color:[255,128,0], duration:5};
  async function mutate(operation, fields) {
    const command = {type:"smart_led_manager/smart_rules/mutate", entry_id:entryId, operation, ...fields};
    const current = await run(`document.querySelector("home-assistant").hass.callWS({
      type:"smart_led_manager/editor/status",entry_id:${JSON.stringify(entryId)}})`);
    assert.equal(current.status, "ready");
    const result = await run(`document.querySelector("home-assistant").hass.callWS(${JSON.stringify({
      ...command,revision:current.applied_revision,
    })})`);
    await waitFor(() => run(`document.querySelector("home-assistant").hass.callWS({
      type:"smart_led_manager/editor/status",entry_id:${JSON.stringify(entryId)}
    }).then((value)=>value.applied_revision===${JSON.stringify(result.revision)})`), "applied notice revision");
    return result.rule;
  }
  const saved = await mutate("create", {rule:notice});
  const automationId = "slm_notice_probe";
  const automationPath = "/api/config/automation/config/" + automationId;
  await api(automationPath, {
    alias:"Prueba del selector de avisos", triggers:[], conditions:[],
    actions:[{action:"smart_led_manager.run_notice", data:{notice_id:saved.id}}],
  });
  await send("Emulation.setDeviceMetricsOverride", {width:1280,height:900,deviceScaleFactor:1,mobile:false});
  await send("Emulation.setEmulatedMedia", {features:[{name:"prefers-color-scheme",value:"light"}]});
  const actionRoute = origin + "/config/automation/edit/" + automationId;
  const noticeOptions = (metadata) =>
    metadata.smart_led_manager.run_notice.fields.notice_id.selector.select.options;
  async function openAutomation() {
    await send("Page.navigate", {url:actionRoute});
    await waitFor(() => run("!!deepFind('ha-automation-editor')?.config && !!deepFind('ha-automation-editor')?.hass?.services?.smart_led_manager?.run_notice"), "the native automation editor");
  }
  async function displayedOptions() {
    return noticeOptions(await run(`({smart_led_manager: {
      run_notice:deepFind("ha-automation-editor").hass.services.smart_led_manager.run_notice}
    })`));
  }
  await openAutomation();
  assert.deepEqual(await displayedOptions(), [{value:saved.id,label:"Aviso original"}]);
  const edits = [
    ["create", {rule:{...notice,name:"Aviso extra"}}],
    ["update", {rule_id:saved.id,rule:{...saved,name:"Aviso renombrado"}}],
    ["delete", {rule_id:saved.id}],
  ];
  for (const [operation, fields] of edits) {
    const before = await displayedOptions();
    await mutate(operation, fields);
    const metadata = noticeOptions(await run(`document.querySelector("home-assistant").hass.callWS({type:"get_services"})`));
    assert.notDeepEqual(metadata, before);
    const open = await displayedOptions();
    console.log("Native notice selector", operation, "open editor",
      JSON.stringify(open) === JSON.stringify(metadata) ? "updated" : "cached");
    await openAutomation();
    assert.deepEqual(await displayedOptions(), metadata);
    console.log("Native notice selector", operation, "fresh editor verified");
  }
  const storedAutomation = await api(automationPath);
  assert.equal(storedAutomation.actions[0].data.notice_id, saved.id);
  await mutate("delete", {rule_id:referenceRule.id});

  const ws = (type, fields = {}) => run(`document.querySelector('home-assistant').hass.callWS(${JSON.stringify({
    type: `smart_led_manager/${type}`, entry_id: entryId, ...fields,
  })})`);
  async function applied(revision) {
    return waitFor(async () => {
      const status = await ws("editor/status");
      return status.status === "ready" && (!revision || status.applied_revision === revision) && status;
    }, "the applied settings revision");
  }
  async function openPanel() {
    await send("Page.navigate", { url: panelUrl });
    await waitFor(() => run("typeof pick === 'function' && !!pick('.slm-tile')"), "the administration center");
  }
  async function openSettings(view) {
    await openPanel();
    await run("click('[data-admin-view=settings]')");
    if (view === "settings") return;
    await run(`click('[data-settings-view=${view}]')`);
    if (view === "general" || view === "priorities") {
      await waitFor(() => run("!!pick('[data-save]:enabled')"), `the ${view} preferences`);
    } else if (view === "recovery") {
      await waitFor(() => run("!!pick('[data-path=profile]:enabled')"), "the recovery preferences");
    } else if (view === "diagnostics") {
      await waitFor(() => run("!!pick('[data-refresh-diagnostics]:enabled') && !!panel()._diagnostics?.runtime"), "the loaded diagnostics");
    }
  }
  const optionsFlowUrl = "/api/config/config_entries/options/flow";
  const nativeFlow = await api(optionsFlowUrl, { handler: entryId });
  const nativeForm = optionsFlowUrl + "/" + nativeFlow.flow_id;
  assert.equal((await api(nativeForm, {next_step_id:"advanced"})).step_id, "advanced");
  const prefs = {tie_breaker:"oldest",manual_policy:"service_only",min_command_interval:0.5};
  assert.equal((await api(nativeForm, prefs)).type, "create_entry");
  await applied();
  await openSettings("priorities");
  assert.equal(await run("pick('[data-path=tie_breaker]').value"), "oldest");
  assert.equal(await run("pick('[data-path=min_command_interval]').value"), "0.5");
  assert.equal(await run("pick('[data-admin-expanded=network]').open"), false);
  await run(`pick('[data-admin-expanded=network]').open = true;
    change('[data-path=min_command_interval]', '0.53', 'input')`);
  assert.ok(await run("pick('[data-save]').disabled && !pick('[data-interval-error]').hidden"));
  await run("click('[data-reset-preferences]')");
  assert.equal(await run("pick('[data-path=tie_breaker]').value"), "newest");
  assert.equal((await ws("admin/get")).admin.preferences.tie_breaker, "oldest");
  await run("click('[data-discard]'); click('[data-exit-continue]')");
  assert.equal(await run("pick('[data-path=min_command_interval]').value"), "0.75");
  await run("click('[data-discard]'); click('[data-exit-discard]')");
  await run("click('[data-settings-view=priorities]')");
  await waitFor(() => run("!!pick('[data-save]:enabled')"), "persisted preferences after discard");
  assert.equal(await run("pick('[data-path=tie_breaker]').value"), "oldest");
  await run("change('[data-path=tie_breaker]', 'lexical', 'change'); click('[data-save]')");
  await waitFor(() => run("!!pick('.notice') && !!pick('[data-settings-view=priorities]')"), "confirmed save of priorities");
  assert.equal((await ws("admin/get")).admin.preferences.tie_breaker, "lexical");

  // MR-06: capture and exercise the new preference in the installed HA panel.
  const releaseField = "[data-admin-boolean=release_detected_manual_on_mode]";
  const releaseViews = [
    ["desktop-light", "light", 1280, 900], ["desktop-dark", "dark", 1280, 900],
    ["mobile-light", "light", 390, 844], ["mobile-dark", "dark", 390, 844],
  ];
  await openSettings("priorities");
  assert.equal((await ws("admin/get")).admin.preferences.release_detected_manual_on_mode, false);
  assert.ok(await run(`!pick('${releaseField}')`));
  await run("change('[data-path=manual_policy]', 'respect', 'change')");
  assert.ok(await run(`!!pick('${releaseField}') && !pick('${releaseField}').checked`));
  async function captureManualModePreference(state) {
    for (const [device, theme, width, height] of releaseViews) {
      await send("Emulation.setDeviceMetricsOverride", {width,height,deviceScaleFactor:1,mobile:false});
      await send("Emulation.setEmulatedMedia", {features:[{name:"prefers-color-scheme",value:theme}]});
      await waitFor(() => run(`innerWidth === ${width} && innerHeight === ${height}`), "manual preference viewport");
      await run("document.fonts.ready.then(() => true)");
      await delay(400);
      await run(`pick('${releaseField}').closest('label').scrollIntoView({block:'center'})`);
      await checkNavigation("priorities");
      await captureSetting(device, "mr-" + state);
    }
  }
  await captureManualModePreference("unchecked");
  await run(`pick('${releaseField}').focus()`);
  for (const type of ["keyDown", "keyUp"]) {
    await send("Input.dispatchKeyEvent", {type,key:" ",code:"Space",windowsVirtualKeyCode:32});
  }
  assert.ok(await run(`pick('${releaseField}').checked`));
  assert.ok(await run(`panel().shadowRoot.activeElement === pick('${releaseField}')`));
  await captureManualModePreference("checked");
  await run("click('[data-home=top]'); click('[data-exit-continue]')");
  assert.ok(await run(`pick('${releaseField}').checked`));
  await run("click('[data-save]')");
  await waitFor(() => run("!!pick('.notice') && !!pick('[data-settings-view=priorities]')"), "confirmed manual-mode release preference");
  assert.equal((await ws("admin/get")).admin.preferences.release_detected_manual_on_mode, true);
  await openSettings("priorities");
  assert.ok(await run(`pick('${releaseField}').checked`));
  await run(`click('${releaseField}'); change('[data-path=manual_policy]', 'service_only', 'change'); click('[data-save]')`);
  await waitFor(() => run("!!pick('.notice') && !!pick('[data-settings-view=priorities]')"), "restore lab manual preferences");
  assert.equal((await ws("admin/get")).admin.preferences.release_detected_manual_on_mode, false);

  await run("click('[data-settings-view=general]')");
  await waitFor(() => run("!!pick('[data-save]:enabled')"), "the general settings");
  assert.ok(await run("pick('[data-admin-boolean=show_sidebar]').checked"));
  await run("click('[data-admin-boolean=show_sidebar]'); click('[data-save]')");
  await waitFor(() => run("!!pick('.notice') && !!pick('[data-settings-view=general]')"), "confirmed sidebar change");
  assert.equal((await ws("admin/get")).admin.preferences.show_sidebar, false);
  assert.equal(await run("document.querySelector('home-assistant').hass.panels['smart-led-manager-editor'].title"), null);
  await run("click('[data-settings-view=nativeSettings]'); click('.slm-native-action')");
  await waitFor(() => run("location.pathname === '/config/integrations/integration/smart_led_manager'"), "the native integration page");
  const centerFlow = await api(optionsFlowUrl, { handler: entryId });
  const centerFormUrl = optionsFlowUrl + "/" + centerFlow.flow_id;
  const centerForm = await api(centerFormUrl, {next_step_id:"admin_center"});
  assert.equal(centerForm.description_placeholders.path, "/smart-led-manager-editor");
  await openPanel();
  assert.equal(await run("panel()._entryId"), entryId);
  assert.equal((await api(centerFormUrl, {show_sidebar:true})).type, "create_entry");
  await applied();
  console.log("Settings shared the native entry, retained drafts, and confirmed panel writes");

  const standard = {profile:"balanced", attempts:8, initial:5, max:60, resync:true, verify:false, settle:5};
  await openSettings("recovery");
  assert.deepEqual((await ws("admin/get")).admin.recovery, standard);
  assert.match(await run("pick('[data-recovery-summary]').textContent"), /4 min 20 s/);
  assert.ok(await run("pick('[data-save]').disabled"));
  await run("change('[data-path=profile]', 'basic', 'change')");
  assert.match(await run("pick('[data-recovery-summary]').textContent"), /10 · 10 · 20 s/);
  await run("change('[data-path=profile]', 'persistent', 'change'); change('[data-path=profile]', 'custom', 'change')");
  await run(`change('[data-path=attempts]', '0', 'input'); change('[data-path=initial]', '6', 'input');
    change('[data-path=max]', '5', 'input')`);
  assert.ok(await run("pick('[data-save]').disabled && !!pick('[data-recovery-summary] [role=alert]')"));
  await run("change('[data-path=max]', '12', 'input'); click('[data-admin-boolean=verify]')");
  await run("change('[data-path=settle]', '21', 'input')");
  assert.ok(await run("pick('[data-save]').disabled"));
  await run("change('[data-path=settle]', '2', 'input'); click('[data-admin-boolean=resync]')");
  assert.match(await run("pick('[data-recovery-summary]').textContent"), /Sin reintentos adicionales/);
  await run("click('[data-recovery-step=lost]'); click('[data-recovery-step=restored]')");
  assert.match(await run("pick('.slm-recovery-preview').textContent"), /sin resincronización/);
  await run("click('[data-home=top]'); click('[data-exit-continue]')");
  assert.ok(await run("pick('[data-path=attempts]').value === '0' && panel().shadowRoot.activeElement === pick('[data-home=top]')"));
  await run("click('[data-save]')");
  await waitFor(() => run("!!pick('.notice') && !!pick('[data-settings-view=recovery]')"), "confirmed recovery save");
  const custom = {profile:"custom", attempts:0, initial:6, max:12, resync:false, verify:true, settle:2};
  assert.deepEqual((await ws("admin/get")).admin.recovery, custom);

  await openSettings("recovery");
  await run("click('[data-reset-preferences]')");
  assert.equal(await run("pick('[data-path=profile]').value"), "balanced");
  assert.deepEqual((await ws("admin/get")).admin.recovery, custom);
  const flow = await api(optionsFlowUrl, {handler:entryId});
  const nativeRecovery = optionsFlowUrl + "/" + flow.flow_id;
  await api(nativeRecovery, {next_step_id:"advanced"});
  const options = (await ws("admin/get")).admin.preferences;
  const persistent = { ...standard, profile:"persistent", attempts:12, initial:10, max:120 };
  assert.equal((await api(nativeRecovery, {
    tie_breaker:options.tie_breaker, manual_policy:options.manual_policy,
    min_command_interval:options.min_command_interval, recovery:persistent,
  })).type, "create_entry");
  await applied();
  await waitFor(() => run("!!pick('[data-save]:enabled')"), "the dirty recovery draft after native save");
  await run("click('[data-save]')");
  await waitFor(() => run(
    "pick('.message.error')?.textContent.includes('otra sesión') && !!pick('[data-discard]:enabled')",
  ), "the recovery conflict and enabled Cancel button");
  assert.equal(await run("pick('[data-path=profile]').value"), "balanced");
  await run("click('[data-discard]')");
  await waitFor(() => run("!!pick('[data-exit-dialog]')?.open"), "the recovery discard dialog");
  await run("click('[data-exit-discard]')");
  await openSettings("recovery");
  assert.deepEqual((await ws("admin/get")).admin.recovery, persistent);
  assert.equal(await run("pick('[data-path=profile]').value"), "persistent");
  await run("click('[data-reset-preferences]'); click('[data-save]')");
  await waitFor(() => run("!!pick('.notice') && !!pick('[data-settings-view=recovery]')"), "confirmed recovery defaults");
  assert.deepEqual((await ws("admin/get")).admin.recovery, standard);
  console.log("Recovery preset and custom limits, no-I/O demonstration, conflict, discard, native settings, and confirmed save verified");

  await api("/api/states/" + light, {state:"unavailable",attributes:{friendly_name:"Luz Oficina",supported_color_modes:["rgb"]}});
  async function saveAdmin(kind, item) {
    const {applied_revision: revision} = await applied();
    const response = await ws("admin/mutate", {revision, kind, operation:"create", item});
    await applied(response.revision);
    return response.item;
  }
  const zone = await saveAdmin("zone", {name:"Oficina",targets:[light]});
  const mode = await saveAdmin("mode", {name:"Cine",zone_id:zone.zone_id,targets:[light],rgb_color:[102,51,255],brightness:64,priority:60});
  await ws("admin/mode", {revision:(await applied()).applied_revision, mode_id:mode.mode_id, active:true});
  await mutate("create", {rule:{type:"state",name:"Entrada cerrada",source:sources.security[0],state:"off",targets:[light],rgb_color:[255,100,0]}});
  const timingNotice = await mutate("create", {rule:{
    ...notice, name:"Aviso con pausa", duration:120, priority:70, temporary_policy:"resume",
    max_wait:300, pause_unavailable:true,
  }});
  await api("/api/services/smart_led_manager/notify", {request_id:"sample-alert",name:"Aviso de prueba",targets:[light],rgb_color:[255,204,128],priority:80,duration:150});
  await api("/api/services/smart_led_manager/run_notice", {notice_id:timingNotice.id});

  const settingsViews = ["settings", "general", "priorities", "recovery", "diagnostics", "nativeSettings"];
  const adminViews = ["lights", "zones", "edit-zone", "modes", "create-mode", "edit-mode", "exit-dialog", "compatible"];
  async function captureSetting(device, view) {
    const screenshot = await send("Page.captureScreenshot", {format:"png",fromSurface:true});
    await writeFile(join(output, `${device}-${view}.png`), Buffer.from(screenshot.data, "base64"));
  }
  for (const [device, theme, width, height] of sets) {
    await send("Emulation.setDeviceMetricsOverride", {width,height,deviceScaleFactor:1,mobile:false});
    await send("Emulation.setEmulatedMedia", {features:[{name:"prefers-color-scheme",value:theme}]});
    for (const view of settingsViews) {
      await openSettings(view);
      await run("document.fonts.ready.then(() => true)");
      await delay(400);
      await checkNavigation(view);
      if (view === "recovery") {
        const sizes = await run(`(() => {
          const checkbox = pick('[data-admin-boolean=resync]');
          const summary = pick('.slm-recovery-metrics strong');
          return {
            width: checkbox.getBoundingClientRect().width,
            height: checkbox.getBoundingClientRect().height,
            emphasis: parseFloat(getComputedStyle(summary).fontSize) >
              parseFloat(getComputedStyle(summary.previousElementSibling).fontSize),
          };
        })()`);
        assert.deepEqual(sizes, {width:20, height:20, emphasis:true});
      }
      await captureSetting(device, view);
      console.log(device, view, await run("pick('h1').textContent"));
      if (view === "recovery") {
        await run("pick('.slm-recovery-demo').scrollIntoView({block:'end'})");
        await captureSetting(device, "recovery-demo");
        await run("pick('[data-path=profile]').scrollIntoView({block:'center'})");
        const catalogBefore = await ws("admin/get");
        const lightBefore = await api("/api/states/" + light);
        await run("click('[data-recovery-step=lost]')");
        assert.match(await run("pick('.slm-recovery-preview').textContent"), /desconectada/);
        await run("click('[data-recovery-step=restored]')");
        assert.match(await run("pick('.slm-recovery-preview').textContent"), /Lectura vigente/);
        await run("click('[data-recovery-step=available]')");
        assert.equal((await ws("admin/get")).revision, catalogBefore.revision);
        assert.deepEqual(await api("/api/states/" + light), lightBefore);
      }
      if (view === "diagnostics") {
        await run("pick('[data-admin-expanded=diagnostic-activity]').open = true");
        assert.equal(await run("panel()._diagnostics.runtime.temporary.find(row => row.target === 'light.office').remaining"), 120);
        assert.ok(await run("pick('main').textContent.includes('Ejecuciones temporales por luz')"));
        await run("Array.from(panel().shadowRoot.querySelectorAll('h2')).find(el => el.textContent.includes('Ejecuciones temporales')).scrollIntoView({block:'center'})");
        await captureSetting(device, "diagnostics-timing");
        assert.match(await run("pick('.slm-diagnostic-list').textContent"), /Aviso de prueba[\s\S]*80|80[\s\S]*Aviso de prueba/);
        const readAt = await run("panel()._diagnostics.runtime.captured_at");
        assert.ok(await run(`pick('.slm-settings-hint[role=status]').textContent ===
          new Date(panel()._diagnostics.runtime.captured_at).toLocaleString('es', {timeZone: panel()._hass.config.time_zone})`),
        "Diagnostics did not use the Home Assistant language and time zone");
        await run("click('[data-refresh-diagnostics]')");
        await waitFor(() => run(`!!pick('[data-refresh-diagnostics]:enabled') && panel()._diagnostics.runtime.captured_at !== ${JSON.stringify(readAt)}`), "the refreshed diagnostics");
        await run("pick('[data-download-diagnostics]').scrollIntoView({block:'end'})");
        await captureSetting(device, "diagnostics-activity");
        if (device === "desktop") {
          const downloads = join(profile, "downloads");
          await send("Browser.setDownloadBehavior", {behavior:"allow",downloadPath:downloads});
          await run("click('[data-download-diagnostics]')");
          const diagnostic = await waitFor(async () => {
            try {
              return JSON.parse(await readFile(join(downloads, "smart-led-manager-diagnostics.json"), "utf8"));
            } catch (error) { if (error.code !== "ENOENT") throw error; }
          }, "the downloaded diagnostics");
          assert.equal(diagnostic.data.runtime.winners[light], "sample-alert");
          assert.equal(diagnostic.data.runtime.version, integrationVersion);
          assert.deepEqual(diagnostic.data.runtime.pending_controller_targets, []);
          assert.deepEqual(diagnostic.data.runtime.retained_controller_targets, [light]);
          assert.deepEqual(diagnostic.data.runtime.unavailable_managed_targets, [light]);
          console.log("Native diagnostic download verified with its current winner and version");
        }
      }
    }
    for (const view of adminViews) {
      await openPanel();
      if (view === "compatible") {
        await run("click('[data-rules]'); click('[data-smart-category=advancedTemplate]')");
        await waitFor(() => run(`!!pick('[data-path="conditions.type"]')`), "the direct advanced editor");
        assert.ok(await run("!pick('.plan-editor') && !pick('[data-plan-advanced]')"));
      } else {
        const section = ["edit-zone", "exit-dialog"].includes(view) ? "zones" : ["create-mode", "edit-mode"].includes(view) ? "modes" : view;
        await run(`click('[data-admin-view=${section}]')`);
        const ready = section === "lights" ? "[data-save]:enabled" : "[data-admin-edit]:enabled";
        await waitFor(() => run(`!!pick(${JSON.stringify(ready)})`), `the ${section} view`);
        if (view === "create-mode") await run("click('[data-admin-create]')");
        if (["edit-zone", "edit-mode", "exit-dialog"].includes(view)) await run("click('[data-admin-edit]')");
        if (view === "exit-dialog") {
          await run("change('[data-path=name]', 'Oficina temporal', 'input'); click('[data-home=top]')");
          assert.ok(await run("pick('[data-exit-dialog]').open && panel().shadowRoot.activeElement === pick('[data-exit-continue]')"));
        }
      }
      await run("document.fonts.ready.then(() => true)");
      await delay(400);
      await checkNavigation(view);
      await captureSetting(device, view);
      if (["create-mode", "edit-mode"].includes(view)) {
        assert.equal(await run("pick('[data-path=turn_on]').value"), "on");
        const guide = "pick('[data-admin-expanded=haGuide]')";
        assert.equal(await run(guide + ".open"), false);
        assert.equal(await run("!!pick('.slm-ha-label')"), view === "edit-mode");
        if (view === "edit-mode") {
          await run("pick('.slm-ha-control').scrollIntoView({block:'start'})");
          await captureSetting(device, "d3-guide-closed");
          await run(guide + ".querySelector('summary').click()");
          assert.equal(await run("pick('.slm-ha-label strong').textContent"), "Cine — Oficina");
          await captureSetting(device, "d3-guide-open");
          await run("click('[data-admin-expanded=haExample] summary'); pick('.slm-ha-example').scrollIntoView({block:'center'})");
          assert.match(await run("pick('.slm-ha-example').textContent"), /Cine — Oficina/);
          await captureSetting(device, "d3-guide-example");
          await run("click('[data-admin-expanded=haExample] summary')");
          await run("change('[data-path=name]', 'Borrador de Cine', 'input')");
          assert.equal(await run("pick('.slm-ha-label strong').textContent"), "Cine — Oficina");
          assert.equal(await run("pick('[data-ha-guide-draft]').hidden"), false);
          await run("change('[data-path=name]', 'Cine', 'input')");
          await run("click('[data-admin-boolean=expose_switch]'); click('[data-admin-boolean=switch_include_zone]')");
          assert.ok(await run(guide + ".open"));
          assert.equal(await run("pick('[data-switch-suggestion]').textContent"), "Cine — Oficina");
          await run("change('[data-switch-alias]', '  Cine   oficina ', 'input')");
          await run(`pick('[data-switch-alias]').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))`);
          await run("change('[data-switch-alias]', 'CINE OFICINA', 'input'); click('[data-switch-alias-add]')");
          assert.deepEqual(await run("panel()._draft.switch_aliases"), ["Cine oficina"]);
          await run("change('[data-switch-alias]', '', 'input'); pick('.slm-ha-switch').scrollIntoView({block:'start'})");
          await captureSetting(device, "d3-switch-aliases");
          await run("click('[data-switch-alias-remove]')");
          assert.deepEqual(await run("panel()._draft.switch_aliases"), []);
          await run("click('[data-discard]'); click('[data-exit-discard]')");
          assert.equal((await ws("admin/get")).admin.modes[0].expose_switch, false);
        }
      }
      console.log(device, view, await run("pick('h1').textContent"));
      if (view === "exit-dialog") {
        await run("click('[data-exit-continue]')");
        assert.ok(await run("panel().shadowRoot.activeElement === pick('[data-home=top]') && pick('[data-path=name]').value === 'Oficina temporal'"));
        await run("click('[data-home=top]'); click('[data-exit-discard]')");
        assert.ok(await run("!!pick('.slm-tile') && location.pathname === '/smart-led-manager-editor'"));
        assert.equal((await ws("admin/get")).admin.zones[0].name, "Oficina");
      } else if (view === "edit-zone") {
        await run("click('[data-back=top]')");
        assert.ok(await run("!!pick('[data-admin-edit]') && !pick('[data-path=name]')"));
      }
    }
  }
  const d3Action = {action:"smart_led_manager.activate_mode", data:{mode_id:mode.mode_id}};
  const d3ScriptId = "slm_native_script";
  const d3ScriptPath = "/api/config/script/config/" + d3ScriptId;
  await api(d3ScriptPath, {alias:"Guion de luces", sequence:[d3Action]});
  await api(automationPath, {alias:"Acciones de iluminación", triggers:[], conditions:[], actions:[d3Action]});
  const nativeActionRow = "deepFind('ha-automation-action-row')";
  async function openNativeModeAction(route, action) {
    await send("Page.navigate", {url:route});
    await waitFor(() => run(`${nativeActionRow}?.action?.action === ${JSON.stringify(action)}`), "the native action " + action);
    await run(`(() => {
      const action = ${nativeActionRow};
      const row = action.shadowRoot.querySelector('ha-automation-row');
      if (row) row.click();
      else action.expand();
    })()`);
  }
  for (const [device, theme, width, height] of sets) {
    await send("Emulation.setDeviceMetricsOverride", {width,height,deviceScaleFactor:1,mobile:false});
    await send("Emulation.setEmulatedMedia", {features:[{name:"prefers-color-scheme",value:theme}]});
    for (const [kind, route] of [["script", origin + "/config/script/edit/" + d3ScriptId], ["automation", actionRoute]]) {
      await openNativeModeAction(route, d3Action.action);
      await waitFor(() => run("deepFind('ha-selector-select')?.selector?.select?.options?.some((option) => option.label === 'Cine — Oficina')"), "the native " + kind + " mode selector");
      assert.equal(await run("deepFind('ha-selector-select').value"), mode.mode_id);
      await run("document.fonts.ready.then(() => true)");
      await delay(700);
      await run("deepFind('ha-selector-select').scrollIntoView({block:'center'})");
      await captureSetting(device, "d3-native-" + kind);
    }
  }
  assert.equal((await api(d3ScriptPath)).sequence[0].data.mode_id, mode.mode_id);
  await openSettings("priorities");
  await run("change('[data-path=tie_breaker]', 'newest', 'change'); click('[data-home=top]'); click('[data-exit-save]')");
  await waitFor(() => run("!!pick('.slm-tile') && !!pick('.notice') && location.pathname === '/smart-led-manager-editor'"), "confirmed save and return to Smart LED Manager home");
  assert.equal((await ws("admin/get")).admin.preferences.tie_breaker, "newest");
  console.log("Home and Back, focus restoration, confirmed save and discard verified");

  await openPanel();
  await run("click('[data-rules]'); click('[data-smart-category=advancedTemplate]')");
  const field = (path, value, event = "change") => run(`change(${JSON.stringify(`[data-path="${path}"]`)}, ${JSON.stringify(value)}, ${JSON.stringify(event)})`);
  await waitFor(() => run(`!!pick('[data-path="conditions.type"]')`), "the direct advanced editor");
  await field("name", "Regla continua de prueba", "input");
  await field("conditions.conditions.0.entity_id", sources.presence[0]);
  await field("conditions.conditions.0.state", "on");
  await run("click('[data-add-condition=conditions]')");
  await field("conditions.conditions.1.type", "not");
  await field("conditions.conditions.1.condition.entity_id", sources.security[0]);
  await field("conditions.conditions.1.condition.state", "off");
  const lightBefore = await api("/api/states/" + light);
  await run("click('[data-simulate-plan]')");
  await waitFor(() => run("pick('[data-preview-result][role=status]')?.textContent.includes('Solicitaría')"), "the nested preview using live states");
  await field("preview_state." + sources.security[0], "off");
  await run("click('[data-simulate-plan]')");
  await waitFor(() => run("pick('[data-preview-result][role=status]')?.textContent.includes('no solicitaría')"), "the nested preview using a state override");
  assert.deepEqual(await api("/api/states/" + light), lightBefore);
  await run(`change('[data-add-choice="target_selection.groups"]', "light.mixed_group", 'change'); click('[data-preview-targets]')`);
  await waitFor(() => run("!!pick('.message.error')"), "Core to reject a group with an unmanaged member");
  await run(`click('[data-remove-choice="target_selection.groups"][data-choice="light.mixed_group"]')`);
  await run(`change('[data-add-choice="target_selection.entities"]', "${light}", 'change'); click('[data-boolean=enabled]'); click('[data-save]')`);
  await waitFor(() => run("!!pick('.notice') && !!pick('[data-create]')"), "confirmed continuous rule");
  const advanced = (await ws("smart_rules/get")).rules.find(({ rule }) => rule.name === "Regla continua de prueba").rule;
  assert.equal(advanced.type, "continuous");
  assert.equal(advanced.conditions.conditions[1].type, "not");
  assert.ok(!("source" in advanced));
  const schedule = await mutate("create", { rule: {
    type: "continuous", name: "Solo horario de prueba", enabled: false, targets: [light],
    schedule: { weekdays: ["mon"], after: "19:00", before: "23:00" }, rgb_color: [255, 136, 0],
  } });
  async function openCatalog() {
    await openPanel();
    await run("click('[data-rules]'); click('[data-smart-category=smartRules]')");
    await waitFor(() => run("!!pick('[data-create]:enabled')"), "the common rule catalog");
  }
  const editRule = (id) => run(`click(${JSON.stringify(`[data-edit="${id}"]`)})`);
  await openCatalog();
  await editRule(schedule.id);
  assert.ok(await run("!!pick('.plan-editor') && !pick('[data-path=source]')"));
  await run("pick('[data-admin-expanded=plan-advanced]').open = true");
  assert.equal(await run("pick('[data-plan-advanced]').textContent.trim()"), "Edición avanzada");

  async function captureControl(device, title, path) {
    await run(`pick(${JSON.stringify(`[data-path="${path}"]`)}).scrollIntoView({block:'center'})`);
    await checkNavigation(title);
    const screenshot = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
    await writeFile(join(output, device + "-" + title + ".png"), Buffer.from(screenshot.data, "base64"));
  }
  for (const [device, theme, width, height] of sets) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
    await openCatalog();
    await editRule(advanced.id);
    assert.ok(await run(`!pick('.plan-editor') && !!pick('[data-path="conditions.conditions.1.condition.state"]')`));
    const operator = "conditions.conditions.0.operator";
    await run(`pick('[data-path="${operator}"]').focus()`);
    const tab = { key: "Tab", code: "Tab", windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 };
    await send("Input.dispatchKeyEvent", { type: "keyDown", ...tab });
    await send("Input.dispatchKeyEvent", { type: "keyUp", ...tab });
    assert.equal(await run("panel().shadowRoot.activeElement.dataset.path"), "conditions.conditions.0.state");
    await captureControl(device, "advanced-conditions", "conditions.conditions.1.condition.state");
    await field("name", "Borrador que se descarta", "input");
    await run("click('[data-home=top]'); click('[data-exit-continue]')");
    assert.ok(await run("pick('[data-path=name]').value === 'Borrador que se descarta' && panel().shadowRoot.activeElement === pick('[data-home=top]')"));
    await run("click('[data-home=top]'); click('[data-exit-discard]')");
    assert.equal((await ws("smart_rules/get")).rules.find(({ rule }) => rule.id === advanced.id).rule.name, advanced.name);

    await openCatalog();
    await run("click('[data-create]')");
    await field("type", "event");
    await run("click('[data-temporal-policy=resume]')");
    await captureControl(device, "event-timing", "max_wait");
    await field("trigger_kind", "trigger_state");
    await field("trigger.entity_id", sources.security[0]);
    const previousState = 'pick(\'[data-path="trigger.from"]\')';
    const nextState = 'pick(\'[data-path="trigger.to"]\')';
    assert.equal(await run(previousState + ".value"), "");
    assert.equal(await run(nextState + ".value"), "");
    assert.equal(await run(previousState + ".options[1].text"), "Abierta");
    assert.equal(await run(previousState + ".options[2].text"), "Cerrada");
    await field("trigger.from", "off");
    await field("trigger.to", "on");
    await captureControl(device, "state-selectors", "trigger.to");

    await field("trigger.entity_id", "input_select.office_scene");
    assert.equal(await run(previousState + ".value"), "");
    assert.equal(await run(nextState + ".value"), "");
    assert.deepEqual(await run(`Array.from(${nextState}.options, (option) => option.value).slice(1, 3)`), ["Lectura", "Reposo"]);
    await field("trigger.to", "Lectura");
    await field("trigger.to", "");
    assert.equal(await run(nextState + ".value"), "");
    await field("trigger.entity_id", "sensor.office_phase");
    await run(`change('[data-custom-state="trigger.to"]', 'valor local', 'input')`);
    assert.equal(await run(nextState + ".value"), "valor local");
  }
  await field("trigger_kind", "event_bus");
  await run(`pick('[data-path="trigger.event_type"]').focus()`);
  await waitFor(() => run("!!pick('#slm-event-names option[value=state_changed]')"), "event suggestions from Core");
  await field("trigger.event_type", "slm_c26_custom_event", "input");
  await run("click('[data-add-event-pair]')");
  await field("event_pairs.0.0", "source", "input");
  await field("event_pairs.0.1", "virtualbox", "input");
  await field("name", "Evento personalizado de prueba", "input");
  await run("click('[data-boolean=enabled]'); click('[data-save]')");
  await waitFor(() => run("!!pick('.notice') && !!pick('[data-create]')"), "confirmed custom bus event");
  const event = (await ws("smart_rules/get")).rules.find(({ rule }) => rule.name === "Evento personalizado de prueba").rule;
  assert.deepEqual(event.trigger, { platform: "event", event_type: "slm_c26_custom_event", event_data: { source: "virtualbox" } });
  for (const rule of [advanced, schedule, event]) await mutate("delete", { rule_id: rule.id });
  console.log("Direct and reopened advanced forms, nested preview, keyboard, state selectors, and custom bus event verified");

  for (const entityId of [kitchenWindow, backyard, basement]) {
    const entry = await run(`document.querySelector('home-assistant').hass.callWS({
      type: "config/entity_registry/get", entity_id: ${JSON.stringify(entityId)}
    })`);
    assert.equal(entry.platform, "demo", entityId);
  }
  assert.equal((await api("/api/states/" + kitchenWindow)).state, "closed");
  const draftStates = (path) => run(`Array.from(pick(${JSON.stringify(`[data-path="${path}"]`)}).options, o => [o.value, o.text])`);
  const coverStates = [["open", "Abierta"], ["closed", "Cerrada"]];
  for (const [device, theme, width, height] of sets) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
    await openCatalog();
    await run("click('[data-create]')");
    await field("type", "event");
    await field("trigger_kind", "trigger_state");
    await field("trigger.entity_id", kitchenWindow);
    assert.deepEqual((await draftStates("trigger.from")).slice(0, 3), [["", "Cualquier estado"], ...coverStates]);
    assert.deepEqual((await draftStates("trigger.to")).map(([value]) => value), ["", "open", "closed", "unknown", "unavailable"]);
    await field("trigger.from", "closed");
    await field("trigger.to", "open");
    await captureControl(device, "demo-kitchen-window", "trigger.to");
    await field("trigger.entity_id", backyard);
    assert.ok(await run(`pick('[data-path="trigger.from"]').value === "" && pick('[data-path="trigger.to"]').value === ""`));
    assert.deepEqual((await draftStates("trigger.to")).slice(1, 3), [["on", "Movimiento detectado"], ["off", "Sin movimiento"]]);
    await field("trigger.entity_id", basement);
    assert.deepEqual((await draftStates("trigger.to")).slice(1, 3).map(([value]) => value), ["on", "off"]);
  }

  await openCatalog();
  await run("click('[data-create]')");
  await field("source", kitchenWindow);
  assert.deepEqual((await draftStates("state")).slice(1), coverStates);
  await field("state", "open");
  await field("name", "Ventana Demo de prueba", "input");
  await run("click('[data-boolean=enabled]'); click('[data-save]')");
  await waitFor(() => run("!!pick('.notice') && !!pick('[data-create]')"), "confirmed Kitchen Window rule");
  const fetchCoverRule = async () => (await ws("smart_rules/get")).rules
    .find(({ rule }) => rule.name === "Ventana Demo de prueba").rule;
  const coverRule = await fetchCoverRule();
  assert.equal(coverRule.source, kitchenWindow);
  assert.equal(coverRule.state, "open");
  await openCatalog();
  await editRule(coverRule.id);
  assert.equal(await run("pick('[data-path=state]').value"), "open");

  // Operate only the Demo cover through Home Assistant to verify the reverse state.
  await api("/api/services/cover/open_cover", { entity_id: kitchenWindow });
  await waitFor(async () => (await api("/api/states/" + kitchenWindow)).state === "open", "Demo Kitchen Window open");
  await openCatalog();
  await editRule(coverRule.id);
  assert.deepEqual((await draftStates("state")).slice(1), coverStates);
  await field("state", "closed");
  await run("click('[data-save]')");
  await waitFor(() => run("!!pick('.notice') && !!pick('[data-create]')"), "confirmed closed state on the same rule");
  assert.deepEqual(await fetchCoverRule(), { ...coverRule, state: "closed" });
  await openCatalog();
  await editRule(coverRule.id);
  assert.equal(await run("pick('[data-path=state]').value"), "closed");

  await openPanel();
  await run("click('[data-rules]'); click('[data-smart-category=advancedTemplate]')");
  await waitFor(() => run(`!!pick('[data-path="conditions.type"]')`), "the Demo window preview form");
  await field("conditions.conditions.0.entity_id", kitchenWindow);
  await field("conditions.conditions.0.state", "closed");
  const previewPath = "preview_state." + kitchenWindow;
  assert.deepEqual((await draftStates(previewPath)).slice(1, 3), coverStates);
  const beforeDemoPreview = await api("/api/states/" + light);
  await field(previewPath, "closed");
  await run("click('[data-simulate-plan]')");
  await waitFor(() => run("pick('[data-preview-result][role=status]')?.textContent.includes('Solicitaría')"), "the hypothetical closed Demo window");
  await field(previewPath, "unavailable");
  await run("click('[data-simulate-plan]')");
  await waitFor(() => run("pick('[data-preview-result][role=status]')?.textContent.includes('Faltan datos')"), "the unavailable Demo window preview");
  assert.equal((await api("/api/states/" + kitchenWindow)).state, "open");
  assert.deepEqual(await api("/api/states/" + light), beforeDemoPreview);
  await mutate("delete", { rule_id: coverRule.id });
  console.log("Real Demo Kitchen Window open/closed, saved rule, optional trigger filters, binary sensors and simulation verified");

  const [office, living] = ["light.office_rgbw_lights", "light.living_room_rgbww_lights"];
  for (const entityId of [office, living]) {
    const entry = await run(`document.querySelector('home-assistant').hass.callWS({
      type: "config/entity_registry/get", entity_id: ${JSON.stringify(entityId)}
    })`);
    assert.equal(entry.platform, "demo", entityId);
  }
  const authorized = await ws("admin/mutate", {
    revision:(await applied()).applied_revision, kind:"lights", operation:"save",
    item:{targets:[light, office, living]},
  });
  await applied(authorized.revision);
  const demoState = (target) => api("/api/states/" + target);
  const demoScene = (target, brightness) => api("/api/services/smart_led_manager/set_scene", {
    request_id:"d1-demo-" + target, targets:[target], brightness,
  });
  const expectDemo = (target, brightness, description) => waitFor(async () => {
    const {state, attributes} = await demoState(target);
    return state === "on" && attributes.brightness === brightness;
  }, description);
  await demoScene(office, 110);
  await expectDemo(office, 110, "the initial RGBW request");
  const originalOffice = await demoState(office);
  // Inject availability through Core's state API. The Demo light services
  // still apply all brightness commands and publish their own state.
  await api("/api/states/" + office, {state:"unavailable", attributes:originalOffice.attributes});
  await demoScene(office, 160);
  await demoScene(living, 200);
  await expectDemo(living, 200, "the independent RGBWW request while RGBW is offline");
  assert.equal((await demoState(office)).state, "unavailable");
  await api("/api/states/" + office, {
    state:originalOffice.state, attributes:originalOffice.attributes,
  });
  await expectDemo(office, 160, "the latest RGBW request after availability returns");
  await expectDemo(living, 200, "the unchanged independent RGBWW request");
  console.log("D1-09: two Core Demo lights recovered independently with injected availability");

  const nightZone = await saveAdmin("zone", {name:"Sala Demo", targets:[office]});
  await openPanel();
  await run("click('[data-admin-view=modes]')");
  await waitFor(() => run("!!pick('[data-admin-create]:enabled')"), "D.3.1 mode list");
  await run(`click('[data-admin-create]'); change('[data-path=name]', 'Apagado de prueba', 'input');
    change('[data-path=zone_id]', ${JSON.stringify(nightZone.zone_id)}, 'change')`);
  assert.equal(await run("pick('[data-path=turn_on]').value"), "on");
  await run(`change('[data-path=animation]', 'pulse', 'change');
    change('[data-admin-brightness-input]', '42', 'input');
    click('[data-preview-effect]'); change('[data-path=turn_on]', 'off', 'change');
    pick('[data-admin-expanded=advanced]').open = true;
    change('[data-path=priority]', '60', 'input')`);
  assert.ok(await run(`!!pick('.slm-strip-off') && pick('.slm-off-label').textContent === 'Iluminación apagada'
    && !pick('[data-path=animation], [data-admin-brightness-input], [data-path=period], [data-admin-boolean=allow_turn_on]')
    && !!pick('[data-path=transition]') && !!pick('[data-path=priority]') && !!pick('[data-admin-target]')`));
  await run("change('[data-path=turn_on]', 'on', 'change')");
  assert.equal(await run("pick('[data-path=animation]').value"), "pulse");
  assert.equal(await run("pick('[data-admin-brightness-input]').value"), "42");
  await run("change('[data-path=turn_on]', 'off', 'change'); click('[data-save]')");
  await waitFor(() => run("!!pick('.notice') && !pick('[data-path=turn_on]')"), "confirmed off definition");
  const offMode = (await ws("admin/get")).admin.modes.find((row) => row.name === "Apagado de prueba");
  assert.equal(offMode.turn_on, false);
  assert.equal(offMode.expose_switch, false);
  assert.equal(offMode.animation, "pulse");
  const cinema = await saveAdmin("mode", {name:"Cine", zone_id:nightZone.zone_id, targets:[office], brightness:100, priority:60});
  const conventional = "light.ceiling_lights";
  await api("/api/services/light/turn_on", {entity_id:conventional});
  const unchangedLight = await demoState(conventional);
  assert.equal(unchangedLight.state, "on");
  const d31Services = new Map();
  for (const [id, item] of [["slm_d31_apagar", offMode], ["slm_d31_cine", cinema]]) {
    const service = "script." + id;
    await api("/api/config/script/config/" + id, {
      alias:id, sequence:[{action:d3Action.action, data:{mode_id:item.mode_id}}],
    });
    await waitFor(async () => {
      try { return (await api("/api/states/" + service)).state === "off"; }
      catch { return false; }
    }, service + " registered");
    d31Services.set(item.mode_id, service);
  }
  const runD31 = (item) => api("/api/services/script/" + d31Services.get(item.mode_id).slice(7), {});
  const expectOff = () => waitFor(async () => (await demoState(office)).state === "off", "Demo receives a real turn_off");
  await runD31(cinema);
  await expectDemo(office, 100, "script selects Cine");
  await runD31(offMode);
  await expectOff();
  assert.equal((await demoState(d31Services.get(offMode.mode_id))).state, "off");
  assert.equal((await ws("admin/get")).admin.status[nightZone.zone_id].selected_mode_id, offMode.mode_id);
  await runD31(offMode);
  await expectOff();
  const lastTriggered = (await demoState(d31Services.get(offMode.mode_id))).attributes.last_triggered;
  await api("/api/services/smart_led_manager/notify", {
    request_id:"d31-blocked", targets:[office], rgb_color:[255, 40, 10], priority:90, duration:30, allow_turn_on:false,
  });
  assert.equal((await demoState(office)).state, "off");
  await api("/api/services/smart_led_manager/cancel", {request_id:"d31-blocked"});
  for (const [device, theme, width, height] of sets) {
    await send("Emulation.setDeviceMetricsOverride", {width,height,deviceScaleFactor:1,mobile:false});
    await send("Emulation.setEmulatedMedia", {features:[{name:"prefers-color-scheme",value:theme}]});
    await openPanel();
    await run("click('[data-admin-view=modes]')");
    const editOff = `[data-admin-edit="${offMode.mode_id}"]`;
    await waitFor(() => run(`!!pick(${JSON.stringify(editOff + ":enabled")})`), "the saved off mode");
    await run(`click(${JSON.stringify(editOff)}); pick('[data-path=turn_on]').scrollIntoView({block:'center'})`);
    await delay(700);
    await captureSetting(device, "d31-mode-off");
    await run(`change('[data-path=turn_on]', 'on', 'change'); click('[data-discard]'); click('[data-exit-continue]')`);
    assert.equal(await run("pick('[data-path=animation]').value"), "pulse");
    await run("click('[data-discard]'); click('[data-exit-discard]')");
    assert.equal((await ws("admin/get")).admin.modes.find((item) => item.mode_id === offMode.mode_id).turn_on, false);
    await api("/api/services/smart_led_manager/notify", {
      request_id:"d31-notice", targets:[office], rgb_color:[255, 40, 10], brightness:180, priority:90, duration:4,
    });
    await expectDemo(office, 180, "higher-priority notice turns on a strip selected off");
    const row = `[data-mode-active="${offMode.mode_id}"]`;
    await run(`pick(${JSON.stringify(row)}).scrollIntoView({block:'center'})`);
    const selected = (await ws("admin/get")).admin.status[nightZone.zone_id];
    assert.equal(selected.selected_mode_id, offMode.mode_id);
    assert.equal(selected.state, "masked");
    await captureSetting(device, "d31-notice-wins");
    await expectOff();
    await openNativeModeAction(origin + "/config/script/edit/slm_d31_apagar", d3Action.action);
    await waitFor(() => run(`deepFind('ha-selector-select')?.value === ${JSON.stringify(offMode.mode_id)}`), "the saved off mode in the native script");
    assert.ok(await run("deepFind('ha-selector-select').selector.select.options.some((option) => option.label === 'Apagado de prueba — Sala Demo')"));
    await delay(700);
    await run("deepFind('ha-selector-select').scrollIntoView({block:'center'})");
    await captureSetting(device, "d31-native-off");
  }
  assert.equal((await demoState(d31Services.get(offMode.mode_id))).attributes.last_triggered, lastTriggered);
  assert.equal((await demoState(living)).attributes.brightness, 200);
  assert.deepEqual(await demoState(conventional), unchangedLight);
  await runD31(cinema);
  await expectDemo(office, 100, "Cine replaces the off mode");
  console.log("D31-02 to D31-04/07: native script off/on, per-zone separation, notice and return, retained draft preferences");

  const selectMode = "smart_led_manager.set_zone_mode";
  await api("/api/services/smart_led_manager/set_zone_mode", {zone_id:zone.zone_id, mode_id:mode.mode_id});
  await api(automationPath, {alias:"Liberar la iluminación de una zona", triggers:[], conditions:[],
    actions:[{action:selectMode,data:{zone_id:zone.zone_id,mode_id:mode.mode_id}}]});
  await openNativeModeAction(actionRoute, selectMode);
  const clear = `Array.from(deepFind('ha-service-control')?.shadowRoot?.querySelectorAll('ha-checkbox') ?? [])
    .find((field) => field.key === 'mode_id')`;
  await waitFor(() => run(clear + "?.checked"), "the native checkbox for the optional mode");
  await run(clear + ".click()");
  await waitFor(() => run(`Boolean(${nativeActionRow}.action.data.zone_id && ${nativeActionRow}.action.data.mode_id === undefined)`), "the omitted mode in the native action");
  const released = await run(`${nativeActionRow}.action.data`);
  assert.deepEqual(released, {zone_id:zone.zone_id});
  await api("/api/services/smart_led_manager/set_zone_mode", released);
  assert.equal((await ws("admin/get")).admin.status[zone.zone_id].selected_mode_id, null);
  await captureSetting("mobile", "d3-native-release");
  console.log("D3-02: native mode clear omitted the mode ID and released only its zone");

  trace.phase("B.1 and B.2 brightness and native actions");
  await checkPanelBrightness({ api, run, send, ws, mutate, saveAdmin, openPanel, zone: nightZone, light: office, sources, output });
  await checkNativeBrightness({ api, run, send, ws, applied, saveAdmin, openNativeModeAction, origin, entryId, zone: nightZone, light: office, output });
  trace.phase("B.3 manual release");
  await checkManualRelease({ api, run, send, ws, applied, mutate, openSettings, a: office, b: living, c: conventional, mode: offMode, output });
  trace.phase("B.4 mode deletion");
  await checkModeDeletion({ api, run, send, ws, mutate, saveAdmin, openPanel, a: office, zone: nightZone, output });
  trace.phase("B.5 panel navigation");
  await checkPanelNavigation({ run, send, openPanel, saveAdmin, applied, ws, zone: nightZone, light: office, output });
  trace.phase("B.5 selector refresh");
  await checkSelectorRefresh({ api, run, send, entryId, devtoolsOrigin, trace, ws, applied, saveAdmin, openPanel, openNativeModeAction, zone: nightZone, light: office, output });
});
}
