"""Generate sibling probes, leaving the shipped regression byte-for-byte intact."""
from pathlib import Path

root = Path("tests/frontend")


def replace_once(text, old, new):
    assert text.count(old) == 1, old
    return text.replace(old, new)


native = (root / "ha-browser-session.mjs").read_text(encoding="utf-8")
begin = native.index("  const lights = await prepare(api);")
end = native.index("  await withChromium(", begin)
native = native[:begin] + native[end:]
native = replace_once(native, "withPanelBrowser", "withNativeBrowser")
native = replace_once(native, "origin, prepare, onEvent", "origin, onEvent")
native = replace_once(native, '"/smart-led-manager-editor"', '"/config/dashboard"')
native = replace_once(native, "typeof pick === 'function' && !!pick('.slm-tile')",
                      "Boolean(deepFind('home-assistant')?.hass?.user)")
native = replace_once(native, 'const entryId = await run("panel()._entryId");', "")
native = replace_once(native, "run, send, entryId, panelUrl, profile", "run, send, panelUrl, profile")
(root / "ci-r1-native-session.generated.mjs").write_text(native, encoding="utf-8")

up = (root / "ha-upgrade.mjs").read_text(encoding="utf-8")
up = replace_once(up, 'import { withCiTrace } from "./ha-ci-trace.mjs";',
                  'import { withCiTrace } from "./ha-ci-trace.mjs";\nimport { coreVersion, observer } from "./ci-r1-observe.mjs";')
up = replace_once(up, 'const image = "ghcr.io/home-assistant/home-assistant:2026.11.3";',
                  'const image = `ghcr.io/home-assistant/home-assistant:${coreVersion}`;')
up = replace_once(up, 'core: "2026.11.3", phases', 'core: coreVersion, phases')
start = up.index("const oldControls = ")
end = up.index("await mkdir(output", start)
up = up[:start] + up[end:]
up = replace_once(up, 'await boot(trace, "previous", previous);',
                  'const monitor = observer(trace);\n  await boot(trace, "validated", validated);')
up = replace_once(up, '  onEvent({ method, params }) {',
                  '  onEvent({ method, params }) {\n    monitor.event({ method, params });')
start = up.index("  // The first visit can occur")
up = up[:start] + '''  try {
    await waitFor(() => run("!!navigator.serviceWorker?.controller"), "native service worker", 90);
    await monitor.inspect({ run, send, trace }, "validated-warm");
    const approved = await graph(validated, true);
    await restart("d1", d1);
    const first = await graph(d1, true);
    assert.notEqual(first.prefix, approved.prefix);
    await run("click('[data-admin-view=settings]'); click('[data-settings-view=recovery]')");
    await waitFor(() => run("pick('[data-path=profile]')?.value === 'balanced'"), "recovery settings");
    await run("change('[data-path=profile]', 'basic', 'change'); click('[data-save]')");
    await waitFor(() => run("!!pick('.notice') && !!pick('[data-settings-view=recovery]')"), "applied recovery");
    assert.equal((await ws("admin/get")).admin.recovery.profile, "basic");
    await restart("rollback-d1", validated);
    assert.deepEqual(await graph(validated, true), approved);
    await restart("d1-again", d1);
    await loaded();
    await monitor.checkpoint(run, "d1-again cards");
    assert.deepEqual(await graph(d1, true), first);
    assert.equal((await ws("admin/get")).admin.recovery.profile, "basic");
    await record("approved C.2.6 to D.1 with rollback and repeated upgrade", {
      cards: 5, preservedRecovery: true, javascriptErrors: errors.length,
    });
  } finally {
    await writeFile(join(output, "summary.json"), JSON.stringify({ coreVersion, ...monitor.stats }, null, 2) + "\\n");
  }
});
}
'''
(root / "ci-r1-d1.generated.mjs").write_text(up, encoding="utf-8")
