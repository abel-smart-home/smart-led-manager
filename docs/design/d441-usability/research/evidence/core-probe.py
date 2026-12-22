"""D.4.4.1-A local probe. No HA server, network, or real lights."""

import asyncio
import json
import shutil
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from types import MappingProxyType, SimpleNamespace

import probatio
from homeassistant import loader
from homeassistant.auth import auth_manager_from_config
from homeassistant.auth.const import GROUP_ID_ADMIN, GROUP_ID_READ_ONLY
from homeassistant.bootstrap import async_load_base_functionality
from homeassistant.components.websocket_api.commands import handle_get_services
from homeassistant.config_entries import ConfigEntries, ConfigEntry
from homeassistant.const import (
    EVENT_SERVICE_REGISTERED,
    EVENT_SERVICE_REMOVED,
    __version__,
)
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import ServiceValidationError, Unauthorized
from homeassistant.helpers.service import async_set_service_schema

from custom_components.smart_led_manager.config_flow import SmartLEDManagerOptionsFlow
from custom_components.smart_led_manager.const import DOMAIN
from custom_components.smart_led_manager.coordinator import SmartLEDCoordinator
from custom_components.smart_led_manager.core.engine import PriorityEngine
from custom_components.smart_led_manager.handoff import ConfigurationReload
from custom_components.smart_led_manager.modules.configuration import options_revision
from custom_components.smart_led_manager.modules.modes import ModeManager
from custom_components.smart_led_manager.services import (
    async_setup_services,
    async_update_mode_schemas,
    async_update_notice_schema,
)
from custom_components.smart_led_manager.storage import StorageWriteError
from custom_components.smart_led_manager.visual_editor import (
    _async_prepare_admin_edit,
    websocket_admin_diagnostics,
    websocket_admin_mutate,
)

A, B, C = "light.demo_a", "light.demo_b", "light.unauthorized"
EXPLICIT, DETECTED, OTHER = f"manual:{A}", f"manual:detected:{A}", f"manual:{B}"
ZONE_A = {"zone_id": "zone_a", "name": "Sala", "targets": [A]}
ZONE_B = {"zone_id": "zone_b", "name": "Oficina", "targets": [B]}
MODE_A = {
    "mode_id": "mode_a",
    "zone_id": "zone_a",
    "name": "Cine",
    "targets": [A],
    "brightness": 127,
    "turn_on": False,
}
SAVED_NOTICE = {
    "id": "saved_probe",
    "name": "Aviso guardado",
    "type": "notice",
    "targets": [A],
    "duration": 120,
    "priority": 91,
    "rgb_color": [1, 2, 3],
}
MODE_B = {
    "mode_id": "mode_b",
    "zone_id": "zone_b",
    "name": "Lectura",
    "targets": [B],
    "brightness": 128,
}


class FailingStore:
    """Inject a single failure at the candidate's storage interface."""

    def __init__(self, delegate, fail_on):
        self.delegate = delegate
        self.fail_on = fail_on
        self.writes = 0

    async def async_save(self, requests):
        self.writes += 1
        if self.writes == self.fail_on:
            raise StorageWriteError()
        await self.delegate.async_save(requests)

    async def async_load(self):
        return await self.delegate.async_load()


class PausingStore(FailingStore):
    """Hold exactly the first save to place a second action between cancellations."""

    def __init__(self, delegate):
        super().__init__(delegate, fail_on=None)
        self.entered = asyncio.Event()
        self.resume = asyncio.Event()

    async def async_save(self, requests):
        if not self.writes:
            self.entered.set()
            await self.resume.wait()
        await super().async_save(requests)


class ProbeOptionsFlow(SmartLEDManagerOptionsFlow):
    """Supply only the disposable catalog; the schema and edit are unchanged."""

    def __init__(self, entry):
        super().__init__()
        self.probe_entry = entry

    @property
    def config_entry(self):
        return self.probe_entry


def make_entry(options):
    return ConfigEntry(
        domain=DOMAIN,
        title="Probe",
        data={"lights": [A, B]},
        options=options,
        version=1,
        minor_version=2,
        discovery_keys=MappingProxyType({}),
        entry_id="d441-probe",
        unique_id=None,
        source="user",
        subentries_data=None,
    )


async def scenario(root):
    print("configure Core in process", file=sys.stderr, flush=True)
    hass = HomeAssistant(str(root))
    loader.async_setup(hass)
    hass.config_entries = ConfigEntries(hass, {})
    assert await async_load_base_functionality(hass)
    hass.auth = await auth_manager_from_config(hass, [], [])
    await hass.auth.async_create_user("Disposable owner", group_ids=[GROUP_ID_ADMIN])
    reader = await hass.auth.async_create_user(
        "Disposable reader", group_ids=[GROUP_ID_READ_ONLY]
    )
    assert not reader.is_admin
    entry = make_entry(
        {
            "manual_policy": "respect",
            "zones": [ZONE_A, ZONE_B],
            "modes": [MODE_A, MODE_B],
            "rules": [SAVED_NOTICE],
            "min_command_interval": 0,
        }
    )
    coordinator = SmartLEDCoordinator(hass, entry)
    active = coordinator
    hass.data[DOMAIN] = {"entries": {entry.entry_id: coordinator}}
    calls, events = [], []

    async def trace_light(call):
        calls.append([call.service, call.data["entity_id"]])

    for action in ("turn_on", "turn_off"):
        hass.services.async_register("light", action, trace_light)
        async_set_service_schema(hass, "light", action, {})
    for event in (EVENT_SERVICE_REGISTERED, EVENT_SERVICE_REMOVED):
        hass.bus.async_listen(
            event,
            lambda item: events.append([item.event_type, item.data["service"]])
            if item.data["domain"] == DOMAIN
            else None,
        )
    for target in (A, B, C):
        hass.states.async_set(
            target,
            "on",
            {
                "brightness": 77,
                "supported_color_modes": ["rgb"],
            },
        )
    async_setup_services(hass)
    await asyncio.wait_for(coordinator.async_initialize(), 10)
    print("runtime initialized", file=sys.stderr, flush=True)

    async def action(name, *, context=None, **data):
        return await hass.services.async_call(
            DOMAIN, name, data, blocking=True, return_response=True, context=context
        )

    async def manual(target=A, enabled=False, context=None):
        return await action(
            "set_manual_override", enabled=enabled, targets=[target], context=context
        )

    async def detect():
        hass.states.async_set(
            A, "on", {"brightness": 89, "supported_color_modes": ["rgb"]}
        )
        await hass.async_block_till_done()

    async def snapshot(current):
        return {
            "ram": sorted(r.request_id for r in await current.engine.async_requests()),
            "store": sorted(
                r["request_id"] for r in await current.storage.async_load()
            ),
            "winner_a": (await current.engine.async_winner(A)).request_id
            if await current.engine.async_winner(A)
            else None,
            "winner_b": (await current.engine.async_winner(B)).request_id
            if await current.engine.async_winner(B)
            else None,
        }

    result = {}
    try:
        print("masked manual and scope", file=sys.stderr, flush=True)
        await action("activate_mode", mode_id="mode_a")
        await manual(enabled=True)
        await detect()
        await manual(B, enabled=True)
        await action(
            "notify",
            targets=[A],
            request_id="notice-high",
            duration=60,
            priority=90,
            rgb_color=[1, 2, 3],
        )
        before = await snapshot(coordinator)
        assert {DETECTED, EXPLICIT, OTHER, "notice-high"} <= set(before["ram"])
        assert {DETECTED, EXPLICIT, OTHER} <= set(before["store"])
        assert before["winner_a"] == "notice-high"
        dispatch_mark = len(calls)
        response = await manual()
        after = await snapshot(coordinator)
        assert response == {"enabled": False, "targets": [A]}
        assert after["winner_a"] == "notice-high" and after["winner_b"] == OTHER
        assert not {EXPLICIT, DETECTED} & set(after["ram"] + after["store"])
        assert len(calls) == dispatch_mark
        assert await manual() == response
        assert await snapshot(coordinator) == after
        try:
            await manual(C)
        except ServiceValidationError as error:
            assert error.translation_key == "unmanaged_targets"
        else:
            raise AssertionError("Unauthorized light accepted")
        assert await snapshot(coordinator) == after
        result["manual_masked_and_repeated"] = {"before": before, "after": after}

        await manual(enabled=True)
        assert EXPLICIT in (await snapshot(coordinator))["ram"]
        assert await manual(context=Context(user_id=reader.id)) == response
        assert EXPLICIT not in (await snapshot(coordinator))["ram"]
        for handler in (websocket_admin_diagnostics, websocket_admin_mutate):
            try:
                handler(hass, SimpleNamespace(user=reader), {"id": 1})
            except Unauthorized:
                pass
            else:
                raise AssertionError("Admin WebSocket accepted reader")
        result["read_only_context"] = {
            "service": "released",
            "admin_diagnostics": "Unauthorized",
            "admin_mutate": "Unauthorized",
        }

        await action("cancel", request_id="notice-high")
        assert (await coordinator.engine.async_winner(A)).request_id.endswith("mode_a")
        await manual(enabled=True)
        await hass.async_block_till_done()
        await hass.async_block_till_done()
        hass.states.async_set(
            A, "on", {"brightness": 97, "supported_color_modes": ["rgb"]}
        )
        await hass.async_block_till_done()
        assert DETECTED in (await snapshot(coordinator))["ram"]

        print("storage faults", file=sys.stderr, flush=True)
        original = coordinator.storage
        for failure_at in (1, 2):
            await manual(enabled=True)
            if DETECTED not in (await snapshot(coordinator))["ram"]:
                hass.states.async_set(
                    A,
                    "on",
                    {"brightness": 96 - failure_at, "supported_color_modes": ["rgb"]},
                )
                await hass.async_block_till_done()
            assert {DETECTED, EXPLICIT} <= set((await snapshot(coordinator))["store"])
            coordinator.storage = FailingStore(original, failure_at)
            try:
                await manual()
            except StorageWriteError:
                pass
            else:
                raise AssertionError("Failure injection was not reached")
            failed = await snapshot(coordinator)
            assert EXPLICIT not in failed["ram"]
            assert (DETECTED in failed["ram"]) is (failure_at == 1)
            assert (EXPLICIT in failed["store"]) is (failure_at == 1)
            assert DETECTED in failed["store"]
            row = {
                "after_failure": failed,
                "persistence_pending": coordinator._persistence_pending,
            }
            assert row["persistence_pending"]
            coordinator.storage = original
            await manual()
            row["after_deliberate_repeat"] = await snapshot(coordinator)
            assert not {EXPLICIT, DETECTED} & set(
                row["after_deliberate_repeat"]["store"]
            )
            result[f"fail_write_{failure_at}"] = row

        await manual(enabled=True)
        hass.states.async_set(
            A, "on", {"brightness": 72, "supported_color_modes": ["rgb"]}
        )
        await hass.async_block_till_done()
        assert {DETECTED, EXPLICIT} <= set((await snapshot(coordinator))["ram"])
        paused = PausingStore(original)
        coordinator.storage = paused
        release = asyncio.create_task(manual())
        try:
            await asyncio.wait_for(paused.entered.wait(), 3)
            reapply = asyncio.create_task(manual(enabled=True))
            await asyncio.sleep(0)
        finally:
            paused.resume.set()
        release_response, _ = await asyncio.gather(release, reapply)
        concurrent = await snapshot(coordinator)
        assert EXPLICIT in concurrent["ram"] and EXPLICIT in concurrent["store"]
        assert DETECTED not in concurrent["ram"] and DETECTED not in concurrent["store"]
        result["interleaved_manual"] = {
            "response": release_response,
            "state": concurrent,
        }
        coordinator.storage = original
        await manual()

        native = {}
        for raw in (1, 2, 127, 128, 254, 255, None):
            current = {**MODE_A, "brightness": raw}
            flow = ProbeOptionsFlow(
                make_entry({**entry.options, "modes": [current, MODE_B]})
            )
            flow.hass = hass
            flow._editing_mode_id = current["mode_id"]
            for name in ("Renamed once", "Renamed twice"):
                form = await flow.async_step_edit_mode_form()
                validated = form["data_schema"]({"name": name})
                assert validated.get("brightness") == raw
                saved_form = await flow.async_step_edit_mode_form(validated)
                stored = saved_form["data"]["modes"][0]
                assert stored["brightness"] == raw and stored["turn_on"] is False
                flow = ProbeOptionsFlow(make_entry(saved_form["data"]))
                flow.hass = hass
                flow._editing_mode_id = current["mode_id"]
            native[str(raw)] = stored["brightness"]
        result["native_options_schema"] = native

        # The candidate's delete preparation uses the stable ID. Reinitialize the
        # coordinator using its reduced catalog and the same native Store.
        delete = {"kind": "mode", "operation": "delete", "item_id": "mode_a"}
        print("delete and reload", file=sys.stderr, flush=True)
        await action("activate_mode", mode_id="mode_b")
        change, receipt, _ = await _async_prepare_admin_edit(hass, entry, delete)
        assert receipt == {"item": None} and change == {"modes": [MODE_B]}
        direct = await action(
            "notify",
            targets=[A],
            request_id="adhoc_probe",
            duration=120,
            priority=92,
            rgb_color=[1, 2, 3],
        )
        saved = await action("run_notice", notice_id="saved_probe")
        before_delete = await snapshot(coordinator)
        [saved_request] = [
            r
            for r in await coordinator.engine.async_requests()
            if r.request_id == saved["request_id"]
        ]
        reduced = make_entry({**entry.options, **change})
        transfer = ConfigurationReload(
            entry.entry_id, options_revision(reduced.options), coordinator
        )
        await coordinator.async_shutdown(transfer)
        active = SmartLEDCoordinator(hass, reduced)
        hass.data[DOMAIN]["entries"][entry.entry_id] = active
        await active.async_initialize(defer_dispatch=True)
        carried = transfer.take(reduced.entry_id, options_revision(reduced.options))
        await active.async_finish_configuration_reload(carried)
        [carried_request] = [
            r
            for r in await active.engine.async_requests()
            if r.request_id == saved["request_id"]
        ]
        assert carried_request.expires_at == saved_request.expires_at
        assert carried_request.activated_at == saved_request.activated_at
        state = await snapshot(active)
        assert not any(r.endswith("mode_a") for r in state["ram"] + state["store"])
        assert active.modes.is_selected("mode_b")
        assert direct["request_id"] not in state["ram"]
        assert state["winner_a"] == saved["request_id"]
        try:
            await action("activate_mode", mode_id="mode_a")
        except ServiceValidationError as error:
            assert error.translation_key == "mode_not_found"
        else:
            raise AssertionError("Deleted ID accepted")
        result["delete_and_reinitialize"] = {
            "before_revision": options_revision(entry.options),
            "after_revision": options_revision(reduced.options),
            "before": before_delete,
            "after": state,
            "selected_b": active.modes.is_selected("mode_b"),
            "saved_deadline_preserved": True,
            "ad_hoc_survived": False,
        }

        async def metadata():
            reply = asyncio.get_running_loop().create_future()
            connection = SimpleNamespace(send_message=reply.set_result)
            handle_get_services(hass, connection, {"id": 1, "type": "get_services"})
            message = json.loads(await asyncio.wait_for(reply, 6))
            assert message["success"]
            descriptions = message["result"][DOMAIN]
            return {
                f"{action_name}.{field}": descriptions[action_name]["fields"][field][
                    "selector"
                ]["select"]["options"]
                for action_name, field in (
                    ("activate_mode", "mode_id"),
                    ("deactivate_mode", "mode_id"),
                    ("set_zone_mode", "zone_id"),
                    ("run_notice", "notice_id"),
                )
            }

        print("Core service descriptions", file=sys.stderr, flush=True)
        stages = [
            ("initial", [ZONE_A, ZONE_B], [MODE_B], []),
            (
                "create",
                [ZONE_A, ZONE_B],
                [MODE_A, MODE_B],
                [{"label": "Lavadora", "value": "notice_a"}],
            ),
            (
                "rename",
                [{**ZONE_A, "name": "Salón"}, ZONE_B],
                [{**MODE_A, "name": "Película"}, MODE_B],
                [{"label": "Fin de lavado", "value": "notice_a"}],
            ),
            (
                "rename_zone",
                [{**ZONE_A, "name": "Salón renovado"}, ZONE_B],
                [{**MODE_A, "name": "Película"}, MODE_B],
                [{"label": "Fin de lavado", "value": "notice_a"}],
            ),
            ("delete", [ZONE_A, ZONE_B], [MODE_B], []),
        ]
        async_update_notice_schema(hass, [])
        async_update_mode_schemas(hass, None)
        await hass.async_block_till_done()
        assert events
        events.clear()
        output = {}
        for label, zones, modes, notices in stages:
            manager = ModeManager(PriorityEngine(), zones, modes, {A, B})
            async_update_mode_schemas(hass, manager)
            async_update_notice_schema(hass, notices)
            output[label] = await metadata()
            await hass.async_block_till_done()
        assert output["create"]["activate_mode.mode_id"][0] == {
            "label": "Cine — Sala",
            "value": "mode_a",
        }
        assert output["rename"]["activate_mode.mode_id"][0] == {
            "label": "Película — Salón",
            "value": "mode_a",
        }
        assert output["rename"]["run_notice.notice_id"] == [
            {"label": "Fin de lavado", "value": "notice_a"}
        ]
        assert (
            output["delete"]["activate_mode.mode_id"]
            == output["initial"]["activate_mode.mode_id"]
        )
        assert output["delete"]["run_notice.notice_id"] == []
        assert output["rename_zone"]["set_zone_mode.zone_id"][0] == {
            "label": "Salón renovado",
            "value": "zone_a",
        }
        assert events == []
        result["service_metadata"] = {"stages": output, "registry_events": events}

        defaults = {}
        for name in ("activate", "set_scene", "notify", "set_manual_override"):
            required = {"targets": [A]}
            if name == "notify":
                required["rgb_color"] = [1, 2, 3]
            if name == "set_manual_override":
                required["enabled"] = True
            values = {}
            for field in (
                {"brightness_pct": 50},
                {"brightness": 0},
                {"brightness": 256},
            ):
                try:
                    await action(name, **required, **field)
                except probatio.Invalid:
                    values[str(field)] = "rejected"
                else:
                    raise AssertionError(f"Unexpected validation: {name}, {field}")
            response = await action(name, **required)
            request_id = (
                f"manual:{A}"
                if name == "set_manual_override"
                else response["request_id"]
            )
            request = next(
                r
                for r in await active.engine.async_requests()
                if r.request_id == request_id
            )
            values["omitted"] = request.command.brightness
            explicit = await action(name, **required, brightness=127)
            explicit_id = (
                f"manual:{A}"
                if name == "set_manual_override"
                else explicit["request_id"]
            )
            raw = next(
                r.command.brightness
                for r in await active.engine.async_requests()
                if r.request_id == explicit_id
            )
            assert raw == 127
            values["explicit_raw"] = raw
            defaults[name] = values
        assert defaults["notify"]["omitted"] == 255
        assert defaults["activate"]["omitted"] is None
        assert defaults["set_scene"]["omitted"] is None
        result["rgb"] = defaults
    finally:
        await asyncio.wait_for(active.async_shutdown(), 10)
        await asyncio.wait_for(hass.async_stop(force=True), 10)
    return result


async def main():
    with TemporaryDirectory(prefix="slm-d441a-") as name:
        root = Path(name)
        install = root / "custom_components" / DOMAIN
        source = Path(__file__).resolve().parents[5] / "custom_components" / DOMAIN
        shutil.copytree(source, install, ignore=shutil.ignore_patterns("__pycache__"))
        findings = await asyncio.wait_for(scenario(root), 40)
        print(json.dumps({"core": __version__, "findings": findings}, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
