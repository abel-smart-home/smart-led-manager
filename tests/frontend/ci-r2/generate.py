"""Prepare isolated instrumented helpers and a copy of the CI-R1 transition."""

import sys
from pathlib import Path
from subprocess import run

root = Path("tests/frontend")


def replace(source, anchor, replacement):
    assert source.count(anchor) == 1, anchor
    return source.replace(anchor, replacement)


run([sys.executable, str(root / "ci-r1-prepare.py")], check=True)
browser = (root / "ha-chromium.mjs").read_text(encoding="utf-8")
browser = replace(browser, "  const browser = spawn(chrome, [", '''  const browser = spawn(chrome, [
    ...(process.env.CI_R2_NETLOG ? ["--log-net-log=" + process.env.CI_R2_NETLOG, "--net-log-capture-mode=Default"] : []),''')
browser = replace(browser, "  async function endpoint(origin, path) {", """  async function endpoint(origin, path) {
    const attempt = performance.now();""")
browser = replace(browser, '''      if (reply.ok) return await reply.json();
    } catch { /* A listener must appear within the same startup deadline. */ }''',
                  '''      trace.note("ci-r2.endpoint", { path, status: reply.status, elapsed: Math.round(performance.now() - attempt) });
      if (reply.ok) return await reply.json();
    } catch (error) {
      trace.note("ci-r2.endpoint", { path, elapsed: Math.round(performance.now() - attempt),
        code: error.cause?.code === "ECONNREFUSED" ? "ECONNREFUSED" : error.name === "TimeoutError" ? "timeout" : "other" });
    }''')
browser = replace(browser, "    connection?.closeBrowser();", """    if (connection) {
      connection.closeBrowser();
      if (process.env.CI_R2_NETLOG) await Promise.race([closed, delay(2000, undefined, { ref: false })]);
    }""")
(root / "ci-r2-browser.generated.mjs").write_text(browser, encoding="utf-8")
session = (root / "ha-browser-session.mjs").read_text(encoding="utf-8")
session = replace(session, "./ha-chromium.mjs", "./ci-r2-browser.generated.mjs")
session = replace(session, "origin, prepare, onEvent, trace", "origin, prepare, onEvent, trace, minimal = false, capture")
start = session.index("  const lights = await prepare(api);")
end = session.index("  await withChromium", start)
session = session[:start] + "  if (!minimal) {\n" + session[start:end] + "  }\n\n" + session[end:]
session = replace(session, "run, send, profile, devtoolsOrigin }) => {", """run, send, profile, devtoolsOrigin, target }) => {
    capture.identity(target.id);""")
session = replace(session, '    await send("Target.setDiscoverTargets", { discover: true });',
                  '    await send("Target.setDiscoverTargets", { discover: true });\n    await send("ServiceWorker.enable");')
session = replace(session, 'const panel = () => deepFind("smart-led-manager-visual-editor");',
                  'const panel = () => deepFind(${JSON.stringify(minimal ? "ci-r2-minimal-panel" : "smart-led-manager-visual-editor")});')
session = replace(session, 'const entryId = await run("panel()._entryId");',
                  'const entryId = minimal ? null : await run("panel()._entryId");')
(root / "ci-r2-session.generated.mjs").write_text(session, encoding="utf-8")

scenario = (root / "ci-r1-d1.generated.mjs").read_text(encoding="utf-8")
scenario = replace(scenario, "./ha-browser-session.mjs", "./ci-r2-session.generated.mjs")
scenario = replace(scenario, 'import { coreVersion, observer } from "./ci-r1-observe.mjs";',
                   '''import { coreVersion, observer } from "./ci-r1-observe.mjs";
import { capture } from "./ci-r2/capture.mjs";
const recorder = capture();''')
scenario = replace(scenario, 'await withCiTrace(join(output, "ci-browser-update.json"), runUpgrade);',
                   '''try {
  await withCiTrace(join(output, "ha-trace.json"), runUpgrade);
} finally {
  await recorder.save(output);
}''')
scenario = replace(scenario, "  onEvent({ method, params }) {",
                   "  capture: recorder,\n  onEvent({ method, params }) {\n    recorder.event({method, params});")
scenario = replace(scenario, '    await send("Page.navigate", { url: panelUrl });',
                   '''    if (process.env.CI_R2_CASE === "settle") await new Promise(resolve => setTimeout(resolve, 500));
    await send("Page.navigate", { url: panelUrl });''')
scenario = replace(scenario, "    assert.deepEqual(errors, []);\n    return { prefix, modules };",
                   '''    await recorder.ready(run, "module graph complete");
    assert.deepEqual(errors, []);
    return { prefix, modules };''')
(root / "ci-r2-real.generated.mjs").write_text(scenario, encoding="utf-8")
