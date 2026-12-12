import { escapeHtml as esc, selectField } from "./rule-controls.mjs";
import { brightnessPercent, rgbToHex } from "./visual-editor-model.mjs";

const waits = [60, 300, 900, 1800, 3600];
const decimal = (value) => Number(value.toFixed(3));
const durationOf = (rule) => rule.duration === undefined ? 5 : rule.duration;

export const TIMING_TEXT = {
  es: {
    noticeBehavior: "Comportamiento del aviso", eventBehavior: "Comportamiento temporal",
    timingQuestion: "Si otra iluminación tiene mayor prioridad, ¿qué debe hacer este aviso?",
    eventTimingQuestion: "Si otra iluminación tiene mayor prioridad, ¿qué debe hacer esta regla?",
    realTime: "Continuar contando el tiempo",
    realTimeHelp: "Termina aunque no haya podido mostrarse por completo. Comportamiento actual.",
    resumeTime: "Pausar y continuar después",
    resumeTimeHelp: "Cada luz conserva su tiempo restante cuando otra iluminación tiene prioridad.",
    extraWait: "Tiempo máximo adicional de espera",
    waitOptions: ["1 minuto", "5 minutos (recomendado)", "15 minutos", "30 minutos", "60 minutos"],
    pauseOffline: "Pausar también si la luz no está disponible",
    pauseOfflineHelp: "Solo cuando Home Assistant reporta que no está disponible.",
    timeSummary: (duration, limit, resume) => resume
      ? `Cada luz conserva hasta ${duration} s de tiempo lógico efectivo. El aviso caduca como máximo ${limit} s después de activarse.`
      : `El aviso vence ${duration} s después de activarse, incluso si está interrumpido o la luz no responde.`,
    noticeSimIntro: "La simulación no controla luces reales. Dos destinos de ejemplo: Sala y Cocina. El aviso superior afecta únicamente a Sala.",
    noticeSimHelp: "La simulación utiliza el borrador y un reloj manual. No confirma la respuesta física.",
    noticeSimEnded: "La ejecución terminó. Ningún aviso vencido se reproduce al reconectar.",
    noticeSimControls: ["Simular aviso", "Avanzar 1 s", "Interrumpir Sala", "Desconectar Cocina", "Avanzar hasta caducidad", "Detener simulación"],
    noticeSimResume: "Finalizar interrupción", noticeSimReconnect: "Reconectar Cocina",
    noticeSimTargets: ["Sala", "Cocina"], noticeSimElapsed: "Tiempo transcurrido", noticeSimLimit: "Límite absoluto",
    timingStates: {ready:"Listo", idle:"Sin ejecución", active:"Activo lógico", paused:"Pausado", unavailable:"No disponible", masked:"Enmascarado", requested:"Aviso solicitado", higher:"Aviso superior (rojo)", habitual:"Iluminación habitual", finished:"Aviso finalizado", expired:"Caducado", cancelled:"Cancelado"},
    timingTitle: "Ejecuciones temporales por luz", timingDeadline: "Caducidad absoluta",
    timeRemaining: (seconds) => `${seconds} s restantes`,
  },
  en: {
    noticeBehavior: "Notice behavior", eventBehavior: "Temporary request behavior",
    timingQuestion: "What should this notice do when other lighting has a higher priority?",
    eventTimingQuestion: "What should this rule do when other lighting has a higher priority?",
    realTime: "Keep counting time",
    realTimeHelp: "The notice ends even if it could not be shown in full. Current behavior.",
    resumeTime: "Pause and resume later",
    resumeTimeHelp: "Each light keeps its remaining time while other lighting takes priority.",
    extraWait: "Maximum additional wait",
    waitOptions: ["1 minute", "5 minutes (recommended)", "15 minutes", "30 minutes", "60 minutes"],
    pauseOffline: "Also pause if the light is unavailable",
    pauseOfflineHelp: "Only when Home Assistant reports the light as unavailable.",
    timeSummary: (duration, limit, resume) => resume
      ? `Each light keeps up to ${duration} s of logical runtime. The notice expires at most ${limit} s after activation.`
      : `The notice expires ${duration} s after activation, even when interrupted or the light does not respond.`,
    noticeSimIntro: "The simulation does not control real lights. The example uses Living room and Kitchen. A higher notice affects only Living room.",
    noticeSimHelp: "The simulation uses the draft and a manual clock. It does not confirm a physical response.",
    noticeSimEnded: "The run ended. Expired notices stay finished when a light reconnects.",
    noticeSimControls: ["Simulate notice", "Advance 1 s", "Interrupt Living room", "Disconnect Kitchen", "Advance to expiry", "Stop simulation"],
    noticeSimResume: "End interruption", noticeSimReconnect: "Reconnect Kitchen",
    noticeSimTargets: ["Living room", "Kitchen"], noticeSimElapsed: "Elapsed time", noticeSimLimit:"Absolute limit",
    timingStates: {ready:"Ready", idle:"No active run", active:"Logical winner", paused:"Paused", unavailable:"Unavailable", masked:"Masked", requested:"Notice requested", higher:"Higher notice (red)", habitual:"Usual lighting", finished:"Notice finished", expired:"Expired", cancelled:"Cancelled"},
    timingTitle: "Temporary runs by light", timingDeadline: "Absolute expiry",
    timeRemaining: (seconds) => `${seconds} s remaining`,
  },
};

export function validTiming(rule) {
  const duration = durationOf(rule);
  const policy = rule.temporary_policy ?? "real_time";
  return ["real_time", "resume"].includes(policy)
    && Number.isFinite(duration) && duration >= 0.1 && duration <= 86400
    && (rule.temporary_policy !== "resume" ||
      (waits.includes(rule.max_wait ?? 300) && typeof (rule.pause_unavailable ?? false) === "boolean"));
}

function limitOf(rule) {
  return durationOf(rule) + (rule.temporary_policy === "resume" ? rule.max_wait ?? 300 : 0);
}

export function timingSummary(rule, t) {
  return validTiming(rule) ? t.timeSummary(durationOf(rule), decimal(limitOf(rule)), rule.temporary_policy === "resume") : "";
}

export function timingControls(rule, t) {
  const notice = rule.type === "notice";
  const resume = rule.temporary_policy === "resume";
  const options = [
    ["real_time", t.realTime, t.realTimeHelp, !resume],
    ["resume", t.resumeTime, t.resumeTimeHelp, resume],
  ];
  return `<section class="card slm-timing">
    <h3>${notice ? t.noticeBehavior : t.eventBehavior}</h3>
    <div role="group" aria-labelledby="slm-timing-choice">
      <p id="slm-timing-choice">${notice ? t.timingQuestion : t.eventTimingQuestion}</p>
      ${options.map(([value, title, help, checked]) => `
        <label class="check slm-timing-check"><input type="radio" name="temporary_policy"
          data-temporal-policy="${value}" ${checked ? "checked" : ""}>
          <span><strong>${title}</strong><small class="muted">${help}</small></span></label>`).join("")}
    </div>
    ${resume ? `${selectField(t.extraWait, "max_wait", waits.map((value, i) => [value, t.waitOptions[i]]), rule.max_wait ?? 300)}
      <label class="check slm-timing-check"><input type="checkbox" data-boolean="pause_unavailable" ${rule.pause_unavailable ? "checked" : ""}>
        <span><strong>${t.pauseOffline}</strong><small class="muted">${t.pauseOfflineHelp}</small></span></label>` : ""}
    <p class="slm-settings-note" data-timing-summary>${esc(timingSummary(rule, t))}</p>
  </section>`;
}

export function simulateTiming(run, action, rule) {
  if (action === "stop") return null;
  if (action === "start") {
    if (!validTiming(rule)) return null;
    return { elapsed: 0, limit: limitOf(rule), remaining: [durationOf(rule), durationOf(rule)], interrupted: false, offline: false };
  }
  if (!run || run.remaining.every((seconds) => seconds <= 0)) return run;
  if (action === "interrupt") return { ...run, interrupted: !run.interrupted };
  if (action === "offline") return { ...run, offline: !run.offline };
  const elapsed = action === "expire" ? run.limit : Math.min(run.elapsed + 1, run.limit);
  const change = elapsed - run.elapsed;
  const paused = rule.temporary_policy === "resume"
    ? [run.interrupted, run.offline && rule.pause_unavailable]
    : [false, false];
  const remaining = run.remaining.map((seconds, i) =>
    elapsed >= run.limit ? 0 : paused[i] ? seconds : Math.max(0, seconds - change));
  return { ...run, elapsed, remaining };
}

export function timingPreview(run, rule, t, canRun) {
  const active = run?.remaining.some((seconds) => seconds > 0);
  const actions = ["start", "advance", "interrupt", "offline", "expire", "stop"];
  return `<p class="muted">${t.noticeSimIntro}</p><div class="slm-timing-targets">
    ${t.noticeSimTargets.map((target, index) => {
      const offline = index === 1 && run?.offline, masked = index === 0 && run?.interrupted;
      const left = run?.remaining[index] ?? 0;
      const requested = run && left > 0 && !offline && !masked;
      const paused = rule.temporary_policy === "resume" && (masked || (offline && rule.pause_unavailable));
      const state = !run ? "ready" : offline ? "unavailable" : masked ? "higher" : requested ? "requested" : "habitual";
      const color = offline ? "#555" : masked ? "#dc4040" : requested ? rgbToHex(rule.rgb_color) : "#3975e5";
      const motion = requested && ["pulse", "blink"].includes(rule.animation) ? "preview-" + rule.animation : "";
      return `<div><strong>${target}</strong><div class="template-strip slm-timing-strip">
        <span class="${motion}" style="--strip:${color};--preview-intensity:${requested ? brightnessPercent(rule.brightness ?? 255) / 100 : 1};--period:${rule.period ?? 1}s"></span>
        <div>${t.timingStates[state]}</div></div>
        <p class="muted" data-time-target="${index}">${!run ? t.timingStates.idle : left <= 0 ? t.timingStates.finished :
          `${t.timingStates[paused ? "paused" : "active"]} · ${t.timeRemaining(decimal(left))}`}</p></div>`;
    }).join("")}
    </div><div class="slm-timing-metrics"><div>${t.noticeSimElapsed}<strong>${decimal(run?.elapsed ?? 0)} s</strong></div>
    <div>${t.noticeSimLimit}<strong>${validTiming(rule) ? decimal(limitOf(rule)) : 0} s</strong></div></div>
    <div class="slm-timing-actions">${actions.map((action, i) => `<button data-timing-action="${action}"
      ${action === "start" ? (!validTiming(rule) ? "disabled" : "") :
        (action === "stop" ? !run : !active) ? "disabled" : ""}>
      ${i === 2 && run?.interrupted ? t.noticeSimResume : i === 3 && run?.offline ? t.noticeSimReconnect : t.noticeSimControls[i]}</button>`).join("")}</div>
    <p class="muted" role="status">${run && !active ? t.noticeSimEnded : t.noticeSimHelp}</p>
    ${canRun ? `<button data-run-notice="${esc(rule.id)}">${t.physicalRun}</button>` : ""}`;
}

export const TIMING_STYLES = `
  .slm-timing .slm-timing-check{display:flex;align-items:flex-start;gap:8px;margin-block:12px}
  .slm-timing-check input{flex:none}.slm-timing-check small{display:block;margin-top:3px}
  .slm-timing-targets,.slm-timing-metrics,.slm-timing-actions{display:grid;gap:10px}
  .slm-timing-targets,.slm-timing-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}
  .slm-timing-metrics div{border:1px solid var(--divider-color);border-radius:8px;padding:12px}
  .slm-timing-metrics strong{display:block;font-size:1.25em}
  .slm-timing-actions{grid-template-columns:repeat(6,minmax(0,1fr));margin-top:12px}
  .slm-timing-targets .slm-timing-strip{height:110px;grid-template-rows:1fr auto 1fr;gap:8px}
  .slm-timing-strip span{grid-row:2}.slm-timing-strip div{grid-row:3;color:#f2f5fb}
  @media(max-width:660px){.slm-timing-targets{grid-template-columns:1fr}.slm-timing-actions{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
