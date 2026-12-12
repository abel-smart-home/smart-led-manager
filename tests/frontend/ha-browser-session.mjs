// Shared authentication and DevTools session for the disposable HA browser tests.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { withChromium } from "./ha-chromium.mjs";
import { diagnosticPath } from "./ha-ci-trace.mjs";

export async function waitFor(check, label, seconds = 20) {
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    const result = await check();
    if (result) return result;
    await delay(160);
  }
  throw Error("Timed out waiting for " + label);
}

export async function reportFailure(error, label, inspect) {
  try { console.error(label, await inspect()); }
  catch { console.error(label + " unavailable in the current browser context"); }
  throw error;
}

export async function withPanelBrowser({ chrome, origin, prepare, onEvent, trace }, exercise) {
  const client = origin + "/";
  const username = "visual-test";
  const password = randomUUID();
  let access;

  async function request(path, options) {
    const safePath = diagnosticPath(path);
    const health = ["/api/onboarding", "/api/config", "/api/config/config_entries/entry"].includes(safePath);
    const start = performance.now();
    try {
      const response = await fetch(origin + path, options);
      if (health) trace.coreHttp(safePath, response.status, Math.round(performance.now() - start));
      return response;
    } catch (error) {
      if (health) trace.coreHttp(safePath, undefined, Math.round(performance.now() - start));
      throw error;
    }
  }
  async function api(path, data) {
    const form = data instanceof URLSearchParams;
    const response = await request(path, {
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
    try { return (await request("/api/onboarding")).ok; }
    catch { return false; }
  }, "Home Assistant", 180);
  const { auth_code } = await api("/api/onboarding/users", {
    client_id: client, name: "Validación visual", username, password, language: "es",
  });
  const auth = await api("/auth/token", new URLSearchParams({
    grant_type: "authorization_code", client_id: client, code: auth_code,
  }));
  access = auth.access_token;
  const { version } = await api("/api/config");
  trace.note("core.version", { version }, true);
  const lights = await prepare(api);
  const flow = await api("/api/config/config_entries/flow", { handler: "smart_led_manager" });
  const entry = await api("/api/config/config_entries/flow/" + flow.flow_id, { lights });
  assert.equal(entry.type, "create_entry");

  trace.note("core.config-entry-created", {}, true);

  await withChromium(chrome, trace, async ({ run, send, profile, devtoolsOrigin }) => {
    await send("Runtime.enable");
    await send("Page.enable");
    await send("Page.setLifecycleEventsEnabled", { enabled: true });
    await send("Target.setDiscoverTargets", { discover: true });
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
    trace.note("core.frontend-ready", {}, true);
    await exercise({ api, run, send, entryId, panelUrl, profile, devtoolsOrigin, trace });
  }, onEvent);
}
