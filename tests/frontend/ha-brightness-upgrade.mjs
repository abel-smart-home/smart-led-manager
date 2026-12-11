// Replay the same YAML across the approved B.1 and the candidate B.2.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { waitFor } from "./ha-browser-session.mjs";

const b1Revision = "a19c02ea228dd1598c7dd8b246203343f065656b";

export async function checkHistoricalBrightness({
  api, ws, restart, loaded, command, workspace, fixture, config, current, light,
}) {
  const historical = join(fixture, "b1-brightness");
  const isolated = join(fixture, "b1-b2-brightness-config");
  await mkdir(historical);
  await mkdir(isolated);
  const archive = execFileSync("git", ["archive", b1Revision, "custom_components/smart_led_manager"], {
    cwd: workspace, maxBuffer: 10_000_000,
  });
  execFileSync("tar", ["-xf", "-", "-C", historical], { input: archive });
  await command("sudo", ["cp", "-a", config + "/.", isolated]);
  const scripts = {}, automations = [], cases = [];
  for (const [kind, casesForKind] of [
    ["script", [["activate", 1], ["notify", undefined], ["set_scene", 127], ["set_manual_override", 128]]],
    ["automation", [["activate", 2], ["notify", 254], ["set_scene", "{{ 255 }}"], ["set_manual_override", 127]]],
  ]) {
    for (const [service, brightness] of casesForKind) {
      const id = `history_${kind}_${service}`;
      const manual = service === "set_manual_override";
      const data = {
        targets: [light], rgb_color: [120, 60, 90],
        ...(manual ? { enabled: true } : { request_id: id }),
        ...(brightness !== undefined && { brightness }),
      };
      const steps = [{ action: "smart_led_manager." + service, data }];
      if (kind === "script") scripts[id] = { alias: id, sequence: steps };
      else automations.push({ id, alias: id, triggers: [], conditions: [], actions: steps });
      const raw = brightness === undefined || typeof brightness === "string" ? 255 : brightness;
      cases.push({ id, kind, service, raw, request: manual ? `manual:${light}` : id, data });
    }
  }
  const yaml = await readFile(join(config, "configuration.yaml"), "utf8");
  const files = {
    "configuration.yaml": yaml + "\ndemo:\nscript: !include scripts.yaml\nautomation: !include automations.yaml\n",
    "scripts.yaml": JSON.stringify(scripts, null, 2) + "\n",
    "automations.yaml": JSON.stringify(automations, null, 2) + "\n",
  };
  for (const [name, body] of Object.entries(files)) {
    const file = join(fixture, "b2-seed-" + name);
    await writeFile(file, body);
    await command("sudo", ["install", "-m", "0644", file, join(isolated, name)]);
  }
  const requests = async () => (await ws("admin/diagnostics")).runtime?.requests ?? [];
  async function exercise() {
    await api("/api/states/" + light, {
      state: "on", attributes: { friendly_name: "Luz de compatibilidad", supported_color_modes: ["rgb"] },
    });
    const observed = [];
    for (const { id, kind, service, raw, request, data } of cases) {
      const record = await api(`/api/config/${kind}/config/${id}`);
      assert.deepEqual(record[kind === "script" ? "sequence" : "actions"][0].data, data);
      const previous = (await requests()).find((item) => item.request_id === request)?.updated_at;
      const entity = await waitFor(async () => (await api("/api/states")).find((item) =>
        item.entity_id.startsWith(kind + ".") && item.attributes.friendly_name === id), id);
      if (kind === "script") await api("/api/services/script/" + entity.entity_id.slice(7), {});
      else await api("/api/services/automation/trigger", { entity_id: entity.entity_id });
      const currentRequest = await waitFor(async () => {
        const item = (await requests()).find((item) => item.request_id === request);
        return item && item.updated_at !== previous && item;
      }, id + " executed");
      assert.equal(currentRequest.command.brightness, raw);
      observed.push({ id, kind, service, data, raw });
    }
    return observed;
  }
  await restart("b1-historic-brightness", join(historical, "custom_components"), { config: isolated });
  await loaded();
  const before = await exercise();
  await restart("b2-historic-brightness", current, { config: isolated });
  await loaded();
  const after = await exercise();
  assert.deepEqual(after, before);
  for (const name of ["scripts.yaml", "automations.yaml"]) {
    assert.equal(await readFile(join(isolated, name), "utf8"), files[name]);
  }
  return { baseline: b1Revision, before, after, yamlUnchanged: true };
}
