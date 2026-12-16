"""Exercise the native more-info consumer after a controlled chunk failure."""

from pathlib import Path

root = Path("tests/frontend")
source = (root / "ci-r2-real.generated.mjs").read_text(encoding="utf-8")


def replace(old, new):
    global source
    assert source.count(old) == 1, old
    source = source.replace(old, new)


replace("const recorder = capture();", """const recorder = capture();
const targetPath = "/frontend_latest/29569.7414c3b96ceaf0b4.js";
const mode = process.env.CI_R2_DIALOG;
const dialog = { mode, requests: [], injected: 0, bypassWorkerDuringInterception: true };
let protocol;
let intervention;
let interceptorError;""")
replace('  await recorder.save(output);', '''  await recorder.save(output);
  await writeFile(join(output, "dialog.json"), JSON.stringify(dialog, null, 2) + "\\n");''')
replace('  onEvent({ method, params }) {', '''  onEvent({ method, params }) {
    if (method === "Network.requestWillBeSent" && new URL(params.request.url).pathname === targetPath) {
      dialog.requests.push({ request: params.requestId, event: "start", method: params.request.method, kind: params.type });
    }
    if (method === "Network.responseReceived" && new URL(params.response.url).pathname === targetPath) {
      dialog.requests.push({ request: params.requestId, event: "response", status: params.response.status });
    }
    if (method === "Fetch.requestPaused") {
      const input = { requestId: params.requestId };
      let command = "Fetch.continueRequest";
      if (params.request.method === "GET" && mode === "abort-once" && dialog.injected === 0) {
        command = "Fetch.failRequest";
        input.errorReason = "Aborted";
        dialog.injected++;
      } else if (mode === "persistent-404") {
        command = "Fetch.fulfillRequest";
        input.responseCode = 404;
        dialog.injected++;
      }
      intervention = protocol(command, input).catch((error) => { interceptorError = error; });
    }''')
replace('}, async ({ api, run, send, entryId, panelUrl }) => {', '''}, async ({ api, run, send, entryId, panelUrl }) => {
  protocol = send;''')
replace('    assert.deepEqual(errors, []);\n    return { prefix, modules };', '''    if (!dialog.injected) assert.deepEqual(errors, []);
    else {
      const isExpected = (error) => error.includes("Failed to fetch dynamically imported module") && error.includes(targetPath);
      assert.ok(errors.length > 0 && errors.every(isExpected), "the controlled failure must remain an observed JavaScript exception");
      dialog.nativeErrors = errors.length;
    }
    return { prefix, modules };''')
begin = source.index('    await restart("d1", d1);')
end = source.index("  } finally {", begin)
source = source[:begin] + '''    // The first attempt served the target from CacheStorage without a Fetch pause.
    // Hold bypass constant in both injection arms and keep the warmed profile.
    await send("Network.setBypassServiceWorker", { bypass: true });
    await send("Fetch.enable", { patterns: [{ urlPattern: origin + targetPath }] });
    await restart("d1", d1);
    const first = await graph(d1, true);
    assert.notEqual(first.prefix, approved.prefix);
    await intervention;
    if (interceptorError) throw interceptorError;
    assert.ok(dialog.injected > 0, "the selected failure must be injected before using the dialog");
    await api("/api/states/" + light, {
      state: "off", attributes: { friendly_name: "CI-R2 native dialog", supported_color_modes: ["rgb"] },
    });
    await waitFor(() => run("!!deepFind('home-assistant')?.hass?.states['light.office']"), "dialog fixture visible");
    const before = (await send("Page.getFrameTree")).frameTree.frame.loaderId;
    await run("deepFind('home-assistant').dispatchEvent(new CustomEvent('hass-more-info', {detail:{entityId:'light.office'},bubbles:true,composed:true}))");
    const dialogVisible = () => run("(() => { const root = deepFind('ha-more-info-dialog')?.shadowRoot; return !!root?.querySelector('ha-adaptive-dialog')?.open && root.querySelector('ha-more-info-info')?.entityId === 'light.office'; })()");
    try {
      await waitFor(dialogVisible, "real HA more-info consumer", 10);
      dialog.functional = true;
    } catch (error) {
      if (error.message !== "Timed out waiting for real HA more-info consumer") throw error;
      dialog.functional = false;
    }
    await intervention;
    if (interceptorError) throw interceptorError;
    dialog.sameDocument = (await send("Page.getFrameTree")).frameTree.frame.loaderId === before;
    if (dialog.functional) assert.equal(dialog.sameDocument, true);
    assert.equal(dialog.functional, mode === "abort-once");
''' + source[end:]
(root / "ci-r2-dialog.generated.mjs").write_bytes(source.encode())
