// Capture the installed panel, including the native Home Assistant shell.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { waitFor, withPanelBrowser } from "./ha-browser-session.mjs";

const origin = "http://127.0.0.1:8123";
const [chrome, output] = process.argv.slice(2);
assert.ok(chrome && output, "Pass the browser executable and an output directory");
const light = "light.office";
const sources = {
  temperature: ["sensor.office_temperature", "Temperatura Oficina", "temperature", "°C", "23"],
  humidity: ["sensor.office_humidity", "Humedad Oficina", "humidity", "%", "55"],
  power: ["sensor.living_power", "Potencia Sala", "power", "W", "220"],
  energy: ["sensor.living_energy", "Energía acumulada Sala", "energy", "kWh", "8"],
  security: ["binary_sensor.front_door", "Puerta de entrada", "door", null, "on"],
  presence: ["binary_sensor.living_motion", "Movimiento Sala", "motion", null, "on"],
};

const sentCommands = new Map();
await withPanelBrowser({
  chrome,
  origin,
  async prepare(api) {
    await api("/api/states/" + light, {
      state: "off", attributes: { friendly_name: "Luz Oficina", supported_color_modes: ["rgb"] },
    });
    for (const [id, name, deviceClass, unit, state] of Object.values(sources)) {
      await api("/api/states/" + id, {
        state, attributes: { friendly_name: name, device_class: deviceClass, ...(unit && { unit_of_measurement: unit }) },
      });
    }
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
      console.log("HTTP", event.params.response.status, new URL(event.params.response.url).pathname);
    }
  },
}, async ({ api, run, send, entryId, panelUrl, profile }) => {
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
        console.log(await run(`({path: location.pathname, ready: document.readyState,
          tags: Array.from(document.body.children, (element) => element.tagName),
          panelRegistered: !!customElements.get('smart-led-manager-visual-editor')})`));
        throw error;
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
        await waitFor(() => run("!!pick('.plan-editor')"), view);
        const title = {notice:"Límite de energía", schedule:"Iluminación nocturna", advanced:"Iluminar si hay presencia"}[view];
        await run(`change('[data-path="name"]', ${JSON.stringify(title)}, 'input');
          change('[data-add-choice="target_selection.entities"]', "${light}", 'change');`);
        if (view === "notice") {
          await run(`change('[data-path="animation"]', 'pulse', 'change'); click('[data-simulate-notice]')`);
        } else {
          if (view === "advanced") {
            await run(`change('[data-path="conditions.conditions.0.entity_id"]', '${sources.presence[0]}', 'change');
              change('[data-path="conditions.conditions.0.state"]', 'on', 'input')`);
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
  await api("/api/services/smart_led_manager/notify", {request_id:"sample-alert",name:"Aviso de prueba",targets:[light],rgb_color:[255,204,128],priority:80,duration:150});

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
      await captureSetting(device, view);
      console.log(device, view, await run("pick('h1').textContent"));
      if (view === "recovery") {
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
          assert.equal(diagnostic.data.runtime.version, "0.1.0-alpha.3");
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
        await waitFor(() => run("!!pick('[data-plan-advanced]')"), "the compatible editor link");
        await run("pick('[data-admin-expanded=plan-advanced]').open = true; click('[data-plan-advanced]')");
        assert.ok(await run("!!pick('[data-path=type]')"));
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
  await openSettings("priorities");
  await run("change('[data-path=tie_breaker]', 'newest', 'change'); click('[data-home=top]'); click('[data-exit-save]')");
  await waitFor(() => run("!!pick('.slm-tile') && !!pick('.notice') && location.pathname === '/smart-led-manager-editor'"), "confirmed save and return to Smart LED Manager home");
  assert.equal((await ws("admin/get")).admin.preferences.tie_breaker, "newest");
  console.log("Home and Back, focus restoration, confirmed save and discard verified");
});
