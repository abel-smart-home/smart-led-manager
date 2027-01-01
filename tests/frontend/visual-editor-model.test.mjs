import assert from "node:assert/strict";
import test from "node:test";
import { renderSettings, SETTINGS_TEXT } from "../../custom_components/smart_led_manager/frontend/settings-views.mjs";

import {
  cssGradient,
  deepClone,
  draftChanged,
  gradientStopEntries,
  hexToRgb,
  nextPoint,
  pointPercent,
  removePoint,
  replacePoint,
  rgbToHex,
  sortPoints,
  validateDraft,
} from "../../custom_components/smart_led_manager/frontend/visual-editor-model.mjs";

const points = [
  { value: 20, rgb: [0, 255, 255] },
  { value: 24, rgb: [0, 255, 0] },
  { value: 36, rgb: [255, 0, 0] },
];

test("manual release preference is shown only with the respect policy", () => {
  const field = 'data-admin-boolean="release_detected_manual_on_mode"';
  const draft = {
    tie_breaker: "newest", min_command_interval: 0.75,
    manual_policy: "respect", release_detected_manual_on_mode: false,
  };
  for (const t of Object.values(SETTINGS_TEXT)) {
    const render = (changes) => renderSettings({
      view: "priorities", t, draft: { ...draft, ...changes }, ready: true, canSave: true,
    });
    assert.ok(render({}).includes(t.releaseDetectedManualOnMode));
    assert.ok(render({}).includes(t.releaseDetectedManualOnModeHelp));
    assert.doesNotMatch(render({}), new RegExp(field + '[^>]*checked'));
    assert.match(render({ release_detected_manual_on_mode: true }), new RegExp(field + '[^>]*checked'));
    for (const manual_policy of ["temporary", "service_only"]) {
      assert.ok(!render({manual_policy, release_detected_manual_on_mode: true}).includes(field));
    }
  }
});

test("point creation, edit, deletion and sorting are deterministic", () => {
  assert.deepEqual(nextPoint(points), { value: 48, rgb: [255, 0, 0] });
  const edited = replacePoint(points, 2, { value: 10, rgb: [1, 2, 3] });
  assert.deepEqual(edited.map((point) => point.value), [10, 20, 24]);
  assert.deepEqual(edited[0].rgb, [1, 2, 3]);
  assert.deepEqual(removePoint(edited, 1).map((point) => point.value), [10, 24]);
  assert.deepEqual(sortPoints(points).map((point) => point.value), [20, 24, 36]);
  assert.throws(
    () => replacePoint(points, 0, { value: "", rgb: [1, 2, 3] }),
    /invalid numeric value/,
  );
});

test("validation rejects duplicate, non-finite and invalid RGB values", () => {
  assert.equal(validateDraft("interpolate", points), null);
  assert.equal(validateDraft("ranges", points.slice(0, 1)), "too_few_points");
  assert.equal(
    validateDraft("interpolate", [points[0], { ...points[1], value: 20 }]),
    "duplicate_value",
  );
  assert.equal(
    validateDraft("interpolate", [points[0], { ...points[1], value: Number.NaN }]),
    "invalid_value",
  );
  assert.equal(
    validateDraft("interpolate", [points[0], { ...points[1], rgb: [0, 0, 999] }]),
    "invalid_color",
  );
});

test("nonuniform positions and range stops use the real numeric domain", () => {
  assert.equal(pointPercent(20, points), 0);
  assert.equal(pointPercent(24, points), 25);
  assert.equal(pointPercent(36, points), 100);
  assert.deepEqual(
    gradientStopEntries(points, "interpolate").map((stop) => stop.offset),
    [0, 25, 100],
  );
  assert.deepEqual(
    gradientStopEntries(points, "ranges").map((stop) => stop.offset),
    [0, 25, 25, 100, 100],
  );
  assert.match(cssGradient(points, "interpolate"), /#00FF00 25%/);
});

test("draft comparison and cloning allow a true discard operation", () => {
  const original = { mode: "interpolate", points: deepClone(points) };
  const draft = deepClone(original);
  assert.equal(draftChanged(original, draft), false);
  draft.points[0].rgb = [9, 9, 9];
  assert.equal(draftChanged(original, draft), true);
  assert.deepEqual(original.points[0].rgb, [0, 255, 255]);
  assert.equal(draftChanged(original, deepClone(original)), false);
});

test("color picker conversion is reversible", () => {
  assert.equal(rgbToHex([10, 20, 255]), "#0A14FF");
  assert.deepEqual(hexToRgb("#0A14FF"), [10, 20, 255]);
  assert.throws(() => hexToRgb("invalid"), /invalid hex color/);
});

async function panelComponent() {
  if (globalThis.customElements?.get("smart-led-manager-visual-editor")) {
    return globalThis.customElements.get("smart-led-manager-visual-editor");
  }
  const registry = new Map();
  globalThis.HTMLElement = class {
    constructor() {
      this.isConnected = true;
    }

    attachShadow() {
      this.shadowRoot = {
        innerHTML: "",
        querySelectorAll: () => [],
        querySelector: () => null,
        getElementById: () => null,
      };
      return this.shadowRoot;
    }
  };
  globalThis.customElements = {
    define: (name, element) => registry.set(name, element),
    get: (name) => registry.get(name),
  };
  globalThis.window = {
    location: { origin: "http://localhost:8123", pathname: "/smart-led-manager-editor" },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    confirm: () => true,
  };

  await import("../../custom_components/smart_led_manager/frontend/visual-editor-panel.mjs");
  return registry.get("smart-led-manager-visual-editor");
}

test("the common native menu follows Home Assistant narrow and sidebar preferences", async () => {
  const Panel = await panelComponent();
  const editor = new Panel();
  editor.hass = { locale: { language: "es-MX" }, dockedSidebar: "docked" };
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /data-ha-menu/);
  editor.narrow = true;
  assert.match(editor.shadowRoot.innerHTML, /data-ha-menu aria-label="Abrir menú de Home Assistant"/);
  editor.narrow = false;
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /data-ha-menu/);
  editor.hass = { locale: { language: "en" }, dockedSidebar: "always_hidden" };
  assert.match(editor.shadowRoot.innerHTML, /data-ha-menu aria-label="Open Home Assistant menu"/);
  editor.hass = { dockedSidebar: "always_hidden", auth: { external: { config: { hasSidebar: true } } } };
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /data-ha-menu/);
});

test("a cancelled or failed departure leaves the draft and a verified save follows the requested route", async () => {
  const Panel = await panelComponent();
  const editor = new Panel();
  const requested = [];
  editor.closest = () => ({ navigate: (path) => requested.push(path) });
  editor.hass = { locale: { language: "en" } };
  editor._view = "rules";
  editor._draft = { name: "Changed", trigger: { type: "event_bus" } };
  editor._original = { name: "Saved", trigger: { type: "event_bus" } };
  editor._pointInput.set(0, "1.25");
  editor._eventPairs = [["value", "draft"]];
  editor._revision = "r1";
  let vetoes = 0;
  const attempt = { cancelable: true, navigationType: "push", destination: {
    url: "http://localhost:8123/config", sameDocument: true,
  }, preventDefault: () => { vetoes++; } };
  const stamp = editor._draftStamp();
  editor._protectNavigation({ ...attempt, destination: { ...attempt.destination, sameDocument: false } });
  assert.equal(vetoes, 0);
  editor._protectNavigation(attempt);
  assert.match(editor.shadowRoot.innerHTML, /before going to another Home Assistant page/);
  editor._closeExit();
  assert.equal(editor._draftStamp(), stamp);
  assert.deepEqual(requested, []);
  editor._protectNavigation(attempt);
  editor._confirmMutation({ destination: "external", revision: "r1" }, "r1");
  assert.equal(editor._draftStamp(), stamp);
  assert.deepEqual(requested, []);
  editor._closeExit();
  editor._protectNavigation(attempt);
  editor._confirmMutation({ destination: "external", draft: editor._draft, stamp,
    receipt: { revision: "r2" } }, "r2");
  assert.equal(vetoes, 3);
  assert.equal(editor._draft, undefined);
  assert.deepEqual(requested, ["/config"]);
});

test("an editor remount keeps an authorized pending receipt and isolates user and entry changes", async () => {
  const Panel = await panelComponent();
  const connection = {};
  const make = (id, entry) => {
    const editor = new Panel();
    editor._load = () => {};
    editor.panel = { config: { entry_id: entry } };
    editor.hass = { connection, user: { id, is_admin: true } };
    return editor;
  };
  const first = make("owner", "entry-one");
  first._draft = { name: "Draft A", brightness: 127 };
  first._original = { name: "Saved", brightness: 127 };
  first._pendingMutation = { id: "mutation", revision: "old" };
  first._revision = "old";
  first.disconnectedCallback();
  const resumed = make("owner", "entry-one");
  assert.equal(resumed._draft.name, "Draft A");
  assert.equal(resumed._revision, "old");
  assert.equal(resumed._pendingMutation, first._pendingMutation);
  resumed.disconnectedCallback();
  const different = make("different-user", "entry-one");
  assert.equal(different._draft, undefined);
  assert.equal(different._pendingMutation, undefined);
  different._draft = { name: "Other user's draft" };
  different.disconnectedCallback();
  assert.equal(make("different-user", "entry-two")._draft, undefined);
  different.hass = { connection: {}, user: { id: "different-user", is_admin: true } };
  assert.equal(different._draft, undefined);
});

const manualLight = "light.strip";
function diagnosticSnapshot(revision, { explicit = false, detected = false, warning = false } = {}) {
  const manual = `manual:${manualLight}`;
  const physical = `manual:detected:${manualLight}`;
  const mode = "smart_led_manager:mode:room";
  const other = "light.second";
  const winner = warning ? "example-notice" : detected ? physical : explicit ? manual : mode;
  const decide = (id) => ({
    winning_targets: id === winner ? [manualLight] : [],
    masked_targets: id === winner ? [] : [manualLight],
  });
  return {
    entry: { options: {} },
    runtime: {
      managed_targets: [manualLight, other],
      unavailable_managed_targets: [other],
      pending_controller_targets: [],
      retained_controller_targets: [manualLight],
      winners: { [manualLight]: winner },
      requests: [
        { request_id: mode, name: "Manual override", source: "mode:room", targets: [manualLight] },
        { request_id: manual, name: "Manual override light.strip", source: "manual_action", targets: [manualLight] },
        { request_id: physical, name: "Detected manual control light.strip", source: "physical_state_change", targets: [manualLight] },
        { request_id: "example-notice", name: "Aviso prioritario", priority: 90, targets: [manualLight] },
      ],
      request_decisions: {
        [mode]: decide(mode),
        ...(explicit && { [manual]: decide(manual) }),
        ...(detected && { [physical]: decide(physical) }),
      },
      mode_catalog: {
        zones: [{ zone_id: "room", name: "Sala", targets: [manualLight] }, { zone_id: "second", name: "Paso", targets: [manualLight, other] }],
        modes: [{ mode_id: "room", name: "Manual override" }],
        selected: { room: "room" },
      },
      manual_release: {
        [manualLight]: { revision, applicable: explicit || detected },
        [other]: { revision: "revision-other", applicable: false },
      },
      delivery: { [manualLight]: { state: "matched" } },
      history: [{ timestamp: "2026-12-10T10:00:00Z", target: manualLight, current: "historical-id" }],
    },
  };
}

async function diagnosticEditor(snapshot, callWS) {
  const Panel = await panelComponent();
  const editor = new Panel();
  editor.panel = { config: { entry_id: "fixture" } };
  editor.hass = {
    locale: { language: "es-419" },
    user: { is_admin: true },
    states: { [manualLight]: { attributes: { friendly_name: "Tira de la sala" } } },
    callWS,
  };
  editor._view = "diagnostics";
  editor._diagnostics = snapshot;
  editor._render();
  return editor;
}

test("diagnostics displays literal controls, multiple zones and delivery separately", async () => {
  const editor = await diagnosticEditor(diagnosticSnapshot("r1", { explicit: true, detected: true, warning: true }));
  const html = editor.shadowRoot.innerHTML;
  assert.match(html, /Tira de la sala/);
  assert.match(html, /light\.strip · Sala · Paso/);
  assert.match(html, /Control manual solicitado · Desplazado temporalmente/);
  assert.match(html, /Control manual detectado · Desplazado temporalmente/);
  assert.match(html, /Aviso prioritario/);
  assert.match(html, /Manual override/);
  assert.match(html, /historical-id/);
  assert.match(html, /Iluminación conservada/);
  assert.match(html, /Estado reportado coincidente \(Home Assistant\)/);
  assert.match(html, /Sin control de iluminación vigente/);
  assert.equal((html.match(/data-release-manual="/g) ?? []).length, 1);
  editor.hass = { ...editor._hass, user: { is_admin: false }, locale: { language: "en" } };
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /data-release-manual="/);
  assert.match(editor.shadowRoot.innerHTML, /Requested manual control/);
  assert.match(editor.shadowRoot.innerHTML, /Selected modes/);
});

for (const [language, requested, detected, expired] of [
  ["es-419", "Control manual solicitado", "Control manual detectado", "Caducado"],
  ["en", "Requested manual control", "Detected manual control", "Expired"],
]) {
  test(`diagnostic activity localizes only identifiable manual origins in ${language}`, async () => {
    const snapshot = diagnosticSnapshot("r1", { explicit: true, detected: true });
    const manual = `manual:${manualLight}`;
    const physical = `manual:detected:${manualLight}`;
    const target = { target: manualLight, timestamp: "2026-12-10T10:00:00Z" };
    const history = [
      [{ current: manual, source: "manual_action", name: `Manual override ${manualLight}` }, requested],
      [{ current: physical, source: "physical_state_change", name: `Detected manual control ${manualLight}` }, detected],
      [{ current: "smart_led_manager:mode:room", source: "mode:room", name: "Manual override" }, "Manual override"],
      [{ current: "notice-identical-name", source: "action:notify", name: "Detected manual control" }, "Detected manual control"],
      [{ current: manual, source: "action:activate", name: `Manual override ${manualLight}` }, `Manual override ${manualLight}`],
      [{ current: "manual:light.second", source: "manual_action", name: "Manual override light.second" }, "Manual override light.second"],
      [{ current: physical, name: `Detected manual control ${manualLight}` }, `Detected manual control ${manualLight}`],
      [{ current: "rule:motion", source: "state:motion", name: "Regla de presencia" }, "Regla de presencia"],
      [{ current: "legacy-id" }, "legacy-id"],
      [{ request_id: "saved-notice", temporal_state: "expired", name: "Manual override" }, `Manual override · ${expired}`],
    ];
    snapshot.runtime.history = history.map(([event]) => ({ ...target, ...event }));
    const original = structuredClone(snapshot);
    const editor = await diagnosticEditor(snapshot);
    editor.hass = { ...editor._hass, locale: { language } };
    const activity = editor.shadowRoot.innerHTML.match(/<ol class="slm-diagnostic-list">([\s\S]*?)<\/ol>/)[1];
    const labels = [...activity.matchAll(/<span>([^<]+)<\/span>/g)].map(([, text]) => text);
    const expected = history.map(([, label]) => `Tira de la sala · ${label}`).reverse();
    assert.deepEqual(labels, expected);
    assert.deepEqual(editor._diagnostics, original);
  });
}

test("mode deletion uses saved identity, preserves drafts and verifies a recovered receipt", async () => {
  const Panel = await panelComponent();
  const editor = new Panel();
  const original = {
    mode_id: "off", zone_id: "room", name: "Apagada guardada", targets: [manualLight],
    expose_switch: true, turn_on: false, priority: 60, switch_aliases: [],
  };
  const other = { ...original, mode_id: "neighbor", name: "Vecino" };
  const admin = {
    managed: [manualLight], available: [manualLight], lights: [], switch_names: {},
    zones: [{ zone_id: "room", name: "Sala & pasillo", targets: [manualLight] }],
    modes: [original, other], status: { room: { selected_mode_id: original.mode_id } },
  };
  let deleted = false;
  let mutation;
  const calls = [];
  editor.panel = { config: { entry_id: "fixture" } };
  editor.hass = { locale: { language: "es" }, user: { is_admin: true }, callWS: async (message) => {
    calls.push(message);
    if (message.type.endsWith("admin/mutate")) {
      mutation = message;
      assert.equal(message.revision, "old");
      assert.equal(message.kind, "mode");
      assert.equal(message.operation, "delete");
      assert.equal(message.item_id, "off");
      assert.equal(message.selected, true);
      assert.equal(editor._admin.modes.length, 2);
      deleted = true;
      throw Error("response lost");
    }
    if (message.type.endsWith("editor/status")) {
      assert.equal(message.mutation_id, mutation.mutation_id);
      return { status: "ready", applied_revision: "new",
        mutation: { revision: "new", deleted_mode_id: "off", item: null } };
    }
    assert.ok(deleted);
    return { revision: "new", admin: { ...admin, modes: [other] } };
  } };
  editor._view = "modes";
  editor._runtimeStatus = "ready";
  editor._applyCatalog({ revision: "old", admin });
  editor._render();
  assert.match(editor.shadowRoot.innerHTML, /data-mode-active="off"[\s\S]*data-admin-edit="off"[\s\S]*data-mode-delete="off"/);
  editor._openModeDelete("off");
  assert.equal(editor._modeDelete.editor, false);
  editor._closeModeDelete();
  assert.equal(calls.length, 0);
  editor._editAdmin("off");
  editor._draft.name = "Nombre en borrador";
  editor._openModeDelete("off");
  const dialog = editor.shadowRoot.innerHTML.match(/<dialog data-mode-delete-dialog[\s\S]*?<\/dialog>/)[0];
  assert.match(dialog, /Apagada guardada[\s\S]*Sala &amp; pasillo[\s\S]*está seleccionado[\s\S]*interruptor/);
  assert.doesNotMatch(dialog, /Nombre en borrador/);
  editor._closeModeDelete();
  assert.equal(editor._draft.name, "Nombre en borrador");
  assert.equal(calls.length, 0);
  editor._openModeDelete("off");
  const deletion = editor._modeDelete;
  await editor._mutate("delete", { item_id: deletion.id, selected: deletion.selected }, "modes", "mode", deletion);
  assert.equal(calls.filter((message) => message.type.endsWith("admin/mutate")).length, 1);
  assert.equal(editor._modeDelete, undefined);
  assert.equal(editor._draft, undefined);
  assert.deepEqual(editor._modeDeleteFocus.deletion.neighbors, ["neighbor"]);
  assert.match(editor.shadowRoot.innerHTML, /Modo retirado de la configuración actual\.\s+Guardado permanente sin confirmar por Home Assistant\./);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /Modo eliminado correctamente/);
});

for (const modePresent of [true, false]) {
  test(`a deletion without a receipt preserves the draft even when the mode is ${modePresent ? "present" : "absent"}`, async () => {
    const Panel = await panelComponent();
    const editor = new Panel();
    const mode = {
      mode_id: "cine", zone_id: "room", name: "Cine", targets: [manualLight], priority: 60, switch_aliases: [],
    };
    const admin = {
      managed: [manualLight], available: [manualLight], lights: [], switch_names: {},
      zones: [{ zone_id: "room", name: "Sala", targets: [manualLight] }],
      modes: [mode], status: {},
    };
    const calls = [];
    let reachable = false;
    let mutationId;
    const revision = modePresent ? "before" : "other-session";
    editor.panel = { config: { entry_id: "fixture" } };
    editor.hass = { locale: { language: "es" }, user: { is_admin: true }, callWS: async (message) => {
      calls.push(message);
      if (message.type.endsWith("admin/mutate")) {
        mutationId = message.mutation_id;
        throw 3; // Home Assistant WebSocket client connection-lost error.
      }
      if (message.type.endsWith("editor/status")) {
        assert.ok(mutationId);
        assert.equal(message.mutation_id, mutationId);
        return reachable ? { status: "ready", applied_revision: revision, mutation: null } : { status: "failed" };
      }
      assert.equal(message.type, "smart_led_manager/admin/get");
      return { revision, admin: { ...admin, modes: modePresent ? [mode] : [] } };
    } };
    editor._view = "modes";
    editor._runtimeStatus = "ready";
    editor._applyCatalog({ revision: "before", admin });
    editor._editAdmin(mode.mode_id);
    editor._draft.name = "Borrador sin confirmar";
    editor._openModeDelete(mode.mode_id);
    const deletion = editor._modeDelete;
    const submit = () => editor._mutate("delete", { item_id: deletion.id, selected: deletion.selected }, "modes", "mode", deletion);
    await submit();
    assert.equal(editor._pendingMutation.id, mutationId);
    assert.match(editor.shadowRoot.innerHTML, /No se pudo confirmar la eliminación/);
    assert.match(editor.shadowRoot.innerHTML, /data-mode-delete-refresh[^>]*>Comprobar estado/);
    await submit();
    reachable = true;
    await editor._load();
    assert.deepEqual(calls.map(({ type }) => type.split("/").slice(1).join("/")), [
      "admin/mutate", "editor/status", "editor/status", "admin/get",
    ]);
    assert.equal(editor._pendingMutation, undefined);
    assert.equal(editor._draft.name, "Borrador sin confirmar");
    assert.equal(editor._admin.modes.some(({ mode_id }) => mode_id === mode.mode_id), modePresent);
    assert.match(editor.shadowRoot.innerHTML, /No se pudo confirmar la eliminación/);
    assert.doesNotMatch(editor.shadowRoot.innerHTML, /Modo retirado|Guardado permanente|eliminado correctamente/);
  });
}

test("manual release waits for confirmation and reads the new manual without sending twice", async () => {
  const calls = [];
  let respond;
  const mutation = new Promise((resolve) => { respond = resolve; });
  const editor = await diagnosticEditor(diagnosticSnapshot("r1", { explicit: true }), (message) => {
    calls.push(message);
    return message.type.endsWith("release_manual") ? mutation :
      diagnosticSnapshot("r2", { detected: true });
  });
  const work = editor._releaseManual(manualLight);
  assert.match(editor.shadowRoot.innerHTML, /Liberando control manual/);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /liberado correctamente/);
  await editor._releaseManual(manualLight);
  assert.equal(calls.length, 1);
  respond({ entity_id: manualLight, manual_revision: "r1", status: "confirmed", removed: [`manual:${manualLight}`] });
  await work;
  assert.deepEqual(calls.map(({ type }) => type), ["smart_led_manager/admin/release_manual", "smart_led_manager/admin/diagnostics"]);
  assert.match(editor.shadowRoot.innerHTML, /Hay un control manual nuevo/);
  assert.match(editor.shadowRoot.innerHTML, /Control manual detectado · Activo/);
});

test("a store failure remains visible after refresh removes the release button", async () => {
  const snapshot = diagnosticSnapshot("r1");
  snapshot.runtime.manual_release[manualLight].persistence_pending = true;
  const editor = await diagnosticEditor(diagnosticSnapshot("r1", { explicit: true }), ({ type }) =>
    type.endsWith("release_manual") ? { entity_id: manualLight, manual_revision: "r1", status: "uncertain" } : snapshot);
  await editor._releaseManual(manualLight);
  assert.match(editor.shadowRoot.innerHTML, /role="alert">No se pudo confirmar la operación/);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /data-release-manual="/);
});

test("a later refresh retires the release confirmation when a new manual is active", async () => {
  let snapshot = diagnosticSnapshot("r1");
  const editor = await diagnosticEditor(diagnosticSnapshot("r1", { explicit: true }), ({ type }) =>
    type.endsWith("release_manual")
      ? { entity_id: manualLight, manual_revision: "r1", status: "confirmed", removed: [`manual:${manualLight}`] }
      : snapshot);
  await editor._releaseManual(manualLight);
  assert.match(editor.shadowRoot.innerHTML, /liberado correctamente/);
  snapshot = diagnosticSnapshot("r2", { explicit: true, warning: true });
  await editor._getDiagnostics();
  assert.match(editor.shadowRoot.innerHTML, /Control manual solicitado · Desplazado temporalmente/);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /liberado correctamente/);
});

test("a diagnosed confirmation survives a failed read and a disconnected mutation is not replayed", async () => {
  const calls = [];
  let failRead = true;
  const editor = await diagnosticEditor(diagnosticSnapshot("r1", { explicit: true }), ({ type }) => {
    calls.push(type);
    if (type.endsWith("release_manual")) return {
      entity_id: manualLight, manual_revision: "r1", status: "confirmed", removed: [`manual:${manualLight}`],
    };
    if (failRead) throw Error("Disconnected");
    return diagnosticSnapshot("r1");
  });
  await editor._releaseManual(manualLight);
  assert.match(editor.shadowRoot.innerHTML, /La liberación se confirmó/);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /data-release-manual="/);
  failRead = false;
  await editor._getDiagnostics();
  assert.equal(calls.filter((type) => type.endsWith("release_manual")).length, 1);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /data-release-manual="/);
});

test("reconnection refreshes an interrupted manual release without resending it", async () => {
  const events = new Map();
  const calls = [];
  let respond;
  const mutation = new Promise((resolve) => { respond = resolve; });
  const editor = await diagnosticEditor(diagnosticSnapshot("r1", { explicit: true }), (message) => {
    calls.push(message.type);
    return message.type.endsWith("release_manual") ? mutation : diagnosticSnapshot("r1");
  });
  const connection = {
    addEventListener: (type, listener) => events.set(type, listener),
    removeEventListener: (type) => events.delete(type),
  };
  editor._hass.connection = connection;
  editor._subscribeStatus();
  await editor._diagRead.promise;
  editor._diagnostics = diagnosticSnapshot("r1", { explicit: true });
  const work = editor._releaseManual(manualLight);
  events.get("disconnected")();
  assert.match(editor.shadowRoot.innerHTML, /No se pudo confirmar la operación/);
  events.get("ready")();
  await editor._diagRead.promise;
  respond({ entity_id: manualLight, manual_revision: "r1", status: "confirmed" });
  await work;
  assert.equal(calls.filter((type) => type.endsWith("release_manual")).length, 1);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /data-release-manual="/);
  assert.match(editor.shadowRoot.innerHTML, /No se pudo confirmar la operación/);
});

test("panel renders unified rules and uses preview/CRUD contracts", async () => {
  const Panel = await panelComponent();
  const editor = new Panel();
  const calls = [];
  let revision = "revision";
  let savedRule;
  let rejectSave = false;
  editor._hass = {
    language: "es",
    callWS: async (message) => {
      calls.push(message);
      if (message.type === "smart_led_manager/rules/preview") {
        return {
          results: [
            {
              value: 22,
              rgb: [0, 128, 128],
              hex: "#008080",
              relation: "between",
              lower: 20,
              upper: 24,
              ratio: 0.5,
            },
          ],
        };
      }
      if (message.type === "smart_led_manager/smart_rules/mutate") {
        if (rejectSave) throw { code: "conflict" };
        revision = "new-revision";
        savedRule = message.rule;
        return { revision, rule: savedRule };
      }
      if (message.type === "smart_led_manager/editor/status") {
        return { status: "ready", revision, applied_revision: revision };
      }
      return { revision, rules: savedRule ? [{ rule: savedRule }] : [], selections: {} };
    },
  };
  assert.equal(editor._version, "0.1.0");
  editor._panel = { config: { entry_id: "entry-1", version: "0.1.0" } };
  editor._render();
  assert.match(editor.shadowRoot.innerHTML, /Centro de administración/);
  assert.match(editor.shadowRoot.innerHTML, /<p class="slm-version">0\.1\.0<\/p>/);
  assert.match(editor.shadowRoot.innerHTML, /Luces administradas[\s\S]*Zonas[\s\S]*Modos de iluminación[\s\S]*Iluminación inteligente[\s\S]*Configuración/);
  editor._openView("settings");
  assert.match(editor.shadowRoot.innerHTML, /General[\s\S]*Prioridades[\s\S]*Recuperación[\s\S]*Diagnóstico[\s\S]*Configuración nativa/);
  editor._openView("nativeSettings");
  assert.match(editor.shadowRoot.innerHTML, /\/config\/integrations\/integration\/smart_led_manager/);
  editor._view = "rules";
  editor._selections = {
    managed_lights: [{ entity_id: "light.strip", name: "Tira del salón" }],
    zones: [], areas: [], labels: [], groups: [],
  };
  editor._selected = {
    unit: "°C",
    source: { entity_id: "sensor.temperature", name: "Temperatura del salón" },
    targets: [{ entity_id: "light.strip", name: "Tira del salón" }],
    rule: {
      id: "temperature",
      name: "Temperatura",
      source: "sensor.temperature",
      targets: ["light.strip"],
      priority: 40,
      brightness: 180,
      enabled: true,
      type: "numeric",
      target_selection: { entities: ["light.strip"], zones: [], areas: [], labels: [], groups: [], all_managed: false },
      mode: "interpolate",
      points: deepClone(points),
      rgb_color: [0, 128, 128],
    },
  };
  editor._draft = { ...deepClone(editor._selected.rule), mode: "ranges" };
  editor._original = { ...deepClone(editor._selected.rule), mode: "interpolate" };
  editor._simulateValue = "22";
  editor._revision = "revision";
  editor._runtimeStatus = "ready";

  await editor._previewNumeric();
  assert.equal(calls[0].type, "smart_led_manager/rules/preview");
  assert.equal(calls[0].rule_id, "temperature");
  assert.equal(editor._numericPreview.hex, "#008080");
  assert.match(editor.shadowRoot.innerHTML, /Temperatura/);
  assert.match(editor.shadowRoot.innerHTML, /Tira del salón/);
  assert.match(editor.shadowRoot.innerHTML, /RGB\(0, 128, 128\)/);
  assert.match(editor.shadowRoot.innerHTML, /Restaurar borrador/);
  assert.match(editor.shadowRoot.innerHTML, /Distribución numérica/);
  assert.match(editor.shadowRoot.innerHTML, /data-select-point="1"/);

  editor._restore();
  assert.equal(editor._draft.mode, "interpolate");
  editor._draft.mode = "ranges";

  await editor._save();
  assert.equal(calls[1].type, "smart_led_manager/smart_rules/mutate");
  assert.equal(calls[1].revision, "revision");
  assert.ok(calls[1].mutation_id);
  assert.equal(calls[2].type, "smart_led_manager/editor/status");
  assert.equal(editor._revision, "new-revision");
  assert.equal(editor._rules[0].rule.mode, "ranges");
  assert.equal(editor._draft, undefined);
  assert.equal(editor._view, "rules");
  assert.equal(editor._dirty(), false);
  assert.match(editor.shadowRoot.innerHTML, /Cambios aplicados\.\s+Guardado permanente sin confirmar por Home Assistant\./);

  const callsBeforeEmptyPreview = calls.length;
  editor._selected = { rule: { id: "temperature" } };
  editor._draft = { type: "numeric", mode: "ranges", points: deepClone(points) };
  editor._simulateValue = "";
  await editor._previewNumeric();
  assert.equal(calls.length, callsBeforeEmptyPreview);
  assert.equal(editor._numericPreview, undefined);

  const pending = [];
  const callWS = editor._hass.callWS;
  editor._hass.callWS = (message) => new Promise((resolve) => pending.push({ message, resolve }));
  editor._simulateValue = "21";
  const firstPreview = editor._previewNumeric();
  editor._simulateValue = "22";
  const secondPreview = editor._previewNumeric();
  pending[1].resolve({ results: [{ hex: "#FF0000", rgb: [255, 0, 0], relation: "point", lower: 22, upper: 22 }] });
  await secondPreview;
  pending[0].resolve({ results: [{ hex: "#0000FF", rgb: [0, 0, 255], relation: "point", lower: 21, upper: 21 }] });
  await firstPreview;
  assert.equal(editor._numericPreview.hex, "#FF0000");

  editor._draft = { type: "numeric", name: "Conservar", mode: "ranges", points: deepClone(points) };
  editor._pointInput.set(0, "");
  assert.equal(editor._invalidNumeric(), true);
  assert.equal(editor._draft.points[0].value, 20);
  editor._pointInput.clear();
  editor._hass.callWS = callWS;
  rejectSave = true;
  await editor._save();
  assert.equal(editor._draft.name, "Conservar");
  assert.match(editor.shadowRoot.innerHTML, /sesión/);

  const stableEditor = new Panel();
  let rerenders = 0;
  stableEditor._render = () => { rerenders += 1; };
  stableEditor.hass = { language: "es" };
  stableEditor.hass = { language: "es", states: { changed: true } };
  assert.equal(rerenders, 1);
  stableEditor.hass = { language: "en" };
  assert.equal(rerenders, 2);

  const errorEditor = new Panel();
  errorEditor._hass = { language: "es" };
  errorEditor._panel = { config: { entry_id: "entry-1" } };
  errorEditor._view = "rules";
  errorEditor._error = "entry_not_loaded";
  errorEditor._render();
  assert.match(errorEditor.shadowRoot.innerHTML, /entry_not_loaded/);
  assert.doesNotMatch(errorEditor.shadowRoot.innerHTML, /Todavía no hay reglas/);

  editor._draft = { name: "Borrador" };
  editor._original = { name: "Original" };
  editor._goHome();
  assert.equal(editor._exitView, "home");
  assert.match(editor.shadowRoot.innerHTML, /Continuar editando/);
  editor._closeExit();
  assert.equal(editor._draft.name, "Borrador");
  editor._exitEditor("home");
  assert.equal(editor._selected, undefined);
  assert.equal(editor._view, "home");
});

test("advanced rules stay continuous in the full editor and use Core to preview nested overrides", async () => {
  const Panel = await panelComponent();
  const editor = new Panel();
  const calls = [];
  editor._hass = {
    language: "en",
    states: {
      "binary_sensor.door": { state: "on", attributes: { device_class: "door" } },
      "input_select.scene": { state: "Office", attributes: { options: ["Office", "Away"] } },
    },
    callWS: async (message) => {
      calls.push(message);
      return { result: "false" };
    },
  };
  editor._panel = { config: { entry_id: "lab" } };
  editor._view = "rules";
  editor._create("advancedTemplate");
  assert.equal(editor._draft.type, "continuous");
  assert.match(editor.shadowRoot.innerHTML, /Continuous rule/);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /data-path="type"|data-path="source"|data-plan-advanced/);

  const path = "conditions.conditions.0";
  editor._changeField(path + ".entity_id", "binary_sensor.door");
  editor._changeField(path + ".state", "on");
  editor._changeField(path + ".entity_id", "input_select.scene");
  assert.equal(editor._get(path + ".state"), "");
  editor._changeField(path + ".state", "Office");
  editor._changeField("conditions.type", "or");
  assert.equal(editor._get(path + ".state"), "Office");
  editor._changeField(path + ".type", "not");
  editor._changeField(path + ".condition.entity_id", "binary_sensor.door");
  editor._changeField(path + ".condition.state", "on");
  editor._changeField("preview_state.binary_sensor.door", "off");
  editor._changeField("preview_state.input_select.scene", "Away");
  const stored = { ...editor._draft, id: "continuous-1" };
  await editor._previewActivation();
  assert.deepEqual(calls, [{
    type: "smart_led_manager/smart_rules/preview_activation", entry_id: "lab",
    conditions: stored.conditions, values: { "binary_sensor.door": "off" },
  }]);
  assert.match(editor.shadowRoot.innerHTML, /The rule would not request lighting/);

  const schedule = { id: "timed-1", type: "continuous", name: "Time", rgb_color: [0, 0, 255], brightness: 255, schedule: {
    weekdays: ["mon"], after: "19:00", before: "23:00",
  } };
  editor._rules = [{ rule: stored }, { rule: schedule }];
  editor._edit(stored.id);
  assert.equal(editor._draft.id, stored.id);
  assert.equal(editor._planEditor, false);
  assert.equal(editor._dirty(), false);
  editor._edit(schedule.id);
  assert.equal(editor._planEditor, true);
  assert.match(editor.shadowRoot.innerHTML, /Advanced editing/);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /data-path="conditions/);
});

test("an accepted save stays a draft until a status read confirms the applied revision", async () => {
  const Panel = await panelComponent();
  const editor = new Panel();
  let status = "failed";
  let appliedRevision = "before";
  let writes = 0;
  const rule = { id: "rule-1", type: "state", name: "Puerta" };
  editor._panel = { config: { entry_id: "lab" } };
  editor._view = "rules";
  editor._revision = "before";
  editor._runtimeStatus = "ready";
  editor._creating = true;
  editor._draft = { type: "state", name: "Puerta", source: "binary_sensor.door", state: "on" };
  editor._hass = {
    language: "es",
    callWS: async ({ type }) => {
      if (type.endsWith("/mutate")) {
        writes++;
        return { revision: "accepted", rule };
      }
      if (type.endsWith("/status")) {
        return { status, entry_state: "setup_error", applied_revision: appliedRevision };
      }
      return { revision: "accepted", rules: [{ rule }] };
    },
  };
  await editor._save();
  assert.equal(editor._draft.name, "Puerta");
  assert.equal(editor._revision, "before");
  assert.match(editor.shadowRoot.innerHTML, /todavía no las aplica/);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /Cambios aplicados|Guardado permanente|Configuración guardada/);
  await editor._save();
  assert.equal(writes, 1);

  status = "ready";
  appliedRevision = "accepted";
  await editor._load();
  assert.equal(editor._draft, undefined);
  assert.equal(editor._rules[0].rule.id, rule.id);
  assert.match(editor.shadowRoot.innerHTML, /Cambios aplicados\.\s+Guardado permanente sin confirmar por Home Assistant\./);
});

test("an interrupted save is recovered by its receipt without resending a mutation", async () => {
  const Panel = await panelComponent();
  const editor = new Panel();
  let mutationId;
  let statusReads = 0;
  const rule = { id: "created-once", type: "state", name: "Presencia" };
  editor._panel = { config: { entry_id: "lab" } };
  editor._view = "rules";
  editor._revision = "before";
  editor._runtimeStatus = "ready";
  editor._creating = true;
  editor._draft = { type: "state", name: rule.name, source: "binary_sensor.presence", state: "on" };
  editor._hass = {
    callWS: async (message) => {
      if (message.type.endsWith("/mutate")) {
        assert.equal(mutationId, undefined);
        mutationId = message.mutation_id;
        throw 3; // Home Assistant WebSocket client connection-lost error.
      }
      if (message.type.endsWith("/status")) {
        assert.equal(message.mutation_id, mutationId);
        statusReads++;
        return {
          status: statusReads === 1 ? "reloading" : "ready",
          mutation: { revision: "after", rule },
          applied_revision: statusReads === 1 ? null : "after",
        };
      }
      return { revision: "after", rules: [{ rule }] };
    },
  };
  await editor._save();
  assert.equal(statusReads, 2);
  assert.equal(editor._draft, undefined);
  assert.equal(editor._rules[0].rule.id, rule.id);
  assert.match(editor.shadowRoot.innerHTML, /Changes applied\.\s+Permanent save not confirmed by Home Assistant\./);
});

test("a reload between the status read and catalog read keeps the draft revision", async () => {
  const Panel = await panelComponent();
  const editor = new Panel();
  let reads = 0;
  editor._panel = { config: { entry_id: "lab" } };
  editor._view = "rules";
  editor._revision = "older";
  editor._draft = { type: "state", name: "Edit in progress" };
  editor._hass = {
    callWS: async ({ type }) => {
      if (type.endsWith("/status")) {
        reads++;
        return { status: "ready", applied_revision: reads === 1 ? "before" : "after" };
      }
      if (reads === 1) throw { code: "entry_not_loaded" };
      return { revision: "after", rules: [] };
    },
  };
  await editor._load();
  assert.equal(reads, 2);
  assert.equal(editor._runtimeStatus, "ready");
  assert.equal(editor._catalogRevision, "after");
  assert.equal(editor._revision, "older");
  assert.equal(editor._draft.name, "Edit in progress");
});

test("brightness edits preserve the draft reference after rejected and conflicting writes", async () => {
  const Panel = await panelComponent();
  const editor = new Panel();
  const original = {
    id: "saved", type: "state", name: "Puerta", source: "binary_sensor.door",
    state: "on", brightness: 127, rgb_color: [0, 0, 255],
  };
  editor._panel = { config: { entry_id: "lab" } };
  editor._view = "rules";
  editor._revision = "before";
  editor._runtimeStatus = "ready";
  editor._draft = deepClone(original);
  editor._original = deepClone(original);
  const label = {};
  editor.shadowRoot.querySelector = (selector) => selector === "[data-brightness-value]" ? label : null;
  let rejection;
  const updates = [];
  editor._hass = {
    callWS: async (message) => {
      if (message.type.endsWith("/mutate")) {
        updates.push(message.rule.brightness);
        throw { code: rejection };
      }
      const revision = rejection === "conflict" ? "concurrent" : "before";
      if (message.type.endsWith("/status")) return { status: "ready", applied_revision: revision };
      return { revision, rules: [{ rule: original }] };
    },
  };
  const move = (value) => editor._changeBrightness({ valueAsNumber: value, setAttribute() {} });
  move(70);
  assert.equal(label.textContent, "70 %");
  rejection = "invalid_rule";
  await editor._save();
  assert.equal(editor._draft.brightness, 179);
  assert.equal(editor._original.brightness, 127);

  move(50);
  editor._set("name", "Puerta renombrada");
  rejection = "conflict";
  await editor._save();
  assert.deepEqual(updates, [179, 127]);
  assert.equal(editor._draft.name, "Puerta renombrada");
  assert.equal(editor._draft.brightness, 127);
  assert.equal(editor._original.brightness, 127);
  assert.equal(editor._revision, "before");
  assert.match(editor.shadowRoot.innerHTML, /another session/);
});

test("template and plan editors carry brightness into the same full-editor draft", async () => {
  const Panel = await panelComponent();
  const editor = new Panel();
  editor._view = "rules";
  const readout = {};
  editor.shadowRoot.querySelector = (selector) => selector === "[data-brightness-value]" ? readout : null;
  for (const category of ["temperature", "humidity", "power", "energy", "presence", "security", "scheduleTemplate", "notifications"]) {
    editor._create(category);
    assert.match(editor.shadowRoot.innerHTML, /type="range" min="1" max="100"/);
    const original = category === "notifications" ? 204 : 255;
    assert.equal(editor._draft.brightness, original);
    editor._changeBrightness({ valueAsNumber: 30, setAttribute() {} });
    assert.equal(editor._draft.brightness, 77);
    if (category !== "notifications") {
      editor._templateEditor = editor._planEditor = false;
      assert.match(editor._renderEditor(), /aria-valuetext="30 %"/);
      editor._changeBrightness({ valueAsNumber: 100, setAttribute() {} });
      assert.equal(editor._draft.brightness, original);
    }
  }
});
