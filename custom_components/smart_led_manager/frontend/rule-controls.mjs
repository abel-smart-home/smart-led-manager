// Local controls for the custom panel. Home Assistant provides the data and
// Python validates the saved rule. The browser does not evaluate conditions.
export const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g,
  (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

export function brightnessControl(t, percent, { mode = false, keep = false } = {}) {
  if (keep) return `<div class="slm-brightness"><span>${t.brightness}
    <strong data-brightness-value>${t.brightnessUnchanged}</strong></span>
    <small class="muted">${t.brightnessKeepHelp}</small></div>`;
  const value = percent + " %";
  return `<label class="slm-brightness"><span>${t.brightness}
    <strong data-brightness-value>${value}</strong></span>
    <input type="range" min="1" max="100" step="1" value="${percent}"
      aria-label="${t.brightness}" aria-valuetext="${value}"
      data-brightness-input ${mode ? 'data-admin-brightness-input aria-describedby="slm-mode-brightness-help"' : "data-template-brightness"}>
    <span class="slm-brightness-scale" aria-hidden="true"><span>1 %</span><span>50 %</span><span>100 %</span></span>
    ${mode ? `<small class="muted" id="slm-mode-brightness-help">${t.brightnessSetHelp}</small>` : ""}
    </label>`;
}

export function haMenuButton(t) {
  return t.showHaMenu ? `<button type="button" class="slm-ha-menu" data-ha-menu aria-label="${escapeHtml(t.haMenu)}">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
      aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>` : "";
}

export function panelNavigation(t, className, actions = "") {
  const back = `<button data-back="top">← ${t.back}</button>`;
  return `<div class="${className} slm-navigation">
    ${t.showHaMenu ? `<div class="slm-nav-start">${haMenuButton(t)}${back}</div>` : back}
    ${actions ? `<div class="slm-nav-actions">${actions}</div>` : ""}
    <button data-home="top" class="slm-nav-home"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <path d="m3 11 9-8 9 8M5 10v10h5v-5h4v5h5V10"/></svg>${t.home}</button>
  </div>`;
}

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const NUMERIC_DOMAINS = ["number", "input_number", "counter"];
const INVALID_STATES = new Set(["unknown", "unavailable"]);
const BINARY_DOMAINS = new Set(["binary_sensor", "input_boolean", "light", "switch", "automation", "fan", "siren", "humidifier", "calendar", "update"]);
const FIXED_STATES = new Map([
  ["sun", ["above_horizon", "below_horizon"]],
  ["timer", ["idle", "active", "paused"]],
]);
const BASE_STATES = new Map([
  ["cover", ["open", "closed"]],
  ["valve", ["open", "closed"]],
  ["lock", ["locked", "unlocked"]],
  ["person", ["home", "not_home"]],
  ["device_tracker", ["home", "not_home"]],
]);
// The domain defines possible states; the individual entity does not publish a list.
const DOMAIN_STATES = new Map([
  ["media_player", ["off", "on", "idle", "playing", "paused", "buffering"]],
  ["vacuum", ["cleaning", "docked", "idle", "paused", "returning", "error"]],
]);
const ALARM_FEATURES = [
  [1, "armed_home"], [2, "armed_away"], [4, "armed_night"], [16, "armed_custom_bypass"], [32, "armed_vacation"],
];
const OPTION_DOMAINS = new Set(["select", "input_select"]);

export const CONTROL_TEXT = {
  es: {
    search: "Buscar", choose: "Seleccionar", add: "Agregar", addCondition: "Agregar condición",
    moveUp: "Subir", moveDown: "Bajar", and: "Todas (AND)", or: "Al menos una (OR)",
    not: "Negar (NOT)", time: "Horario", after: "Hora de inicio", before: "Hora de fin",
    days: ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"],
    midnight: "Cruza medianoche. El día seleccionado corresponde al inicio.",
    scheduled: "Limitar por horario", seconds: "Segundos", minutes: "Minutos", hours: "Horas",
    dwellHelp: "Tiempo que la condición debe mantenerse antes de activar.",
    durationHelp: "Tiempo durante el que se mantiene una solicitud de evento.",
    transitionHelp: "Transición de la luz en segundos.", interval: "Intervalo mínimo entre cambios (s)",
    variability: "Variación mínima del sensor", trigger_state: "Cambio de estado",
    event_bus: "Evento del bus", event_entity: "Entidad de evento", input_button: "Pulsación de un ayudante",
    device: "Disparador de dispositivo", deviceName: "Dispositivo", deviceTrigger: "Disparador publicado",
    triggerFrom: "Estado anterior (opcional)", triggerTo: "Estado nuevo (opcional)",
    anyState: "Cualquier estado", customState: "Valor personalizado", domainStates: "Sugerencias del dominio",
    retainedState: "{state} (valor conservado)",
    binaryLabels: {
      default: ["Encendido", "Apagado"], binary_sensor: ["Detectado", "Sin detección"],
      door: ["Abierta", "Cerrada"], garage_door: ["Abierta", "Cerrada"], window: ["Abierta", "Cerrada"],
      opening: ["Abierta", "Cerrada"], presence: ["Presencia detectada", "Sin presencia"],
      occupancy: ["Ocupado", "Libre"], motion: ["Movimiento detectado", "Sin movimiento"],
      lock: ["Desbloqueada", "Bloqueada"],
      calendar: ["Evento activo", "Sin evento activo"], update: ["Actualización disponible", "Al día"],
    },
    openingLabels: { open: "Abierta", closed: "Cerrada" },
    stateLabels: {
      home: "En casa", not_home: "Fuera de casa", locked: "Bloqueada", unlocked: "Desbloqueada",
      disarmed: "Desarmada", armed_home: "Armada en casa", armed_away: "Armada fuera",
      armed_night: "Armada de noche", armed_vacation: "Armada en vacaciones",
      armed_custom_bypass: "Armada con omisión personalizada", pending: "Pendiente", arming: "Armando",
      disarming: "Desarmando", triggered: "Disparada", above_horizon: "Sobre el horizonte", below_horizon: "Bajo el horizonte",
      open: "Abierta", opening: "Abriendo", closing: "Cerrando", jammed: "Atascada", locking: "Bloqueando", unlocking: "Desbloqueando",
      off: "Apagado", on: "Encendido", idle: "En reposo", playing: "Reproduciendo", paused: "En pausa", buffering: "Cargando",
      standby: "En espera", cleaning: "Limpiando", docked: "En la base", returning: "Volviendo a la base", error: "Error", active: "Activo",
      heat: "Calefacción", cool: "Refrigeración", heat_cool: "Calefacción y refrigeración", auto: "Automático",
      dry: "Deshumidificación", fan_only: "Sólo ventilador",
    },
    eventName: "Nombre del evento", eventKey: "Clave", eventValue: "Valor",
    advanced: "Disparador avanzado (conservado)", replaceTrigger: "Reemplazar disparador",
    advancedHelp: "El disparador guardado conserva sus parámetros. Puedes reemplazarlo de forma explícita.",
    duplicateTargets: "Duplicados eliminados", fixedColor: "Color fijo", unsafe: "Selección insegura",
    reloadingEntry: "Recargando la integración…", failedReload: "La integración no pudo volver a cargar.",
    intervalResult: "Intervalo", busyDevices: "Consultando disparadores…",
  },
  en: {
    search: "Search", choose: "Select", add: "Add", addCondition: "Add condition",
    moveUp: "Move up", moveDown: "Move down", and: "All (AND)", or: "Any (OR)",
    not: "Negate (NOT)", time: "Schedule", after: "Start time", before: "End time",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    midnight: "Crosses midnight. The selected day is the start day.",
    scheduled: "Limit to schedule", seconds: "Seconds", minutes: "Minutes", hours: "Hours",
    dwellHelp: "How long the condition must hold before activation.",
    durationHelp: "How long an event request remains active.",
    transitionHelp: "Light transition in seconds.", interval: "Minimum interval between changes (s)",
    variability: "Minimum sensor change", trigger_state: "State change",
    event_bus: "Bus event", event_entity: "Event entity", input_button: "Helper button press",
    device: "Device trigger", deviceName: "Device", deviceTrigger: "Published trigger",
    triggerFrom: "Previous state (optional)", triggerTo: "New state (optional)",
    anyState: "Any state", customState: "Custom value", domainStates: "States suggested by domain",
    retainedState: "{state} (retained value)",
    binaryLabels: {
      default: ["On", "Off"], binary_sensor: ["Detected", "Not detected"],
      door: ["Open", "Closed"], garage_door: ["Open", "Closed"], window: ["Open", "Closed"],
      opening: ["Open", "Closed"], presence: ["Presence detected", "No presence"],
      occupancy: ["Occupied", "Clear"], motion: ["Motion detected", "No motion"],
      lock: ["Unlocked", "Locked"],
      calendar: ["Event active", "No active event"], update: ["Update available", "Up to date"],
    },
    openingLabels: { open: "Open", closed: "Closed" },
    stateLabels: {
      home: "Home", not_home: "Away", locked: "Locked", unlocked: "Unlocked",
      disarmed: "Disarmed", armed_home: "Armed home", armed_away: "Armed away",
      armed_night: "Armed night", armed_vacation: "Armed vacation",
      armed_custom_bypass: "Armed with custom bypass", pending: "Pending", arming: "Arming",
      disarming: "Disarming", triggered: "Triggered", above_horizon: "Above horizon", below_horizon: "Below horizon",
      open: "Open", opening: "Opening", closing: "Closing", jammed: "Jammed", locking: "Locking", unlocking: "Unlocking",
      off: "Off", on: "On", idle: "Idle", playing: "Playing", paused: "Paused", buffering: "Buffering",
      standby: "Standby", cleaning: "Cleaning", docked: "Docked", returning: "Returning to dock", error: "Error", active: "Active",
      heat: "Heating", cool: "Cooling", heat_cool: "Heating and cooling", auto: "Automatic", dry: "Dry", fan_only: "Fan only",
    },
    eventName: "Event name", eventKey: "Key", eventValue: "Value",
    advanced: "Advanced trigger (preserved)", replaceTrigger: "Replace trigger",
    advancedHelp: "The saved trigger keeps its parameters. You can explicitly replace it.",
    duplicateTargets: "Duplicates removed", fixedColor: "Fixed color", unsafe: "Unsafe selection",
    reloadingEntry: "Reloading the integration…", failedReload: "The integration failed to reload.",
    intervalResult: "Interval", busyDevices: "Loading triggers…",
  },
};

export function entityItems(states, registered, kind) {
  const byId = new Map((registered ?? []).map((item) => [item.entity_id, item]));
  for (const [id, entity] of Object.entries(states ?? {})) {
    const attributes = entity.attributes ?? {};
    const domain = id.split(".")[0];
    const options = domain === "climate" ? attributes.hvac_modes
      : OPTION_DOMAINS.has(domain) || domain === "sensor" && attributes.device_class === "enum" ? attributes.options
        : undefined;
    byId.set(id, {
      ...byId.get(id), entity_id: id,
      name: attributes.friendly_name ?? byId.get(id)?.name ?? id,
      state: entity.state, unit: attributes.unit_of_measurement,
      icon: attributes.icon, options,
      supportedFeatures: attributes.supported_features,
      deviceClass: attributes.device_class, stateClass: attributes.state_class,
    });
  }
  return [...byId.values()].filter((item) => {
    const domain = item.entity_id.split(".")[0];
    if (kind === "numeric") {
      if (NUMERIC_DOMAINS.includes(domain)) return true;
      if (item.state?.trim() && Number.isFinite(Number(item.state))) return true;
      if (domain !== "sensor" || ["enum", "date", "timestamp"].includes(item.deviceClass)) return false;
      return Boolean(item.unit || item.stateClass || !item.state || INVALID_STATES.has(item.state));
    }
    if (kind === "input_button" || kind === "event") return domain === kind;
    return !["event", "input_button", "button"].includes(domain);
  }).sort((a, b) => a.name.localeCompare(b.name));
}

function stateDomain(entity) {
  return entity?.entity_id?.split(".")[0];
}

export function stateOptions(entity) {
  const domain = stateDomain(entity);
  const published = Array.isArray(entity?.options);
  const fixed = BINARY_DOMAINS.has(domain) ? ["on", "off"] : FIXED_STATES.get(domain);
  const complete = published || Boolean(fixed);
  const alarm = domain === "alarm_control_panel"
    ? ["disarmed", ...ALARM_FEATURES.filter(([feature]) => entity.supportedFeatures & feature).map(([, state]) => state)]
    : undefined;
  const choices = published ? entity.options : fixed ?? alarm ?? BASE_STATES.get(domain) ?? [];
  const values = [...new Set([...choices, ...(!complete ? [entity?.state] : [])]
    .filter((value) => typeof value === "string" && value && !INVALID_STATES.has(value)))];
  const suggestions = complete ? [] : (DOMAIN_STATES.get(domain) ?? []).filter((state) => !values.includes(state));
  return { values, complete, suggestions };
}

export function stateLabel(entity, value, t) {
  if (value === "unknown") return t.stateUnknown;
  if (value === "unavailable") return t.stateUnavailable;
  const domain = stateDomain(entity);
  const binary = value === "on" || value === "off";
  const specific = domain === "binary_sensor" && Object.hasOwn(t.binaryLabels, entity.deviceClass)
    ? t.binaryLabels[entity.deviceClass] : undefined;
  if (binary && specific) return specific[value === "on" ? 0 : 1];
  if (["cover", "valve"].includes(domain) && Object.hasOwn(t.openingLabels, value)) return t.openingLabels[value];
  const formatted = t.formatState?.(entity, value);
  if (formatted && formatted !== value) return formatted;
  if (binary && BINARY_DOMAINS.has(domain)) {
    const labels = t.binaryLabels[domain] ?? t.binaryLabels.default;
    return labels[value === "on" ? 0 : 1];
  }
  return BASE_STATES.has(domain) || FIXED_STATES.has(domain) || DOMAIN_STATES.has(domain) ||
    domain === "alarm_control_panel" || domain === "climate" ? t.stateLabels[value] ?? value : value;
}

const idFor = (item) => item.id ?? item.entity_id;

export function picker(text, path, items, selected, t, multiple = false) {
  const ids = multiple ? selected ?? [] : selected ? [selected] : [];
  const names = new Map(items.map((item) => [idFor(item), item.name]));
  const choices = items.filter((item) => !multiple || !ids.includes(idFor(item)));
  if (!multiple && selected && !names.has(selected)) choices.unshift({ id: selected, name: selected });
  const chips = multiple ? ids.map((id) =>
    `<button type="button" class="chip" data-remove-choice="${escapeHtml(path)}" data-choice="${escapeHtml(id)}" aria-label="${escapeHtml(t.remove + ' ' + (names.get(id) ?? id))}">${escapeHtml(names.get(id) ?? id)} ×</button>`
  ).join("") : "";
  return `<div class="picker" data-picker="${escapeHtml(path)}">
    <label>${text}<input type="search" data-search="${escapeHtml(path)}" placeholder="${t.search}"></label>
    <select aria-label="${text}" data-${multiple ? "add-choice" : "path"}="${escapeHtml(path)}">
      <option value="">${multiple ? t.add : t.choose}</option>
      ${choices.map((item) => {
        const id = idFor(item);
        const details = [item.icon, stateLabel(item, item.state, t), item.unit, item.entity_id].filter(Boolean).join(" · ");
        const label = details ? `${item.name} (${details})` : item.name;
        return `<option value="${escapeHtml(id)}" ${!multiple && id === selected ? "selected" : ""}>${escapeHtml(label)}</option>`;
      }).join("")}
    </select><div class="chips">${chips}</div></div>`;
}

export function selectField(label, path, items, value, group) {
  const options = (choices) => choices.map(([id, text]) =>
    `<option value="${escapeHtml(id)}" ${id === value ? "selected" : ""}>${escapeHtml(text)}</option>`
  ).join("");
  return `<label>${label}<select data-path="${escapeHtml(path)}">${options(items)}
    ${group ? `<optgroup label="${escapeHtml(group.label)}">${options(group.items)}</optgroup>` : ""}</select></label>`;
}

export function inputField(label, path, value, type = "text", attributes = "") {
  return `<label>${label}<input type="${type}" data-path="${path}" value="${escapeHtml(value)}" ${attributes}></label>`;
}

export const numberField = (label, path, value, attributes = 'step="any"') =>
  inputField(label, path, value, "number", attributes);

export function scheduleControls(path, value, t) {
  return `<div class="form-grid">
    ${inputField(t.after, path + ".after", value.after, "time")}
    ${inputField(t.before, path + ".before", value.before, "time")}
    </div><div class="chips">${DAYS.map((day, index) =>
      `<label class="check"><input type="checkbox" data-day-path="${path}.weekdays" value="${day}" ${value.weekdays?.includes(day) ? "checked" : ""}>${t.days[index]}</label>`
    ).join("")}</div>
    ${value.after > value.before ? `<p class="muted">${t.midnight}</p>` : ""}`;
}

export const defaultSchedule = () => ({ after: "00:00", before: "00:00", weekdays: [...DAYS] });

export function newCondition(kind) {
  switch (kind) {
    case "and": case "or": return { type: kind, conditions: [newCondition("state")] };
    case "not": return { type: kind, condition: newCondition("state") };
    case "time": return { type: kind, ...defaultSchedule() };
    case "numeric": return { type: kind, entity_id: "", operator: "above", threshold: null };
    default: return { type: "state", entity_id: "", operator: "equals", state: "" };
  }
}

export function treeSize(node) {
  if (!node) return 0;
  if (node.type === "not") return 1 + treeSize(node.condition);
  return 1 + (node.conditions ?? []).reduce((total, child) => total + treeSize(child), 0);
}

export function numericControls(path, data, t, unit, hysteresis = false, allowEmpty = hysteresis) {
  const label = (text) => unit ? `${text} (${escapeHtml(unit)})` : text;
  const options = ["above", "below", "inside", "outside"].map((operator) => [operator, t[operator]]);
  if (allowEmpty) options.unshift(["", t.noThreshold]);
  return `<div class="form-grid">
    ${selectField(t.operator, path + ".operator", options, data?.operator ?? "")}
    ${["above", "below"].includes(data?.operator)
      ? numberField(label(t.threshold), path + ".threshold", data.threshold) : ""}
    ${["inside", "outside"].includes(data?.operator)
      ? numberField(label(t.lower), path + ".lower", data.lower) +
        numberField(label(t.upper), path + ".upper", data.upper) : ""}
    ${hysteresis && data?.operator
      ? numberField(label(t.hysteresis), path + ".hysteresis", data.hysteresis ?? 0, 'min="0" step="any"') : ""}
    </div>`;
}

export function stateControl(path, entity, value, t, {
  label = t.expected, empty = t.choose, allowUnavailable = false,
} = {}) {
  const { values, complete, suggestions } = stateOptions(entity);
  const choices = values.map((item) => [item, stateLabel(entity, item, t)]);
  if (entity && allowUnavailable) choices.push(["unknown", t.stateUnknown], ["unavailable", t.stateUnavailable]);
  const retained = value && !choices.some(([choice]) => choice === value) && !suggestions.includes(value);
  const group = suggestions.length ? {
    label: t.domainStates, items: suggestions.map((item) => [item, stateLabel(entity, item, t)]),
  } : undefined;
  const selector = selectField(label, path, [["", empty], ...choices,
    ...(retained ? [[value, t.retainedState.replace("{state}", () => stateLabel(entity, value, t))]] : [])], value ?? "", group);
  return selector + (entity && !complete
    ? `<label>${t.customState}<input data-custom-state="${escapeHtml(path)}" value="${escapeHtml(retained ? value : "")}"></label>`
    : "");
}

export function conditionSources(tree, sources = new Map()) {
  if (!tree) return sources;
  if (tree.type === "not") return conditionSources(tree.condition, sources);
  if (tree.type === "and" || tree.type === "or") {
    for (const child of tree.conditions) conditionSources(child, sources);
  } else if (tree.entity_id && (tree.type === "state" || !sources.has(tree.entity_id))) {
    sources.set(tree.entity_id, tree.type);
  }
  return sources;
}

export function conditionControls(root, context) {
  const { t, entities, numeric, hysteresis = false } = context;
  if (!root) return `<button data-add-root>${t.addCondition}</button>`;
  function render(node, path, depth, index, count) {
    const kinds = ["state", "numeric", "time"];
    if (depth < 5) kinds.push("and", "or", "not");
    const kind = selectField(t.type, path + ".type", kinds.map((key) => [key, t[key]]), node.type);
    const buttons = `<div class="chips">
      ${index > 0 ? `<button data-move-condition="${path}" data-delta="-1" aria-label="${t.moveUp}">↑</button>` : ""}
      ${index < count - 1 ? `<button data-move-condition="${path}" data-delta="1" aria-label="${t.moveDown}">↓</button>` : ""}
      ${count > 1 || depth === 1 ? `<button data-remove-condition="${path}">${t.remove}</button>` : ""}
      </div>`;
    let body = "";
    if (node.type === "and" || node.type === "or") {
      body = node.conditions.map((child, index) => render(child, `${path}.conditions.${index}`, depth + 1, index, node.conditions.length)).join("");
      if (node.conditions.length < 16 && treeSize(root) < 32) {
        body += `<button data-add-condition="${path}">${t.addCondition}</button>`;
      }
    } else if (node.type === "not") {
      body = render(node.condition, path + ".condition", depth + 1, 0, 1);
    } else if (node.type === "time") {
      body = scheduleControls(path, node, t);
    } else {
      const items = node.type === "numeric" ? numeric : entities;
      const entity = items.find((item) => item.entity_id === node.entity_id);
      body = picker(t.entity, path + ".entity_id", items, node.entity_id, t);
      body += node.type === "numeric" ? numericControls(path, node, t, entity?.unit, hysteresis, false)
        : `<div class="form-grid">
          ${selectField(t.operator, path + ".operator", [["equals", t.equals], ["not_equals", t.notEquals]], node.operator)}
          ${stateControl(path + ".state", entity, node.state, t)}</div>`;
    }
    return `<fieldset class="condition">${kind}${body}${buttons}</fieldset>`;
  }
  return render(root, "conditions", 1, 0, 1);
}

export function triggerKind(trigger) {
  if (!trigger) return "event_bus";
  const platform = trigger.platform ?? trigger.trigger;
  const entity = trigger.entity_id;
  const keys = Object.keys(trigger).filter((key) => !["platform", "trigger"].includes(key));
  const only = (...allowed) => keys.every((key) => allowed.includes(key));
  if (platform === "device") return "device";
  if (platform === "event" && typeof trigger.event_type === "string" &&
      only("event_type", "event_data") && Object.values(trigger.event_data ?? {}).every(
        (value) => typeof value === "string")) return "event_bus";
  if (platform === "state" && typeof entity === "string" && only("entity_id", "from", "to") &&
      [trigger.from, trigger.to].every((value) => value == null || typeof value === "string")) {
    if (trigger.from === undefined && (trigger.to == null || trigger.to === "") &&
        only("entity_id", "to")) {
      if (entity.startsWith("input_button.")) return "input_button";
      if (entity.startsWith("event.")) return "event_entity";
    }
    return "trigger_state";
  }
  return "advanced";
}
