import { escapeHtml as esc, numberField, selectField } from "./rule-controls.mjs";
import { rgbToHex } from "./visual-editor-model.mjs";

export const PREFERENCE_VIEWS = ["general", "priorities", "recovery"];
export const SETTINGS_VIEWS = [...PREFERENCE_VIEWS, "diagnostics", "nativeSettings"];

export const SETTINGS_TEXT = {
  es: {
    general: "General", generalHint: "Preferencias de la integración",
    priorities: "Prioridades y control", prioritiesMenu: "Prioridades", prioritiesHint: "Prioridad, control manual y protección de la red",
    recovery: "Recuperación", recoveryHint: "Disponibilidad y recuperación de dispositivos",
    diagnostics: "Diagnóstico", diagnosticsHint: "Estado y resumen de la configuración",
    nativeSettings: "Configuración nativa", nativeSettingsHint: "Acceso alternativo de Home Assistant",
    versionLabel: "Versión de la integración", sidebar: "Mostrar Smart LED Manager en la barra lateral",
    openCenter: "Abrir el centro de administración", nativeCenter: "El centro seguirá disponible desde Configuración nativa → Centro de administración.",
    discardSettings: "Descartar", engineDefaults: "Restablecer valores iniciales",
    equalPriority: "Cuando coinciden dos iluminaciones", priorityHelp: "La prioridad más alta gana. Este ajuste solo resuelve empates.",
    tieLabel: "Si tienen la misma prioridad, ¿cuál gana?",
    tieChoices: { newest: "La solicitud más reciente", oldest: "La solicitud más antigua", lexical: "Orden del identificador" },
    tieExample: { newest: "Ejemplo con dos solicitudes de prioridad 60. Gana la que se activó después.", oldest: "Ejemplo con dos solicitudes de prioridad 60. Gana la que se activó primero.", lexical: "En empate, el identificador de la solicitud decide de forma estable." },
    manualGroup: "Control manual", manualLabel: "¿Qué ocurre cuando alguien cambia una luz manualmente?",
    manualChoices: { service_only: "Solo mediante una acción manual explícita", respect: "Respetar cambios manuales detectados", temporary: "Respetar cambios detectados durante 15 minutos" },
    manualExplain: { service_only: "Los cambios directos de una luz no crean una solicitud manual. Usa la acción de control manual explícito.", respect: "Un cambio detectado puede crear una solicitud manual persistente.", temporary: "Un cambio detectado puede crear una solicitud manual con vencimiento de 15 minutos." },
    releaseDetectedManualOnMode: "Liberar control manual detectado al activar un modo",
    releaseDetectedManualOnModeHelp: "Cuando se active un modo de iluminación, Smart LED Manager retirará el control manual detectado de las luces incluidas en ese modo.",
    detectionLimit: "La detección depende del cambio de estado y del contexto que publique Home Assistant. La atribución puede variar por dispositivo o integración.",
    network: "Protección de la red (avanzado)", interval: "Intervalo mínimo entre órdenes por luz (segundos)",
    intervalHelp: "Valor inicial 0,75 s. Afecta a la frecuencia de los efectos y al tiempo de respuesta.",
    invalid_command_interval: "Introduce entre 0,10 y 10 segundos en pasos de 0,05.",
    invalid_sidebar_preference: "Selecciona si el panel aparece en la barra lateral.",
    invalid_engine_preference: "Elige opciones válidas de desempate y control manual.",
    recoveryTitle: "Recuperación automática", recoveryIntro: "Si una luz pierde la conexión, Smart LED Manager sigue evaluando los modos, reglas y avisos. Recupera únicamente la iluminación que corresponda cuando la luz vuelva.",
    recoveryResync: "Recuperar al reconectar", recoveryResyncHelp: "Volver a aplicar la intención vigente al recuperar la disponibilidad de la luz.",
    recoveryProfile: "Perfil de recuperación", recoveryProfiles: { basic: "Básico · pocos reintentos", balanced: "Equilibrado (recomendado)", persistent: "Persistente · más reintentos", custom: "Personalizado" },
    recoveryHints: { basic: "Reduce la cantidad de reintentos en instalaciones estables.", balanced: "Conserva los tiempos de recuperación de C.2.6.", persistent: "Amplía la recuperación ante fallos de envío prolongados.", custom: "Ajusta los límites sin eliminar las protecciones de red." },
    recoveryAttempts: "Intentos adicionales", recoveryInitial: "Espera inicial (s)", recoveryMax: "Espera máxima (s)",
    recoveryZero: "Con 0 intentos se deshabilitan los reintentos por fallo de envío. No se desactiva el envío inicial.",
    recoveryCount: "Reintentos adicionales por fallo", recoveryTime: "Espera acumulada programada",
    recoverySchedule: "Esperas entre intentos", recoveryNoRetries: "Sin reintentos adicionales.",
    recoveryWaitHelp: "No incluye latencia de los servicios, transiciones, verificación ni limitación de comandos.",
    verificationTitle: "Verificación de estados", verificationToggle: "Comprobar respuesta de la luz",
    verificationHelp: "Comparar el estado reportado por Home Assistant con la iluminación solicitada.",
    verificationWindow: "Tiempo adicional de confirmación (segundos)",
    verificationWindowHelp: "La espera comienza después de considerar la transición. No se verifican todos los fotogramas de animación.",
    verificationLimit: "La comprobación no garantiza la respuesta física",
    verificationLimitHelp: "Algunos dispositivos reportan estados estimados o almacenados. No se añade sondeo periódico de luces.",
    invalid_recovery_profile: "Elige un perfil de recuperación válido.",
    invalid_recovery_window: "Revisa los reintentos y los tiempos. La espera máxima debe cubrir la inicial y la confirmación debe durar entre 2 y 20 segundos.",
    recoveryReset: "Restablecer valores", recoveryNoResync: "Luz disponible · sin resincronización automática específica",
    recoveryDemo: "Demostración de recuperación", recoveryDemoHelp: "Simulación con el borrador actual. No envía órdenes a las luces ni modifica ajustes reales.",
    loseLight: "Simular desconexión", restoreLight: "Simular reconexión", resetDemo: "Reiniciar demostración",
    recoveryState: { available: "Luz disponible · modo Cine de ejemplo", lost: "Luz desconectada · ahora corresponde el modo Lectura", restored: "Luz disponible · se aplica el modo Lectura vigente" },
    deliveryTitle: "Envío y recuperación por luz", attemptsLabel: "Intentos adicionales", nextAttempt: "Próximo intento",
    deliveryStates: { sent: "Enviado (sin verificar)", awaiting: "Esperando confirmación", matched: "Estado reportado coincidente (Home Assistant)", retrying: "Recuperación en curso", unavailable: "No disponible", unconfirmed: "Sin confirmar", exhausted: "Reintentos agotados", blocked: "Bloqueado por permiso, capacidad o política" },
    diagHelp: "Las solicitudes ganadoras describen la intención del motor. Home Assistant puede aceptar una orden sin confirmar que la luz física la recibió.",
    enabledRules: "Reglas habilitadas", activeModes: "Modos seleccionados", engineState: "Estado del sistema de iluminación", entryState: "Estado de la integración",
    activeRequests: "Controles de iluminación activos", idleRequests: "No hay controles activos.", perLight: "Control de iluminación por luz", noWinners: "Sin control de iluminación vigente",
    maskedFor: "Desplazada temporalmente en", winsFor: "Controla actualmente", animations: "Animaciones activas", queued: "Órdenes pendientes", latestError: "Último error", noError: "Sin error registrado",
    retainedIntent: "Iluminación conservada", recovering: "Recuperaciones en curso", unavailableLights: "Luces no disponibles",
    currentLighting: "Control actual", currentPriority: "Prioridad actual", reportedAvailability: "Disponibilidad (Home Assistant)",
    lightAvailable: "Disponible", manualRequested: "Control manual solicitado", manualDetected: "Control manual detectado",
    manualCurrent: "Activo", manualMasked: "Desplazado temporalmente", manualAbsent: "Sin control manual vigente",
    releaseManual: "Liberar control manual", releaseHelp: "Puedes liberar este control para que Smart LED Manager vuelva a decidir la iluminación correspondiente.",
    intentPreview: "Vista previa de la intención de iluminación", intentOff: "Iluminación apagada",
    deliveryState: "Estado de envío", retainedNow: "Intención vigente", pendingNow: "Pendiente",
    manualBusy: "Liberando control manual…", manualDone: "Control manual liberado correctamente",
    manualNoChange: "Sin control manual vigente", manualStatusUnknown: "No se pudo confirmar la operación. Actualiza el diagnóstico antes de volver a actuar.",
    manualStorage: "No se pudo confirmar la operación. El guardado de la liberación sigue pendiente.",
    manualChanged: "El control manual cambió. Consulta el estado actualizado.",
    manualNew: "El control anterior se liberó. Hay un control manual nuevo.",
    manualConfigChanged: "La configuración cambió. Actualiza el diagnóstico.",
    manualUnavailable: "La luz no está disponible para esta operación.",
    manualRefreshFailed: "La liberación se confirmó, pero el diagnóstico no se pudo actualizar.",
    activity: "Actividad reciente", emptyActivity: "Sin cambios registrados.", noData: "No disponible", noItems: "Ninguno", refreshDiagnostics: "Actualizar",
    downloadDiagnostics: "Descargar diagnóstico", diagnosticsFailed: "No se pudo consultar el diagnóstico.", downloadFailed: "No se pudo descargar el diagnóstico.",
    engineStates: { idle: "En espera", active: "Activo", error: "Con error", stopped: "Detenido" },
    issueKinds: { invalid_catalog: "Catálogo de modos inválido", invalid_storage: "Solicitudes guardadas inválidas", storage_write_failed: "No se confirmó el guardado de las solicitudes", send_failed: "Falló el envío a Home Assistant", unsupported_command: "La luz no admite la orden", target_unavailable: "No se pudo enviar a la luz", recovery_failed: "Falló la recuperación" },
    nativeIntro: "Los ajustes nativos de Home Assistant son otra forma de configurar esta integración.",
    openNative: "Abrir ajustes en Home Assistant", nativePath: "Ajustes → Dispositivos y servicios → Integraciones → Smart LED Manager → Configurar.",
    backSettings: "Volver a configuración",
  },
  en: {
    general: "General", generalHint: "Integration preferences",
    priorities: "Priority and control", prioritiesMenu: "Priority", prioritiesHint: "Priority, manual control, and network protection",
    recovery: "Recovery", recoveryHint: "Device availability and recovery",
    diagnostics: "Diagnostics", diagnosticsHint: "Status and configuration summary",
    nativeSettings: "Native configuration", nativeSettingsHint: "Alternative access through Home Assistant",
    versionLabel: "Integration version", sidebar: "Show Smart LED Manager in the sidebar",
    openCenter: "Open the administration center", nativeCenter: "The center remains available from Native configuration → Administration center.",
    discardSettings: "Discard", engineDefaults: "Restore initial values",
    equalPriority: "When two lighting requests overlap", priorityHelp: "Higher priority wins. This setting only resolves ties.",
    tieLabel: "Which request wins at the same priority?",
    tieChoices: { newest: "Newest request", oldest: "Oldest request", lexical: "Identifier order" },
    tieExample: { newest: "If two requests have priority 60, the most recently activated one wins.", oldest: "If two requests have priority 60, the first one activated wins.", lexical: "Ties use the stable order of request identifiers." },
    manualGroup: "Manual control", manualLabel: "What happens when someone changes a light manually?",
    manualChoices: { service_only: "Only through an explicit manual action", respect: "Respect detected manual changes", temporary: "Respect detected changes for 15 minutes" },
    manualExplain: { service_only: "Direct light changes do not create a manual request. Use the explicit manual control action.", respect: "A detected change can create a persistent manual request.", temporary: "A detected change can create a manual request that expires after 15 minutes." },
    releaseDetectedManualOnMode: "Release detected manual control when activating a mode",
    releaseDetectedManualOnModeHelp: "When a lighting mode is activated, Smart LED Manager will release detected manual control for the lights included in that mode.",
    detectionLimit: "Detection relies on state changes and context reported by Home Assistant. Attribution can vary by device or integration.",
    network: "Network protection (advanced)", interval: "Minimum interval between commands per light (seconds)",
    intervalHelp: "Initial value 0.75 s. It affects effect frequency and response time.",
    invalid_command_interval: "Enter 0.10 to 10 seconds in increments of 0.05.",
    invalid_sidebar_preference: "Select whether the panel appears in the sidebar.",
    invalid_engine_preference: "Choose valid tie-break and manual control options.",
    recoveryTitle: "Automatic recovery", recoveryIntro: "If a light loses its connection, Smart LED Manager keeps evaluating modes, rules, and notices. It applies the lighting that is current when the light returns.",
    recoveryResync: "Recover on reconnect", recoveryResyncHelp: "Reapply the current intent when the light becomes available again.",
    recoveryProfile: "Recovery profile", recoveryProfiles: { basic: "Basic · fewer retries", balanced: "Balanced (recommended)", persistent: "Persistent · more retries", custom: "Custom" },
    recoveryHints: { basic: "Uses fewer retries for stable installations.", balanced: "Keeps the C.2.6 recovery timing.", persistent: "Extends recovery for longer send failures.", custom: "Adjust the limits while keeping network protection." },
    recoveryAttempts: "Additional attempts", recoveryInitial: "Initial wait (s)", recoveryMax: "Maximum wait (s)",
    recoveryZero: "Zero disables retries after a failed send. The initial send still runs.",
    recoveryCount: "Additional retries per failure", recoveryTime: "Total scheduled wait",
    recoverySchedule: "Waits between attempts", recoveryNoRetries: "No additional retries.",
    recoveryWaitHelp: "Excludes service latency, transitions, verification, and command rate limiting.",
    verificationTitle: "State verification", verificationToggle: "Check the light's response",
    verificationHelp: "Compare the state reported by Home Assistant with the requested lighting.",
    verificationWindow: "Additional confirmation time (seconds)",
    verificationWindowHelp: "The wait accounts for the transition. Verification does not check every animation frame.",
    verificationLimit: "Verification does not guarantee a physical response",
    verificationLimitHelp: "Some devices report estimated or cached states. Verification does not poll lights.",
    invalid_recovery_profile: "Choose a valid recovery profile.",
    invalid_recovery_window: "Check retries and timing. The maximum wait must cover the initial wait, and confirmation must take 2 to 20 seconds.",
    recoveryReset: "Restore defaults", recoveryNoResync: "Light available · automatic resync disabled",
    recoveryDemo: "Recovery demonstration", recoveryDemoHelp: "Simulation uses the current draft. It sends no commands to lights and does not change saved settings.",
    loseLight: "Simulate disconnection", restoreLight: "Simulate reconnection", resetDemo: "Reset demonstration",
    recoveryState: { available: "Light available · example Cinema mode", lost: "Light disconnected · Reading mode is now scheduled", restored: "Light available · the current Reading mode is applied" },
    deliveryTitle: "Delivery and recovery by light", attemptsLabel: "Additional attempts", nextAttempt: "Next attempt",
    deliveryStates: { sent: "Sent (unverified)", awaiting: "Waiting for confirmation", matched: "Reported state matches (Home Assistant)", retrying: "Recovery in progress", unavailable: "Unavailable", unconfirmed: "Unconfirmed", exhausted: "Retries exhausted", blocked: "Blocked by permission, capability, or policy" },
    diagHelp: "Winning requests are the engine's desired state. A command accepted by Home Assistant does not confirm delivery to the physical light.",
    enabledRules: "Enabled rules", activeModes: "Selected modes", engineState: "Lighting system status", entryState: "Integration status",
    activeRequests: "Active lighting controls", idleRequests: "There are no active lighting controls.", perLight: "Lighting control by light", noWinners: "No current lighting control",
    maskedFor: "Temporarily overridden on", winsFor: "Currently controls", animations: "Active animations", queued: "Pending commands", latestError: "Latest error", noError: "No error recorded",
    retainedIntent: "Retained lighting intent", recovering: "Recoveries in progress", unavailableLights: "Unavailable lights",
    currentLighting: "Current control", currentPriority: "Current priority", reportedAvailability: "Availability (Home Assistant)",
    lightAvailable: "Available", manualRequested: "Requested manual control", manualDetected: "Detected manual control",
    manualCurrent: "Active", manualMasked: "Temporarily overridden", manualAbsent: "No current manual control",
    releaseManual: "Release manual control", releaseHelp: "Release this control to let Smart LED Manager decide which lighting should apply.",
    intentPreview: "Lighting intent preview", intentOff: "Lighting off",
    deliveryState: "Delivery status", retainedNow: "Current intent", pendingNow: "Pending",
    manualBusy: "Releasing manual control…", manualDone: "Manual control released",
    manualNoChange: "No current manual control", manualStatusUnknown: "Could not confirm the operation. Refresh diagnostics before taking another action.",
    manualStorage: "Could not confirm the operation. Saving the release is still pending.",
    manualChanged: "Manual control changed. Check the updated state.",
    manualNew: "The previous control was released. A new manual control is active.",
    manualConfigChanged: "The configuration changed. Refresh diagnostics.",
    manualUnavailable: "This light is not available for this operation.",
    manualRefreshFailed: "The release was confirmed, but diagnostics could not be refreshed.",
    activity: "Recent activity", emptyActivity: "No changes recorded.", noData: "Unavailable", noItems: "None", refreshDiagnostics: "Refresh",
    downloadDiagnostics: "Download diagnostics", diagnosticsFailed: "Could not read diagnostics.", downloadFailed: "Could not download diagnostics.",
    engineStates: { idle: "Idle", active: "Active", error: "Error", stopped: "Stopped" },
    issueKinds: { invalid_catalog: "Invalid mode catalog", invalid_storage: "Invalid stored requests", storage_write_failed: "Request storage write was not confirmed", send_failed: "Send to Home Assistant failed", unsupported_command: "The light does not support the command", target_unavailable: "Could not send to the light", recovery_failed: "Recovery failed" },
    nativeIntro: "Home Assistant's native settings are another way to configure this integration.",
    openNative: "Open settings in Home Assistant", nativePath: "Settings → Devices & services → Integrations → Smart LED Manager → Configure.",
    backSettings: "Back to settings",
  },
};

export function validInterval(value) {
  return Number.isFinite(value) && value >= 0.1 && value <= 10 &&
    Math.abs(value * 20 - Math.round(value * 20)) < 1e-9;
}

export function settingsMenu(t) {
  return SETTINGS_VIEWS.map((view) => `<button class="slm-row slm-link" data-settings-view="${view}">
    <strong>${view === "priorities" ? t.prioritiesMenu : t[view]}</strong>
    <small>${t[view + "Hint"]}</small><span aria-hidden="true">›</span></button>`).join("");
}

function preferenceForm({ view, t, draft, status, version, ready, canSave, saving }) {
  if (!draft) return status ? "" : `<p>${t.noData}</p>`;
  const general = view === "general";
  const networkOpen = !validInterval(draft.min_command_interval);
  const lock = saving || !ready;
  const optionRows = (labels) => Object.entries(labels);
  const controls = general ? `<label class="slm-check"><input type="checkbox" data-admin-boolean="show_sidebar" ${draft.show_sidebar ? "checked" : ""}>${t.sidebar}</label>
    <p class="slm-settings-hint">${t.nativeCenter}</p><p>${t.versionLabel} · ${esc(version)}</p>
    <div><button data-home="center" ${saving ? "disabled" : ""}>${t.openCenter}</button></div>` : `<section class="slm-settings-section">
      <h2>${t.equalPriority}</h2><p>${t.priorityHelp}</p>
      ${selectField(t.tieLabel, "tie_breaker", optionRows(t.tieChoices), draft.tie_breaker)}
      <p class="slm-settings-note">${t.tieExample[draft.tie_breaker] ?? t.noData}</p></section>
    <section class="slm-settings-section"><h2>${t.manualGroup}</h2>
      ${selectField(t.manualLabel, "manual_policy", optionRows(t.manualChoices), draft.manual_policy)}
      <p>${t.manualExplain[draft.manual_policy] ?? t.noData}</p>
      ${draft.manual_policy === "respect" ? `
        <label class="slm-check slm-manual-mode-option"><input type="checkbox" data-admin-boolean="release_detected_manual_on_mode"
          aria-describedby="slm-release-detected-manual-help" ${draft.release_detected_manual_on_mode ? "checked" : ""}><span>${t.releaseDetectedManualOnMode}</span></label>
        <p id="slm-release-detected-manual-help" class="slm-settings-hint">${t.releaseDetectedManualOnModeHelp}</p>` : ""}
      <p class="slm-settings-hint">${t.detectionLimit}</p></section>
    <details class="slm-picker" data-admin-expanded="network" ${networkOpen ? "open" : ""}>
      <summary>${t.network}</summary>
      ${numberField(t.interval, "min_command_interval", draft.min_command_interval, 'min="0.1" max="10" step="0.05" required')}
      <p class="slm-settings-hint">${t.intervalHelp}</p>
      <p data-interval-error role="alert" ${networkOpen ? "" : "hidden"}>${t.invalid_command_interval}</p></details>`;
  return `<div class="slm-form slm-settings-form"><fieldset ${lock ? "disabled" : ""}>${controls}</fieldset>
    <div class="slm-actions">${general ? "" : `<button data-reset-preferences ${lock ? "disabled" : ""}>${t.engineDefaults}</button>`}
    <button data-discard ${saving ? "disabled" : ""}>${general ? t.discardSettings : t.cancel}</button>
    <button class="primary" data-save ${canSave ? "" : "disabled"}>${saving ? t.saving : t.save}</button></div></div>`;
}

export function validRecovery(draft) {
  const inRange = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  return Boolean(draft && inRange(draft.attempts, 0, 12) && inRange(draft.initial, 2, 30) &&
    inRange(draft.max, draft.initial, 120) && inRange(draft.settle, 2, 20));
}

export function recoveryMetrics(t, draft) {
  if (!validRecovery(draft)) return `<p role="alert">${t.invalid_recovery_window}</p>`;
  const waits = Array.from({ length: draft.attempts }, (_, index) =>
    Math.min(draft.max, draft.initial * 2 ** Math.max(0, index - 1)));
  const total = waits.reduce((sum, value) => sum + value, 0);
  return `<div class="slm-recovery-metrics">
    <div><small>${t.recoveryCount}</small><strong>${draft.attempts}</strong></div>
    <div><small>${t.recoveryTime}</small><strong>${Math.floor(total / 60)} min ${total % 60} s</strong></div>
    </div><p class="slm-settings-hint">${waits.length ? `${t.recoverySchedule} · ${waits.join(" · ")} s` : t.recoveryNoRetries}</p>`;
}

function recoveryForm({ t, draft, ready, canSave, saving, recoveryState: stage }) {
  if (!draft) return "";
  const inactive = stage === "lost" || (stage === "restored" && !draft.resync);
  const color = inactive ? "#455061" : stage === "restored" ? "#ffcc80" : "#6633ff";
  const checkbox = (key, title, hint) => `<label class="slm-check"><input type="checkbox"
      data-admin-boolean="${key}" ${draft[key] ? "checked" : ""}><span><strong>${title}</strong>
      <small class="slm-settings-hint">${hint}</small></span></label>`;
  const number = (label, key, min, max) => numberField(label, key, draft[key], `min="${min}" max="${max}" step="1"`);
  return `<div class="slm-form slm-settings-form slm-recovery-form"><fieldset ${!ready || saving ? "disabled" : ""}>
    <div><h2>${t.recoveryTitle}</h2><p>${t.recoveryIntro}</p></div>
    ${checkbox("resync", t.recoveryResync, t.recoveryResyncHelp)}
    ${selectField(t.recoveryProfile, "profile", Object.entries(t.recoveryProfiles), draft.profile)}
    <div><p class="slm-settings-hint">${t.recoveryHints[draft.profile]}</p>
    ${draft.profile === "custom" ? `<div class="form-grid">${number(t.recoveryAttempts, "attempts", 0, 12)}
      ${number(t.recoveryInitial, "initial", 2, 30)}${number(t.recoveryMax, "max", 2, 120)}</div>
      <p class="slm-settings-hint">${t.recoveryZero}</p>` : ""}
    <div data-recovery-summary>${recoveryMetrics(t, draft)}</div><p class="slm-settings-hint">${t.recoveryWaitHelp}</p></div>
    <section class="slm-settings-section"><h2>${t.verificationTitle}</h2>
      ${checkbox("verify", t.verificationToggle, t.verificationHelp)}
      ${draft.verify ? `${number(t.verificationWindow, "settle", 2, 20)}<p class="slm-settings-hint">${t.verificationWindowHelp}</p>` : ""}
      <div class="slm-settings-note"><strong>${t.verificationLimit}</strong><p>${t.verificationLimitHelp}</p></div></section></fieldset>
    <div class="slm-actions"><button data-reset-preferences ${!ready || saving ? "disabled" : ""}>${t.recoveryReset}</button>
    <button data-discard ${saving ? "disabled" : ""}>${t.cancel}</button>
    <button data-save class="primary" ${canSave ? "" : "disabled"}>${saving ? t.saving : t.save}</button></div>
    <section class="slm-settings-section slm-recovery-demo">
    <h2>${t.recoveryDemo}</h2><p>${t.recoveryDemoHelp}</p>
    <div class="slm-preview slm-recovery-preview" role="status"><div class="slm-strip" style="--strip:${color};--intensity:${inactive ? ".22" : "1"}"></div>
    <span>${stage === "restored" && !draft.resync ? t.recoveryNoResync : t.recoveryState[stage]}</span></div>
    <div class="slm-actions"><button data-recovery-step="lost" ${stage === "lost" ? "disabled" : ""}>${t.loseLight}</button>
    <button class="primary" data-recovery-step="restored" ${stage === "lost" ? "" : "disabled"}>${t.restoreLight}</button>
    <button data-recovery-step="available">${t.resetDemo}</button></div></section></div>`;
}

export function manualControls(runtime, target) {
  return [`manual:${target}`, `manual:detected:${target}`].flatMap((id, index) => {
    const decision = runtime.request_decisions?.[id];
    if (decision?.winning_targets.includes(target)) return [{ index, current: true }];
    if (decision?.masked_targets.includes(target)) return [{ index, current: false }];
    return [];
  });
}

function diagnosticsForm({ t, diagnostics, diagBusy, diagError, version, friendly, locale, timeZone,
  canReleaseManual, manualFeedback }) {
  const runtime = diagnostics?.runtime;
  const options = diagnostics?.entry?.options;
  const requestsById = new Map(runtime?.requests?.map((request) => [request.request_id, request]));
  const lightingName = (id, target, record) => {
    if (target && id === `manual:${target}` && record?.source === "manual_action") return t.manualRequested;
    if (target && id === `manual:detected:${target}` && record?.source === "physical_state_change") return t.manualDetected;
    return record?.name || id || t.noWinners;
  };
  const requestName = (id) => {
    const request = requestsById.get(id);
    return lightingName(id, request?.targets?.[0], request);
  };
  const activityName = (entry) => entry.temporal_state
    ? `${entry.name} · ${t.timingStates[entry.temporal_state]}`
    : lightingName(entry.current, entry.target, entry);
  const rows = (entries) => `<dl class="slm-diagnostic-rows">${entries.map(([label, value]) =>
    `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>`;
  const listLights = (values) => values?.map(friendly).join(", ") || (values ? t.noItems : t.noData);
  const activeModes = runtime?.mode_catalog?.modes?.filter((mode) =>
    Object.values(runtime.mode_catalog.selected).includes(mode.mode_id));
  const issue = runtime?.last_error;
  const error = !runtime ? t.noData : issue ? [t.issueKinds[issue.kind] ?? t.noData, issue.target && friendly(issue.target)].filter(Boolean).join(" · ") : t.noError;
  const requests = Object.entries(runtime?.request_decisions ?? {});
  const displayTime = (value) => value ? new Date(value).toLocaleString(locale, { timeZone }) : t.noData;
  const summary = [
    [t.lights, runtime?.managed_targets?.length],
    [t.zones, diagnostics ? options?.zones?.length ?? 0 : undefined],
    [t.enabledRules, diagnostics ? (options?.rules ?? []).filter((rule) => rule.type !== "notice" && rule.enabled !== false).length : undefined],
  ];
  const cards = (runtime?.managed_targets ?? []).map((light) => {
    const winner = runtime.winners[light];
    const request = requestsById.get(winner);
    const ownedZones = (runtime.mode_catalog?.zones ?? []).filter((zone) => zone.targets.includes(light));
    const modes = ownedZones.map((zone) => activeModes?.find((mode) =>
      mode.mode_id === runtime.mode_catalog.selected[zone.zone_id])?.name).filter(Boolean);
    const manual = manualControls(runtime, light);
    const release = runtime.manual_release?.[light];
    const feedback = manualFeedback?.get(light);
    const report = runtime.delivery?.[light];
    const button = canReleaseManual && release?.applicable && manual.length > 0;
    const command = request?.command;
    const lightColor = command?.turn_on && command.color ? rgbToHex(command.color) : "#777777";
    const intensity = command?.turn_on ? (command.brightness ?? 255) / 255 : 0.3;
    const winnerName = winner ? requestName(winner) : t.noWinners;
    return `<article class="slm-diagnostic-light">
      <header><div><h3 data-diagnostic-light="${esc(light)}" tabindex="-1">${esc(friendly(light))}</h3>
        <small>${esc([light, ...ownedZones.map((zone) => zone.name)].join(" · "))}</small></div>
        <small>${esc(t.reportedAvailability)} · ${esc(runtime.unavailable_managed_targets?.includes(light) ? t.noData : t.lightAvailable)}</small></header>
      ${rows([[t.activeModes, modes.join(", ") || t.noItems], [t.currentLighting, winnerName],
        [t.currentPriority, request?.priority ?? t.noItems],
        [t.manualGroup, manual.length ? manual.map(({ index, current }) =>
          `${index ? t.manualDetected : t.manualRequested} · ${current ? t.manualCurrent : t.manualMasked}`).join(" / ") : t.manualAbsent]])}
      ${command ? `<div class="slm-diagnostic-preview"><small>${t.intentPreview}</small>
        <div class="slm-diagnostic-strip" aria-hidden="true" style="--intent-color:${lightColor};--intent-opacity:${intensity}">
          ${"<i></i>".repeat(24)}</div><span>${esc(command.turn_on ? winnerName : t.intentOff)}</span></div>` : ""}
      ${button ? `<p>${t.releaseHelp}</p><button class="primary" data-release-manual="${esc(light)}"
        aria-label="${esc(t.releaseManual)} · ${esc(friendly(light))}" ${feedback?.busy || diagBusy ? "disabled" : ""}>${feedback?.busy ? t.manualBusy : t.releaseManual}</button>` : ""}
      ${feedback?.label || release?.persistence_pending ? `<p class="message ${feedback?.error || release?.persistence_pending ? "error" : "notice"}"
        role="${feedback?.error || release?.persistence_pending ? "alert" : "status"}">${esc(t[feedback?.label] ?? t.manualStorage)}</p>` : ""}
      <h4>${t.deliveryTitle}</h4>
      ${rows([[t.deliveryState, t.deliveryStates[report?.state] ?? t.noData],
        [t.queued, runtime.pending_controller_targets?.includes(light) ? t.pendingNow : t.noItems],
        [t.retainedIntent, runtime.retained_controller_targets?.includes(light) ? t.retainedNow : t.noItems],
        ...(Number.isInteger(report?.attempts) ? [[t.attemptsLabel, report.attempts]] : []),
        ...(report?.next_at ? [[t.nextAttempt, displayTime(report.next_at)]] : [])])}
      <p class="slm-settings-hint">${t.diagHelp}</p>
    </article>`;
  });
  return `<div class="slm-form slm-settings-form" aria-busy="${diagBusy}">
    ${diagError ? `<p class="message error" role="alert">${esc(diagError)}</p>` : ""}
    <div class="slm-diagnostic-summary">${summary.map(([label, count]) =>
      `<div><strong>${count ?? t.noData}</strong><span>${label}</span></div>`).join("")}</div>
    <h2>${t.perLight}</h2>${cards.length ? cards.join("") : `<p>${t.noData}</p>`}
    <details class="slm-picker" data-admin-expanded="diagnostic-system"><summary>${t.engineState}</summary>
    <h2>${t.activeModes}</h2><p>${esc(activeModes?.map((mode) => mode.name).join(", ") || (activeModes ? t.noItems : t.noData))}</p>
    <h2>${t.entryState}</h2>${rows([[t.versionLabel, runtime?.version ?? version], [t.engineState, t.engineStates[runtime?.status] ?? t.noData],
      [t.latestError, error], [t.animations, listLights(runtime?.animation_targets)], [t.queued, listLights(runtime?.pending_controller_targets)],
      [t.retainedIntent, listLights(runtime?.retained_controller_targets)], [t.recovering, listLights(runtime?.recovery_targets)],
      [t.unavailableLights, listLights(runtime?.unavailable_managed_targets)]])}
    </details>
    <details class="slm-picker" data-admin-expanded="diagnostic-activity"><summary>${t.activeRequests} · ${t.activity}</summary>
    <h2>${t.activeRequests}</h2>${requests.length ? `<ul class="slm-diagnostic-list">${requests.map(([id, decision]) => {
      const request = requestsById.get(id);
      return `<li><strong>${esc(requestName(id))} · ${t.priority} ${esc(request?.priority ?? t.noData)}</strong>
        <small>${t.winsFor} · ${esc(listLights(decision.winning_targets))}</small>
        <small>${t.maskedFor} · ${esc(listLights(decision.masked_targets))}</small></li>`;
    }).join("")}</ul>` : `<p>${runtime ? t.idleRequests : t.noData}</p>`}
    ${runtime?.temporary?.length ? `<h2>${t.timingTitle}</h2>${rows(runtime.temporary.map((run) => [
      `${friendly(run.target)} · ${requestName(run.request_id)}`,
      `${t.timingStates[run.state]} · ${t.timeRemaining(run.remaining)} · ${t.timingDeadline} ${displayTime(run.deadline)}`,
    ]))}` : ""}
    <h2>${t.activity}</h2>
      ${runtime?.history?.length ? `<ol class="slm-diagnostic-list">${[...runtime.history].reverse().map((entry) =>
        `<li><time datetime="${esc(entry.timestamp)}">${esc(displayTime(entry.timestamp))}</time><span>${esc(friendly(entry.target))} · ${esc(activityName(entry))}</span></li>`).join("")}</ol>` : `<p>${runtime ? t.emptyActivity : t.noData}</p>`}
    </details>
    ${runtime?.captured_at ? `<p role="status" class="slm-settings-hint">${esc(displayTime(runtime.captured_at))}</p>` : ""}
    <div class="slm-actions"><button data-refresh-diagnostics ${diagBusy ? "disabled" : ""}>${t.refreshDiagnostics}</button>
    <button class="primary" data-download-diagnostics ${diagBusy ? "disabled" : ""}>${t.downloadDiagnostics}</button></div></div>`;
}

export function renderSettings(details) {
  const { view, t } = details;
  if (view === "recovery") return recoveryForm(details);
  if (PREFERENCE_VIEWS.includes(view)) return preferenceForm(details);
  if (view === "diagnostics") return diagnosticsForm(details);
  return `<div class="slm-form slm-settings-form"><p>${t.nativeIntro}</p><p class="slm-settings-note">${t.nativePath}</p>
    <div class="slm-actions"><button data-back="native-footer">${t.backSettings}</button>
    <a class="slm-native-action" href="/config/integrations/integration/smart_led_manager">${t.openNative}</a></div></div>`;
}

export const SETTINGS_STYLES = `
  .slm-settings-form h2{font-size:18px;margin:16px 0 8px}
  .slm-settings-form p{margin:8px 0;line-height:1.45}
  .slm-settings-section{border-block-start:1px solid var(--divider-color)}
  .slm-settings-note{border-inline-start:3px solid var(--primary-color);border-radius:6px;background:var(--secondary-background-color);padding:10px 12px;margin-block:12px}
  .slm-settings-hint{color:var(--secondary-text-color)}
  .slm-settings-form .slm-picker label{margin-top:12px}
  .slm-settings-form [role=alert]{color:var(--error-color,#b91c1c)}
  .slm-settings-form [data-reset-preferences]{margin-inline-end:auto}
  .slm-settings-form .slm-manual-mode-option{align-items:flex-start;min-width:0}
  .slm-manual-mode-option input[type=checkbox]{flex:none;margin:0}
  .slm-manual-mode-option span{min-width:0;overflow-wrap:anywhere}
  .slm-recovery-form label.slm-check{align-items:flex-start;gap:10px}
  .slm-recovery-form .slm-check input[type=checkbox]{flex:none;margin:0}
  .slm-recovery-preview{grid-template-rows:1fr auto auto 1fr;gap:10px;color:#f2f5fb;text-align:center;padding:14px}
  .slm-recovery-preview .slm-strip{grid-row:2}.slm-recovery-preview span{grid-row:3}
  .slm-recovery-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .slm-recovery-metrics div{border:1px solid var(--divider-color);border-radius:9px;padding:10px;overflow-wrap:anywhere}
  .slm-recovery-metrics strong,.slm-settings-form .slm-check small{display:block;margin-top:4px}
  .slm-recovery-metrics strong{font-size:1.25em}
  .slm-recovery-metrics small{color:var(--secondary-text-color)}
  .slm-recovery-demo{margin-top:16px}
  .slm-diagnostic-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:14px 0}
  .slm-diagnostic-summary div,.slm-diagnostic-list li,.slm-diagnostic-rows div{border:1px solid var(--divider-color);border-radius:9px;padding:10px;overflow-wrap:anywhere}
  .slm-diagnostic-summary strong,.slm-diagnostic-summary span,.slm-diagnostic-list :is(small,span){display:block}
  .slm-diagnostic-summary span,.slm-diagnostic-list small{color:var(--secondary-text-color)}
  .slm-diagnostic-rows,.slm-diagnostic-list{display:grid;gap:6px;padding:0;margin:8px 0}
  .slm-diagnostic-list li{list-style:none}
  .slm-diagnostic-rows div{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:10px}
  .slm-diagnostic-rows dd{margin:0;text-align:end}
  .slm-diagnostic-light{border:1px solid var(--divider-color);border-radius:16px;padding:clamp(12px,2vw,22px);margin:0 0 12px}
  .slm-diagnostic-light header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;overflow-wrap:anywhere}
  .slm-diagnostic-light h3,.slm-diagnostic-light h4{font-size:1em;margin:0 0 4px}
  .slm-diagnostic-light h4{margin-top:16px}
  .slm-diagnostic-light small,.slm-diagnostic-light dt{color:var(--secondary-text-color)}
  .slm-diagnostic-light .slm-diagnostic-rows{gap:0}
  .slm-diagnostic-light .slm-diagnostic-rows div{border:0;border-block-end:1px solid var(--divider-color);border-radius:0;padding:8px 0}
  .slm-diagnostic-light dd{font-weight:600}
  .slm-diagnostic-light button{min-height:44px}
  .slm-diagnostic-light .message{color:var(--primary-text-color);border-inline-start:3px solid}
  .slm-diagnostic-light .message.error{border-inline-start-color:var(--error-color)}
  .slm-diagnostic-light .message.notice{border-inline-start-color:var(--success-color)}
  .slm-diagnostic-light h3:focus-visible{outline:2px solid var(--primary-color);outline-offset:3px}
  .slm-diagnostic-preview{background:#202124;color:#f2f5fb;border-radius:10px;padding:14px;display:grid;gap:12px}
  .slm-diagnostic-preview small{color:#d6d7da}
  .slm-diagnostic-strip{background:#343434;border-radius:7px;display:grid;grid-template-columns:repeat(24,minmax(0,1fr));gap:clamp(2px,.4vw,5px);padding:9px}
  .slm-diagnostic-strip i{height:12px;border-radius:2px;background:var(--intent-color);opacity:var(--intent-opacity)}
  .slm-native-action{border:1px solid var(--divider-color);border-radius:8px;display:inline-flex;align-items:center;padding:8px 12px;color:var(--primary-text-color);text-decoration:none;text-align:center}
  .slm-native-action:hover,.slm-native-action:focus-visible{outline:2px solid var(--primary-color)}
  @media(max-width:520px){.slm-settings-form [data-reset-preferences]{flex-basis:100%;margin:0}.slm-diagnostic-rows div{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
