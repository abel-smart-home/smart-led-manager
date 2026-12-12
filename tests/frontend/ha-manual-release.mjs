import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { reportFailure, waitFor } from "./ha-browser-session.mjs";

// Uses the same installed Core and native frontend as the other browser checks.
export async function checkManualRelease({ api, run, send, ws, applied, mutate, openSettings, a, b, c, mode, output }) {
  const evidence = join(output, "d441-b3");
  await mkdir(evidence, { recursive: true });
  const act = (action, data) => api(`/api/services/smart_led_manager/${action}`, data);
  const state = async () => (await ws("admin/diagnostics")).runtime;
  const manual = (targets, color = [150, 55, 215]) => act("set_manual_override", {
    enabled: true, targets, priority: 75, rgb_color: color, brightness: 180,
  });
  const release = `[data-release-manual="${a}"]`;
  const card = `[data-diagnostic-light="${a}"]`;
  const manualId = `manual:${a}`;
  const detectedId = `manual:detected:${a}`;
  const display = (selector) => waitFor(() => run(`!!pick(${JSON.stringify(selector)})`), selector);
  const click = (selector) => run(`click(${JSON.stringify(selector)})`);
  const report = [];
  const preferences = (await ws("admin/get")).admin.preferences;
  const modeId = `smart_led_manager:mode:${mode.mode_id}`;
  const controlForB = (runtime) => runtime.requests.find((item) => item.request_id === `manual:${b}`);

  async function settings(values) {
    const { applied_revision: revision } = await applied();
    const response = await ws("admin/mutate", {
      revision, kind: "priorities", operation: "save", item: values,
    });
    await applied(response.revision);
  }
  async function refresh() {
    const before = await run("panel()._diagnostics.runtime.captured_at");
    await click("[data-refresh-diagnostics]");
    await waitFor(() => run(`!!pick('[data-refresh-diagnostics]:enabled') &&
      panel()._diagnostics.runtime.captured_at !== ${JSON.stringify(before)}`), "fresh diagnostics");
  }
  async function capture(name, focus, proof) {
    await run("document.fonts.ready.then(() => true)");
    assert.ok(await run(`(() => {
      const heading = pick(${JSON.stringify(focus)});
      heading.scrollIntoView({block:'start'});
      if (!${Boolean(proof)}) return true;
      const element = heading.closest('article').querySelector(${JSON.stringify(proof ?? "")});
      if (element.matches('.message') && getComputedStyle(element).color !== getComputedStyle(heading).color) {
        throw Error('Diagnostic feedback must use the theme text color');
      }
      const visible = () => {
        const rect = element.getBoundingClientRect();
        return rect.top >= 0 && rect.bottom <= window.innerHeight;
      };
      if (!visible()) element.scrollIntoView({block:'center'});
      return visible();
    })()`), `Expected control or result visible in ${name}`);
    const layout = await run(`(() => {
      const main = pick('main');
      const right = main.getBoundingClientRect().right;
      const overflow = main.scrollWidth > main.clientWidth + 1;
      return {overflow, viewport: innerWidth, panel: main.clientWidth, scroll: main.scrollWidth,
        elements: overflow ? [...main.querySelectorAll('*')].filter((element) => element.getBoundingClientRect().right > right + 1)
          .slice(0, 12).map((element) => element.tagName + '.' + element.getAttribute('class')) : []};
    })()`);
    assert.ok(!layout.overflow, `${name} horizontal layout: ${JSON.stringify(layout)}`);
    const screenshot = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
    await writeFile(join(evidence, name + ".png"), Buffer.from(screenshot.data, "base64"));
  }
  async function confirmed() {
    try {
      await waitFor(() => run(`!pick(${JSON.stringify(release)}) &&
        pick(${JSON.stringify(card)})?.closest('article').textContent.includes('liberado correctamente')`), "confirmed manual release");
    } catch (error) {
      await reportFailure(error, "Manual release diagnostics", async () => {
        const current = await state();
        const visible = await run(`({ busy: panel()._diagBusy, feedback: panel()._manualFeedback.get(${JSON.stringify(a)}),
          activeElement: panel().shadowRoot.activeElement?.tagName,
          button: pick(${JSON.stringify(release)})?.textContent.trim() })`);
        return { winner: current.winners[a], visible };
      });
    }
  }
  async function advanceKeyboard() {
    await send("Page.bringToFront");
    assert.ok(await run(`(() => {
      const button = pick(${JSON.stringify(release)});
      button.focus();
      return panel().shadowRoot.activeElement === button;
    })()`), "The individual release button accepts focus");
    const space = { key: " ", code: "Space", windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32 };
    await send("Input.dispatchKeyEvent", { type: "keyDown", ...space, text: " ", unmodifiedText: " " });
    await send("Input.dispatchKeyEvent", { type: "keyUp", ...space });
    await confirmed();
    assert.equal(await run("panel().shadowRoot.activeElement?.dataset.diagnosticLight"), a);
  }

  await settings({ ...preferences, manual_policy: "service_only" });
  // The preceding B.2 native actions deliberately leave requests in the engine.
  // Remove those exact fixtures before establishing the initial winner for B.3.
  for (const context of ["script", "automation"]) {
    for (const action of ["activate", "notify", "set_scene"]) {
      await act("cancel", { request_id: `slm_b2_${context}_${action}` });
    }
  }
  await act("set_manual_override", { enabled: false, targets: [a] });
  await act("activate_mode", { mode_id: mode.mode_id });
  assert.equal((await state()).winners[a], modeId, "B.3 starts with the chosen mode as current intent");
  await manual([b]);
  const untouched = controlForB(await state());
  assert.ok(untouched);
  const third = await api("/api/states/" + c);
  for (const [device, width, height] of [["desktop", 1280, 900], ["mobile", 390, 844]]) {
    for (const theme of ["light", "dark"]) {
      const suffix = `${device}-${theme}`;
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
      await manual([a]);
      await openSettings("diagnostics");
      await display(release + ":enabled");
      assert.equal((await state()).winners[a], manualId);
      await capture(`ref-01-${suffix}`, card, "[data-release-manual]");
      await advanceKeyboard();
      const base = await state();
      assert.equal(base.winners[a], modeId);
      assert.deepEqual(controlForB(base), untouched);
      assert.ok(!base.request_decisions[manualId]);
      await capture(`ref-02-${suffix}`, card, "[role=status]");

      await manual([a]);
      const noticeId = `b3-priority-${suffix}`;
      await act("notify", { request_id: noticeId, name: "Aviso de seguridad", targets: [a],
        priority: 90, duration: 90, rgb_color: [255, 32, 24] });
      const masking = await state();
      assert.equal(masking.winners[a], noticeId);
      const deadline = masking.requests.find(({ request_id }) => request_id === noticeId).expires_at;
      await refresh();
      await display(release + ":enabled");
      assert.ok(await run(`!pick(${JSON.stringify(card)}).closest('article').textContent.includes('liberado correctamente')`),
        "a new manual does not reuse the confirmation of an earlier release");
      await capture(`ref-03-${suffix}`, card, "[data-release-manual]");
      await click(release);
      await confirmed();
      const stillMasked = await state();
      assert.equal(stillMasked.winners[a], noticeId);
      assert.equal(stillMasked.requests.find(({ request_id }) => request_id === noticeId).expires_at, deadline);
      await act("cancel", { request_id: noticeId });
      assert.equal((await state()).winners[a], modeId);

      await manual([a]);
      await refresh();
      await display(release + ":enabled");
      // A real competing action changes the revision after the tab has read it.
      await manual([a], [170, 68, 200]);
      await click(release);
      await waitFor(() => run(`pick(${JSON.stringify(card)})?.closest('article')
        .querySelector('[role=alert]')?.textContent.includes('control manual cambió')`),
      "the backend rejects the obsolete release and refreshes the surviving manual");
      assert.equal((await state()).winners[a], manualId);
      await capture(`ref-12-${suffix}`, card, "[role=alert]");
      await click(release);
      await confirmed();
      report.push({ device, theme, width, height, winner: base.winners[a], notice_deadline: deadline, conflict_preserved_manual: true });
    }
  }
  assert.deepEqual(controlForB(await state()), untouched);
  assert.deepEqual(await api("/api/states/" + c), third);
  const saved = await mutate("create", { rule: {
    type: "notice", name: "Aviso de prueba B.3", targets: [a], rgb_color: [255, 70, 20],
    priority: 90, duration: 9, temporary_policy: "resume", max_wait: 60,
  } });
  await openSettings("diagnostics");
  // A matching definition uses the D.2 clock. Release the manual and let the
  // saved notice finish through that clock, with its original absolute deadline.
  await manual([a]);
  await act("run_notice", { notice_id: saved.id });
  const beforeSaved = await state();
  const savedId = beforeSaved.winners[a];
  assert.equal(savedId, `smart_led_manager:notice:${saved.id}`);
  const savedDeadline = beforeSaved.temporary.find((item) => item.request_id === savedId).deadline;
  await refresh();
  await click(release);
  await confirmed();
  const afterSaved = (await state()).temporary.find((item) => item.request_id === savedId);
  assert.equal(afterSaved.deadline, savedDeadline);
  assert.ok(afterSaved.remaining <= 9);
  await waitFor(async () => (await state()).winners[a] === modeId, "the saved notice expires naturally");
  await mutate("delete", { rule_id: saved.id });
  await settings({ ...preferences, manual_policy: "respect" });
  const current = await api("/api/states/" + a);
  await api("/api/states/" + a, { state: "on", attributes: {
    ...current.attributes, brightness: current.attributes.brightness === 93 ? 94 : 93,
  } });
  await waitFor(async () => (await state()).request_decisions[detectedId], "a detected external state change");
  await openSettings("diagnostics");
  await click(release);
  await confirmed();
  assert.ok(!(await state()).request_decisions[detectedId]);
  await manual([a]);
  const changed = await api("/api/states/" + a);
  await api("/api/states/" + a, { state: "on", attributes: {
    ...changed.attributes, brightness: changed.attributes.brightness === 91 ? 92 : 91,
  } });
  await waitFor(async () => {
    const decisions = (await state()).request_decisions;
    return decisions[detectedId] && decisions[manualId];
  }, "both active manual origins");
  await refresh();
  await capture("both-origins-desktop-or-mobile", release);
  await click(release);
  await confirmed();
  assert.ok(!(await state()).request_decisions[detectedId] && !(await state()).request_decisions[manualId]);
  await act("set_manual_override", { enabled: false, targets: [b] });
  await settings(preferences);
  const afterReload = await state();
  assert.ok(!afterReload.request_decisions[manualId] && !afterReload.request_decisions[detectedId]);
  assert.equal(afterReload.winners[a], modeId);

  // Both manual origins must be historical winners, even when the off mode
  // would otherwise win a tie against the detected manual.
  await settings({ ...preferences, manual_policy: "respect" });
  await act("deactivate_mode", { mode_id: mode.mode_id });
  await manual([a]);
  await act("set_manual_override", { enabled: false, targets: [a] });
  const beforeExternal = await api("/api/states/" + a);
  await api("/api/states/" + a, { state: "on", attributes: {
    ...beforeExternal.attributes, brightness: beforeExternal.attributes.brightness === 95 ? 96 : 95,
  } });
  await waitFor(async () => (await state()).winners[a] === detectedId, "the detected manual becomes a historical winner");
  const customNotices = [
    ["b3-audit-requested-name", "Manual override", 94],
    ["b3-audit-detected-name", "Detected manual control", 95],
  ];
  for (const [request_id, name, priority] of customNotices) {
    await act("notify", { request_id, name, priority, targets: [a], duration: 120, rgb_color: [120, 65, 215] });
  }
  const historicalEntries = (await state()).history.filter((event) => event.target === a);
  const rawHistory = [
    [manualId, "manual_action", `Manual override ${a}`],
    [detectedId, "physical_state_change", `Detected manual control ${a}`],
    ...customNotices.map(([id, name]) => [id, "action:notify", name]),
  ];
  for (const [id, source, name] of rawHistory) {
    assert.ok(historicalEntries.some((entry) => entry.current === id && entry.source === source && entry.name === name),
      `Raw diagnostics retain ${id}, its origin and name`);
  }
  await openSettings("diagnostics");
  const activity = "[data-admin-expanded=diagnostic-activity]";
  await run(`pick(${JSON.stringify(activity)}).open = true`);
  const activityLabels = await run(`[...pick(${JSON.stringify(activity + " ol")}).querySelectorAll("li span")]
    .map((row) => row.textContent.split(" · ").at(-1))`);
  for (const label of ["Control manual solicitado", "Control manual detectado", ...customNotices.map(([, name]) => name)]) {
    assert.ok(activityLabels.includes(label), `Recent activity shows ${label}`);
  }
  for (const [device, theme, width, height] of [["escritorio", "light", 1280, 900], ["movil", "dark", 390, 844]]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
    await waitFor(() => run(`(() => {
      const drawer = deepFind('home-assistant-main')?.shadowRoot.querySelector('ha-drawer');
      if (!drawer) return false;
      return ${device === "movil"} ? drawer.type === 'modal' && pick('main').clientWidth >= innerWidth - 32
        : drawer.type !== 'modal';
    })()`), "native sidebar completes its responsive layout");
    await capture(`actividad-reciente-${device}`, activity + " > h2:last-of-type");
  }
  for (const [request_id] of customNotices) await act("cancel", { request_id });
  await act("set_manual_override", { enabled: false, targets: [a] });
  await act("activate_mode", { mode_id: mode.mode_id });
  await settings(preferences);

  await writeFile(join(evidence, "browser-results.json"), JSON.stringify({
    core: "2026.11.3", dimensions: report, managed_lights: [a, b], outside_allowlist: c,
    detected_manual: true, simultaneous_origins: true, unrelated_manual_unchanged: true,
    saved_notice_kept_deadline_and_expired_naturally: true,
    release_persisted_after_configuration_reload: true, physical: false,
    recent_activity: { language: "es", raw_history: rawHistory, displayed_labels: activityLabels },
  }, null, 2) + "\n");
  console.log("B.3: authenticated diagnostics, keyboard and focus, both manual origins, retained priority notice and isolated lights");
}
