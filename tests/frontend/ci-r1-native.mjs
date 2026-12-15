// The generated session uses the test's real HA onboarding and login, with the native dashboard as destination.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { waitFor, withNativeBrowser } from "./ci-r1-native-session.generated.mjs";
import { withCiTrace } from "./ha-ci-trace.mjs";
import { coreVersion, observer } from "./ci-r1-observe.mjs";

const [chrome, , fixture, output] = process.argv.slice(2);
const docker = promisify(execFile);
const origin = "http://localhost:8123";
const container = "slm-ci-r1-native";
const image = `ghcr.io/home-assistant/home-assistant:${coreVersion}`;
await mkdir(output, { recursive: true });
await withCiTrace(join(output, "ci-r1-native.json"), async (trace) => {
  const monitor = observer(trace);
  let created = false;
  try {
    trace.phase("native-warm");
    await docker("docker", ["run", "-d", "--name", container, "--publish", "127.0.0.1:8123:8123",
      "--volume", join(fixture, "config") + ":/config", image]);
    created = true;
    const { stdout } = await docker("docker", ["inspect", "--format", "{{.Image}}", container]);
    trace.note("core.started", { image, digest: stdout.trim() }, true);
    await withNativeBrowser({ chrome, origin, trace, onEvent: monitor.event }, async ({ run, send, api }) => {
      await waitFor(() => run("!!navigator.serviceWorker?.controller"), "native service worker", 90);
      await monitor.inspect({ run, send, trace }, "native-warm");
      assert.equal((await api("/api/config/config_entries/entry")).some(
        (entry) => entry.domain === "smart_led_manager"), false);
      await send("Page.navigate", { url: "about:blank" });
      await waitFor(() => run("location.href === 'about:blank'"), "parked native tab");
      trace.phase("native-restart");
      await docker("docker", ["restart", "--time", "20", container]);
      await waitFor(async () => {
        try { return (await api("/api/config")).version === coreVersion; }
        catch { return false; }
      }, "native Core after restart", 125);
      await send("Page.navigate", { url: origin + "/config/dashboard" });
      await waitFor(async () => {
        try { return await run("Boolean(location.pathname === '/config/dashboard' && deepFind('home-assistant')?.hass?.user)"); }
        catch (error) {
          if (/execution context|Cannot find context|Inspected target navigated/.test(error.message)) return false;
          throw error;
        }
      }, "native settings after restart", 60);
      await waitFor(() => run("!!deepFind('ha-panel-config')"), "the native config panel", 60);
      await monitor.checkpoint(run, "native-restarted");
    });
  } finally {
    await writeFile(join(output, "summary.json"), JSON.stringify({ coreVersion, ...monitor.stats }, null, 2) + "\n");
    if (created) await docker("docker", ["rm", "-f", container]);
  }
});
