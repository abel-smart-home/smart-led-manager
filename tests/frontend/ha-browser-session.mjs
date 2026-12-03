// Shared authentication and DevTools session for the disposable HA browser tests.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

export async function waitFor(check, label, seconds = 20) {
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    const result = await check();
    if (result) return result;
    await delay(160);
  }
  throw Error("Timed out waiting for " + label);
}

export async function withPanelBrowser({ chrome, origin, prepare, onEvent }, exercise) {
  const client = origin + "/";
  const username = "visual-test";
  const password = randomUUID();
  let access;
  async function api(path, data) {
    const form = data instanceof URLSearchParams;
    const response = await fetch(origin + path, {
      method: data ? "POST" : "GET",
      headers: {
        ...(data && !form && { "Content-Type": "application/json" }),
        ...(access && { Authorization: "Bearer " + access }),
      },
      body: data && (form ? data : JSON.stringify(data)),
    });
    assert.ok(response.ok, path + " returned HTTP " + response.status);
    const body = await response.text();
    return body ? JSON.parse(body) : undefined;
  }

  await waitFor(async () => {
    try { return (await fetch(origin + "/api/onboarding")).ok; }
    catch { return false; }
  }, "Home Assistant", 180);
  const { auth_code } = await api("/api/onboarding/users", {
    client_id: client, name: "Validación visual", username, password, language: "es",
  });
  const auth = await api("/auth/token", new URLSearchParams({
    grant_type: "authorization_code", client_id: client, code: auth_code,
  }));
  access = auth.access_token;
  const lights = await prepare(api);
  const flow = await api("/api/config/config_entries/flow", { handler: "smart_led_manager" });
  const entry = await api("/api/config/config_entries/flow/" + flow.flow_id, { lights });
  assert.equal(entry.type, "create_entry");

  const profile = await mkdtemp(join(tmpdir(), "slm-ha-browser-"));
  const browser = spawn(chrome, [
    "--headless=new", "--disable-gpu", "--disable-extensions", "--disable-dev-shm-usage", "--no-first-run",
    "--lang=es", "--no-sandbox", "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] });
  let startupLog = "";
  browser.stderr.setEncoding("utf8").on("data", (line) => {
    startupLog = (startupLog + line).slice(-2000);
  });
  const exited = once(browser, "close");
  let socket;
  try {
    const port = await waitFor(async () => {
      if (browser.exitCode !== null || browser.signalCode !== null) {
        throw Error(`Chromium exited before opening DevTools (${browser.exitCode ?? browser.signalCode})\n${startupLog}`);
      }
      try { return (await readFile(join(profile, "DevToolsActivePort"), "utf8")).split(/\r?\n/)[0]; }
      catch (error) { if (error.code !== "ENOENT") throw error; }
    }, "Chromium");
    const pages = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
    socket = new WebSocket(pages.find((item) => item.type === "page").webSocketDebuggerUrl);
    await once(socket, "open");
    let id = 0;
    function send(method, params = {}) {
      const request = ++id;
      return new Promise((resolve, reject) => {
        const receive = ({ data }) => {
          const reply = JSON.parse(data);
          if (reply.id !== request) return;
          socket.removeEventListener("message", receive);
          if (reply.error) reject(Error(method + ": " + reply.error.message));
          else resolve(reply.result);
        };
        socket.addEventListener("message", receive);
        socket.send(JSON.stringify({ id: request, method, params }));
      });
    }
    async function run(expression) {
      const response = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      assert.ok(!response.exceptionDetails, response.exceptionDetails?.exception?.description ?? "Chromium could not operate the panel");
      return response.result.value;
    }
    if (onEvent) socket.addEventListener("message", ({ data }) => onEvent(JSON.parse(data)));
    await send("Runtime.enable");
    await send("Page.enable");
    await send("Network.enable", { maxTotalBufferSize: 32_000_000 });
    await send("Network.setExtraHTTPHeaders", { headers: { "Accept-Language": "es-ES,es;q=0.9" } });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `
      if (location.origin === ${JSON.stringify(origin)}) {
        localStorage.setItem("selectedLanguage", JSON.stringify("es"));
      }
      function deepFind(selector, root = document) {
        const direct = root.querySelector(selector);
        if (direct) return direct;
        for (const node of root.querySelectorAll("*")) {
          if (node.shadowRoot) {
            const nested = deepFind(selector, node.shadowRoot);
            if (nested) return nested;
          }
        }
      }
      const panel = () => deepFind("smart-led-manager-visual-editor");
      window.pick = (selector) => panel()?.shadowRoot?.querySelector(selector);
      window.click = (selector) => pick(selector).click();
      window.change = (selector, value, event) => {
        const field = pick(selector);
        field.value = value;
        field.dispatchEvent(new Event(event, {bubbles: true}));
      };
    ` });
    const panelUrl = origin + "/smart-led-manager-editor";
    await send("Page.navigate", { url: panelUrl });
    await waitFor(() => run("location.pathname === '/auth/authorize'"), "the Home Assistant sign-in");
    const query = new URLSearchParams(await run("location.search"));
    const redirect = new URL(query.get("redirect_uri"));
    assert.equal(redirect.origin, origin);
    assert.equal(query.get("client_id"), client);
    const loginArgs = Object.fromEntries(["client_id", "redirect_uri", "code_challenge", "code_challenge_method", "response_type"]
      .filter((key) => query.has(key)).map((key) => [key, query.get(key)]));
    const login = await api("/auth/login_flow", { ...loginArgs, handler: ["homeassistant", null] });
    const completed = await api("/auth/login_flow/" + login.flow_id, { client_id: client, username, password });
    assert.equal(completed.type, "create_entry");
    redirect.searchParams.set("code", completed.result);
    redirect.searchParams.set("state", query.get("state"));
    redirect.searchParams.set("storeToken", "true");
    await send("Page.navigate", { url: redirect.href });
    await waitFor(() => run("typeof pick === 'function' && !!pick('.slm-tile')"), "the initial authenticated panel", 50);
    const entryId = await run("panel()._entryId");
    await exercise({ api, run, send, entryId, panelUrl, profile });
  } finally {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ id: 999999, method: "Browser.close" }));
    socket?.close();
    browser.kill();
    await exited;
  }
}
