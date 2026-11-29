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
  assert.deepEqual(stateOptions(numeric[0]), { values: [], complete: false });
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
    { values: ["disarmed", "armed_away", "pending"], complete: false });
  assert.deepEqual(stateOptions(entityItems({
    "climate.room": { state: "off", attributes: { hvac_modes: ["off", "heat"], preset_modes: ["eco"] } },
  }, [], "state")[0]), { values: ["off", "heat"], complete: true });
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
