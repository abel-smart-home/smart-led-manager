import assert from "node:assert/strict";
import test from "node:test";
import {
  CONTROL_TEXT,
  conditionControls,
  conditionSources,
  entityItems,
  newCondition,
  picker,
  scheduleControls,
  stateControl,
  stateOptions,
  treeSize,
  triggerKind,
} from "../../custom_components/smart_led_manager/frontend/rule-controls.mjs";

const t = {
  ...CONTROL_TEXT.es, entity: "Entidad", remove: "Eliminar",
  type: "Tipo", state: "Estado", numeric: "Numérica", operator: "Operador",
  equals: "Igual", notEquals: "Distinto", expected: "Valor",
  stateUnknown: "Desconocido", stateUnavailable: "No disponible",
};

test("catalog retains temporarily unavailable numeric entities and filters button kinds", () => {
  const states = {
    "sensor.temp": { state: "unavailable", attributes: { friendly_name: "Temperatura", unit_of_measurement: "°C" } },
    "switch.test": { state: "on", attributes: {} },
    "input_button.test": { state: "2026-11-24", attributes: {} },
  };
  const registered = [{ entity_id: "number.late", name: "Temperatura ausente" }];
  const numeric = entityItems(states, registered, "numeric");
  assert.deepEqual(numeric.map((item) => item.entity_id), ["sensor.temp", "number.late"]);
  assert.deepEqual(stateOptions(numeric[0]), { values: [], complete: false, suggestions: [] });
  assert.deepEqual(entityItems(states, registered, "input_button").map((item) => item.entity_id), ["input_button.test"]);
  assert.ok(!entityItems(states, registered, "trigger_state").some((item) => item.entity_id === "input_button.test"));
  assert.match(picker("Origen", "source", numeric, "sensor.temp", t), /Temperatura \(No disponible · °C · sensor.temp\)/);
});

test("state controls use translated native states and retain saved values", () => {
  const door = { entity_id: "binary_sensor.door", deviceClass: "door", state: "on" };
  const fields = stateControl("state", door, "off", t);
  assert.match(fields, /<select data-path="state">/);
  assert.match(fields, /value="on"[^>]*>Abierta/);
  assert.match(fields, /value="off" selected>Cerrada/);
  assert.doesNotMatch(fields, /datalist|data-custom-state/);
  assert.match(stateControl("state", { entity_id: "switch.x" }, "on", t), />Encendido</);
  assert.match(stateControl("state", { ...door, deviceClass: "presence" }, "off", t), />Sin presencia</);
  assert.match(stateControl("state", { ...door, deviceClass: "motion" }, "on", t), />Movimiento detectado</);
  assert.match(stateControl("state", { ...door, deviceClass: "motion" }, "on", { ...t, formatState: () => "Detectado" }),
    />Movimiento detectado</);
  assert.match(stateControl("state", { entity_id: "lock.front" }, "locked", t), />Bloqueada</);
  assert.match(stateControl("state", door, "on", { ...CONTROL_TEXT.en, expected: "Expected state" }), />Open</);

  const power = { entity_id: "input_select.scene", options: ["home", "Cine"], state: "Retirado" };
  const retained = stateControl("trigger.from", power, power.state, t, { empty: t.anyState });
  assert.match(retained, /value="home"[^>]*>home</);
  assert.match(retained, /value="Retirado" selected>Retirado \(valor conservado\)</);
  assert.doesNotMatch(retained, /data-custom-state/);
  assert.match(stateControl("trigger.from", power, null, t, { empty: t.anyState }), /value="" selected>Cualquier estado/);

  const custom = { entity_id: "sensor.phase", state: "Inactivo" };
  assert.match(stateControl("state", custom, "<&", t), /data-custom-state="state" value="&lt;&amp;"/);
  assert.deepEqual(stateOptions({ entity_id: "alarm_control_panel.home", supportedFeatures: 2, state: "pending" }),
    { values: ["disarmed", "armed_away", "pending"], complete: false, suggestions: [] });
  assert.deepEqual(stateOptions(entityItems({
    "climate.room": { state: "off", attributes: { hvac_modes: ["off", "heat"], preset_modes: ["eco"] } },
  }, [], "state")[0]), { values: ["off", "heat"], complete: true, suggestions: [] });
});

test("covers always offer both endpoints and do not infer transitions from command flags", () => {
  const window = { entity_id: "cover.kitchen_window", name: "Kitchen Window", supportedFeatures: 255 };
  for (const state of ["closed", "open", "unknown", "unavailable"]) {
    assert.deepEqual(stateOptions({ ...window, state }), { values: ["open", "closed"], complete: false, suggestions: [] });
  }
  assert.deepEqual(stateOptions({ ...window, state: "opening" }).values, ["open", "closed", "opening"]);
  assert.match(stateControl("state", { ...window, state: "closed" }, "open", t), /value="open" selected>Abierta/);
  assert.match(stateControl("state", { ...window, state: "open" }, "closed", t), /value="closed" selected>Cerrada/);
  const legacy = stateControl("state", { ...window, state: "closed" }, "closing", t);
  assert.match(legacy, /value="closing" selected>Cerrando \(valor conservado\)/);
  assert.match(legacy, /data-custom-state="state" value="closing"/);
  assert.doesNotMatch(legacy, /value="unknown"|value="unavailable"|value="opening"/);
  assert.match(stateControl("trigger.to", window, "", t, { empty: t.anyState, allowUnavailable: true }), /value="" selected>Cualquier estado[\s\S]*value="unavailable"/);
});

test("entity metadata separates published states from operational attributes", () => {
  const states = {
    "climate.room": { state: "heat", attributes: { hvac_modes: ["heat", "cool"], hvac_action: "heating", preset_modes: ["eco"] } },
    "select.scene": { state: "read", attributes: { options: ["read", "movie", "unknown"] } },
    "input_select.scene": { state: "movie", attributes: { options: ["movie", "read"] } },
    "sensor.mode": { state: "normal", attributes: { device_class: "enum", options: ["normal", "quiet"] } },
    "sensor.raw": { state: "sample", attributes: { options: ["unrelated"] } },
    "media_player.tv": { state: "on", attributes: { options: ["HDMI"], source_list: ["HDMI"], supported_features: 16384 } },
    "vacuum.floor": { state: "docked", attributes: { fan_speed_list: ["high"], supported_features: 4096 } },
  };
  const entities = Object.fromEntries(entityItems(states, [], "state").map((item) => [item.entity_id, item]));
  const metadata = (id) => stateOptions(entities[id]);
  assert.deepEqual(metadata("climate.room"), { values: ["heat", "cool"], complete: true, suggestions: [] });
  assert.deepEqual(metadata("select.scene").values, ["read", "movie"]);
  assert.deepEqual(metadata("input_select.scene").values, ["movie", "read"]);
  assert.deepEqual(metadata("sensor.mode").values, ["normal", "quiet"]);
  assert.deepEqual(metadata("sensor.raw"), { values: ["sample"], complete: false, suggestions: [] });
  assert.deepEqual(metadata("media_player.tv"), { values: ["on"], complete: false, suggestions: ["off", "idle", "playing", "paused", "buffering"] });
  assert.deepEqual(metadata("vacuum.floor"), { values: ["docked"], complete: false, suggestions: ["cleaning", "idle", "paused", "returning", "error"] });
  const media = stateControl("state", entities["media_player.tv"], "playing", t);
  assert.match(media, /<optgroup label="Sugerencias del dominio">[\s\S]*value="playing" selected>Reproduciendo/);
  assert.match(media, /data-custom-state="state"/);
  assert.doesNotMatch(media, /HDMI|value="standby"/);
  assert.match(stateControl("state", entities["vacuum.floor"], "docked", { ...t, formatState: () => "En estación" }), /value="docked" selected>En estación/);
});

test("common contracts offer fixed states and retain device-dependent states separately", () => {
  for (const domain of ["switch", "input_boolean", "binary_sensor", "light", "calendar", "update"]) {
    assert.deepEqual(stateOptions({ entity_id: domain + ".test", state: "unavailable" }),
      { values: ["on", "off"], complete: true, suggestions: [] });
  }
  assert.deepEqual(stateOptions({ entity_id: "timer.test", state: "idle" }),
    { values: ["idle", "active", "paused"], complete: true, suggestions: [] });
  assert.deepEqual(stateOptions({ entity_id: "valve.test", state: "closing" }).values, ["open", "closed", "closing"]);
  assert.deepEqual(stateOptions({ entity_id: "lock.test", state: "jammed", supportedFeatures: 1 }).values,
    ["locked", "unlocked", "jammed"]);
  assert.deepEqual(stateOptions({ entity_id: "alarm_control_panel.test", state: "triggered", supportedFeatures: 5 }).values,
    ["disarmed", "armed_home", "armed_night", "triggered"]);
  assert.match(stateControl("state", { entity_id: "binary_sensor.wet", deviceClass: "moisture" }, "off", {
    ...t, formatState: (_, state) => state === "on" ? "Húmedo" : "Seco",
  }),
    /value="on"[^>]*>Húmedo[\s\S]*value="off" selected>Seco/);
});

test("simulation sources include nested entities, prefer state input for mixed comparisons and ignore time", () => {
  const tree = { type: "and", conditions: [
    { type: "numeric", entity_id: "sensor.level" },
    { type: "not", condition: { type: "or", conditions: [
      { type: "state", entity_id: "sensor.level" },
      { type: "numeric", entity_id: "sensor.temperature" },
      { type: "time" },
    ] } },
  ] };
  assert.deepEqual([...conditionSources(tree)], [["sensor.level", "state"], ["sensor.temperature", "numeric"]]);
});

test("nested condition controls use the shared tree paths and time fields", () => {
  const tree = newCondition("and");
  tree.conditions.push(newCondition("not"), newCondition("time"));
  tree.conditions[2].after = "22:00";
  tree.conditions[2].before = "06:00";
  assert.equal(treeSize(tree), 5);
  const controls = conditionControls(tree, { t, entities: [], numeric: [] });
  assert.match(controls, /conditions\.conditions\.1\.condition\.entity_id/);
  assert.match(controls, /data-move-condition="conditions\.conditions\.2"/);
  assert.match(controls, /Cruza medianoche/);
  assert.doesNotMatch(controls, /textarea/);
  assert.equal((scheduleControls("schedule", tree.conditions[2], t).match(/checked/g) ?? []).length, 7);
});

test("trigger chooser preserves native variants it cannot faithfully edit", () => {
  assert.equal(triggerKind({ platform: "state", entity_id: "input_button.door" }), "input_button");
  assert.equal(triggerKind({ platform: "state", entity_id: "event.door" }), "event_entity");
  assert.equal(triggerKind({ platform: "event", event_type: "door", event_data: { status: "open" } }), "event_bus");
  assert.equal(triggerKind({ platform: "event", event_type: "door", event_data: { count: 1 } }), "advanced");
  assert.equal(triggerKind({ platform: "state", entity_id: "sensor.value", for: 30 }), "advanced");
  assert.equal(triggerKind({ platform: "device", domain: "demo", device_id: "test" }), "device");
});
