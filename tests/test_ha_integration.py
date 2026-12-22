"""Linux CI tests against Home Assistant's integration runtime."""

from __future__ import annotations

import asyncio
import json
import sys
from datetime import timedelta
from time import monotonic
from unittest.mock import patch

import probatio
import pytest
from homeassistant.auth.const import GROUP_ID_USER
from homeassistant.components import frontend
from homeassistant.components.light import (
    ATTR_BRIGHTNESS,
    ATTR_SUPPORTED_COLOR_MODES,
    ColorMode,
    LightEntityFeature,
)
from homeassistant.config_entries import SOURCE_USER
from homeassistant.const import (
    ATTR_SUPPORTED_FEATURES,
    SERVICE_TURN_OFF,
    SERVICE_TURN_ON,
    STATE_OFF,
    STATE_ON,
    STATE_UNAVAILABLE,
)
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.service import (
    async_get_all_descriptions,
    async_set_service_schema,
)
from homeassistant.helpers.translation import async_get_translations
from homeassistant.setup import async_setup_component
from pytest_homeassistant.common import MockConfigEntry

from custom_components.smart_led_manager.const import (
    CONF_AREA_ID,
    CONF_LIGHTS,
    CONF_MANUAL_POLICY,
    CONF_MIN_COMMAND_INTERVAL,
    CONF_MODES,
    CONF_RELEASE_DETECTED_MANUAL_ON_MODE,
    CONF_RULES,
    CONF_SHOW_SIDEBAR,
    CONF_TIE_BREAKER,
    CONF_ZONES,
    DOMAIN,
    SERVICE_CANCEL,
    SERVICE_NOTIFY,
    SERVICE_RUN_NOTICE,
    STORAGE_KEY,
)
from custom_components.smart_led_manager.coordinator import SmartLEDCoordinator
from custom_components.smart_led_manager.models import LightCommand, Request, utc_now
from custom_components.smart_led_manager.modules.configuration import (
    CONF_RECOVERY,
    RECOVERY_DEFAULTS,
    options_revision,
)
from custom_components.smart_led_manager.modules.rules import RuleManager
from custom_components.smart_led_manager.registry import (
    central_device_identifier,
    mode_switch_unique_id,
    zone_device_identifier,
    zone_select_unique_id,
)
from custom_components.smart_led_manager.storage import StorageWriteError
from custom_components.smart_led_manager.visual_editor import PANEL_PATH

pytestmark = [
    pytest.mark.skipif(
        sys.platform == "win32",
        reason="pytest-homeassistant requires Unix-only fcntl during collection",
    ),
    pytest.mark.usefixtures("enable_custom_integrations"),
]


async def test_config_flow_creates_allowlisted_entry(hass) -> None:
    """The UI flow creates the single entry with safe engine defaults."""
    hass.states.async_set(
        "light.strip",
        STATE_OFF,
        {
            ATTR_SUPPORTED_COLOR_MODES: [ColorMode.RGB],
            ATTR_SUPPORTED_FEATURES: 0,
        },
    )

    result = await hass.config_entries.flow.async_init(
        DOMAIN,
        context={"source": SOURCE_USER},
    )
    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "user"

    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {CONF_LIGHTS: ["light.strip"]},
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["data"] == {CONF_LIGHTS: ["light.strip"]}
    assert result["options"][CONF_RULES] == []
    assert result["options"][CONF_ZONES] == []
    assert result["options"][CONF_MODES] == []
    assert result["options"][CONF_TIE_BREAKER] == "newest"
    assert result["options"][CONF_MANUAL_POLICY] == "service_only"
    assert result["options"][CONF_RELEASE_DETECTED_MANUAL_ON_MODE] is False
    assert result["options"][CONF_MIN_COMMAND_INTERVAL] > 0


async def test_release_manual_websocket_permissions_and_store_result(
    hass, hass_ws_client, hass_read_only_access_token,
) -> None:
    """Use authenticated socket sessions and compare state across rejected commands."""
    a, b, c, group = "light.strip", "light.desk", "light.external", "light.group"
    for light in (a, b, c):
        hass.states.async_set(light, STATE_OFF, {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]})
    hass.states.async_set(group, STATE_OFF, {"entity_id": [a, b]})
    orders = []

    async def record(call):
        orders.append(call.data)

    hass.services.async_register("light", SERVICE_TURN_ON, record)
    hass.services.async_register("light", SERVICE_TURN_OFF, record)
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_LIGHTS: [a, b, group]}, minor_version=2)
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    coordinator = entry.runtime_data
    await coordinator.async_set_manual_override(frozenset({a, b}), enabled=True)
    admin = await hass_ws_client()
    user = await hass.auth.async_create_user("Ordinary user", group_ids=[GROUP_ID_USER])
    token = await hass.auth.async_create_refresh_token(user, "https://example.com/")
    ordinary = await hass_ws_client(access_token=hass.auth.async_create_access_token(token))
    reader = await hass_ws_client(access_token=hass_read_only_access_token)
    counter = 0

    async def call(client, kind="release_manual", **fields):
        nonlocal counter
        counter += 1
        await client.send_json({
            "id": counter, "type": f"{DOMAIN}/admin/{kind}", "entry_id": entry.entry_id,
            **fields,
        })
        return await client.receive_json()

    diagnostic = (await call(admin, "diagnostics"))["result"]["runtime"]
    manual_revision = diagnostic["manual_release"][a]["revision"]
    args = {"entity_id": a, "manual_revision": manual_revision}
    before = await coordinator.engine.async_requests()
    on_disk = await coordinator.storage.async_load()
    before_orders = list(orders)
    for client in (ordinary, reader):
        denied = await call(client, **args)
        assert denied["error"]["code"] == "unauthorized"
    for target in (c, group, "group.office", "Office", [a], "sensor.strip", "light."):
        denied = await call(admin, **{**args, "entity_id": target})
        assert not denied["success"]
    assert not (await call(admin, **args, entry_id="different-entry"))["success"]
    assert await coordinator.engine.async_requests() == before
    assert await coordinator.storage.async_load() == on_disk
    assert orders == before_orders
    assert (await coordinator.async_diagnostics())["winners"] == diagnostic["winners"]

    with patch.object(coordinator.storage, "async_save", side_effect=StorageWriteError()):
        uncertain = (await call(admin, **args))["result"]
    assert uncertain["status"] == "uncertain"
    assert uncertain["persistence"] == "unconfirmed"
    assert await coordinator.storage.async_load() == on_disk
    assert (await coordinator.async_diagnostics())["winners"] == {b: f"manual:{b}"}
    repair = (await call(admin, **args, repair_only=True))["result"]
    assert repair["status"] == "confirmed"
    assert repair["removed"] == []
    assert [record["request_id"] for record in await coordinator.storage.async_load()] == [f"manual:{b}"]
    assert (await call(admin, **args))["result"]["status"] == "no_change"

    assert await hass.config_entries.async_reload(entry.entry_id)
    assert entry.runtime_data is not coordinator
    assert (await call(admin, **args))["error"]["code"] == "manual_changed"
    assert (await entry.runtime_data.async_diagnostics())["winners"] == {b: f"manual:{b}"}
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert (await call(admin, **args))["error"]["code"] == "entry_not_loaded"


async def test_accepted_manual_release_finishes_after_websocket_disconnect(hass, hass_ws_client):
    """A disconnected client can read the result later without repeating the write."""
    target = "light.strip"
    hass.states.async_set(target, STATE_OFF, {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]})
    hass.services.async_register("light", SERVICE_TURN_OFF, lambda call: None)
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_LIGHTS: [target]}, minor_version=2)
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    coordinator = entry.runtime_data
    await coordinator.async_set_manual_override(frozenset({target}), enabled=True)
    snapshot = await coordinator.async_diagnostics()
    client = await hass_ws_client()
    begun, resume, complete = asyncio.Event(), asyncio.Event(), asyncio.Event()
    unsub = coordinator.async_add_listener(complete.set)
    save = coordinator.storage.async_save

    async def gated_write(records):
        begun.set()
        await resume.wait()
        await save(records)

    with patch.object(coordinator.storage, "async_save", side_effect=gated_write) as store:
        try:
            await client.send_json({
                "id": 1, "type": f"{DOMAIN}/admin/release_manual", "entry_id": entry.entry_id,
                "entity_id": target, "manual_revision": snapshot["manual_release"][target]["revision"],
            })
            await asyncio.wait_for(begun.wait(), timeout=10)
            await client.close()
        finally:
            resume.set()
        await asyncio.wait_for(complete.wait(), timeout=10)
        assert store.await_count == 1
    unsub()
    fresh = await hass_ws_client()
    await fresh.send_json({"id": 1, "type": f"{DOMAIN}/admin/diagnostics", "entry_id": entry.entry_id})
    diagnostic = (await fresh.receive_json())["result"]["runtime"]
    assert not diagnostic["requests"]
    assert not diagnostic["persistence_pending"]
    assert await coordinator.storage.async_load() == []


async def test_brightness_action_templates_keep_legacy_values_and_validate_before_io(
    hass,
):
    """Exercise the registered native schemas and real script template calls."""
    target = "light.strip"
    hass.states.async_set(
        target,
        STATE_ON,
        {
            ATTR_SUPPORTED_COLOR_MODES: [ColorMode.RGB],
            ATTR_BRIGHTNESS: 127,
        },
    )
    commands = []

    async def record(call):
        commands.append(dict(call.data))

    hass.services.async_register("light", SERVICE_TURN_ON, record)
    hass.services.async_register("light", SERVICE_TURN_OFF, record)
    for service in (SERVICE_TURN_ON, SERVICE_TURN_OFF):
        async_set_service_schema(hass, "light", service, {})
    entry = MockConfigEntry(
        domain=DOMAIN, data={CONF_LIGHTS: [target]}, minor_version=2
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    base = {"targets": [target], "rgb_color": [30, 60, 90]}
    cases = {
        "raw_127": ("activate", {"brightness": 127}, 127),
        "raw_128": ("set_scene", {"brightness": "{{ 128 }}"}, 128),
        "new_50": ("notify", {"brightness_pct": "{{ 50 }}"}, 128),
        "new_30": ("notify", {"brightness_pct": "{{ '30' }}"}, 77),
        "full_notice": ("notify", {}, 255),
        "unconfigured": ("activate", {}, None),
    }
    assert await async_setup_component(
        hass,
        "script",
        {
            "script": {
                name: {
                    "sequence": [
                        {
                            "action": f"{DOMAIN}.{action}",
                            "data": {
                                **base,
                                "request_id": name,
                                **brightness,
                            },
                        }
                    ]
                }
                for name, (action, brightness, _) in cases.items()
            }
        },
    )
    for name in cases:
        await hass.services.async_call("script", name, {}, blocking=True)
    runtime = entry.runtime_data
    requests = {
        request.request_id: request for request in await runtime.engine.async_requests()
    }
    assert {name: requests[name].command.brightness for name in cases} == {
        name: expected for name, (_, _, expected) in cases.items()
    }
    metadata = (await async_get_all_descriptions(hass))[DOMAIN]
    for name in ("activate", "notify", "set_scene", "set_manual_override"):
        fields = metadata[name]["fields"]
        assert (
            "default" not in fields["brightness"]
            and "default" not in fields["brightness_pct"]
        )
        assert (
            fields["brightness_pct"]["selector"]["number"]["unit_of_measurement"] == "%"
        )
    await hass.async_block_till_done()
    before = len(commands)
    for invalid, key in (
        ({"brightness": 127, "brightness_pct": 50}, "conflicting_brightness_fields"),
        ({"brightness_pct": 50.5}, "invalid_brightness_percentage"),
    ):
        with pytest.raises(ServiceValidationError) as error:
            await hass.services.async_call(
                DOMAIN,
                "notify",
                {**base, "request_id": "bad", **invalid},
                blocking=True,
            )
        assert error.value.translation_key == key
    assert "bad" not in {
        request.request_id for request in await runtime.engine.async_requests()
    }
    assert len(commands) == before


async def test_native_options_reject_future_light_and_keep_offline_authorization(hass):
    entry = MockConfigEntry(
        domain=DOMAIN, data={CONF_LIGHTS: ["light.previously_managed"]}, minor_version=2
    )
    entry.add_to_hass(hass)
    menu = await hass.config_entries.options.async_init(entry.entry_id)
    flow_id = menu["flow_id"]
    await hass.config_entries.options.async_configure(
        flow_id, {"next_step_id": "lights"}
    )
    invalid = await hass.config_entries.options.async_configure(
        flow_id, {CONF_LIGHTS: ["light.previously_managed", "light.not_installed"]}
    )
    assert invalid["type"] is FlowResultType.FORM
    assert invalid["errors"] == {CONF_LIGHTS: "light_not_available"}
    assert CONF_LIGHTS not in entry.options
    valid = await hass.config_entries.options.async_configure(
        flow_id, {CONF_LIGHTS: ["light.previously_managed"]}
    )
    assert valid["type"] is FlowResultType.CREATE_ENTRY


async def test_startup_restores_safe_neighbours_of_corrupt_storage(hass, hass_storage):
    target, outside = "light.strip", "light.outside"
    for light in (target, outside):
        hass.states.async_set(light, STATE_ON, {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]})
    sent = []

    async def record(call):
        sent.append((call.service, call.data["entity_id"]))

    for service in (SERVICE_TURN_OFF, SERVICE_TURN_ON):
        hass.services.async_register("light", service, record)
    good = Request(
        request_id="durable:safe",
        source="test",
        name="Safe",
        module="scene",
        targets=frozenset({target}),
        priority=50,
        command=LightCommand(turn_on=False),
        persistent=True,
    ).to_dict()
    entry = MockConfigEntry(
        domain=DOMAIN, data={CONF_LIGHTS: [target]}, minor_version=2
    )
    entry.add_to_hass(hass)
    key = STORAGE_KEY.format(entry_id=entry.entry_id)
    hass_storage[key] = {
        "version": 1,
        "data": {
            "requests": [
                {"request_id": "incomplete"},
                {
                    **good,
                    "request_id": "bad_boolean",
                    "priority": 90,
                    "command": {**good["command"], "turn_on": "false"},
                },
                {**good, "request_id": "outside", "targets": [outside]},
                {
                    **good,
                    "request_id": "smart_led_manager:mode:removed",
                    "module": "mode",
                },
                {
                    **good,
                    "request_id": "transient",
                    "persistent": False,
                    "priority": 99,
                },
                {**good, "command": {**good["command"], "turn_on": True}},
                good,
            ]
        },
    }
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert sent == [(SERVICE_TURN_OFF, target)]
    runtime = await entry.runtime_data.async_diagnostics()
    assert runtime["winners"] == {target: good["request_id"]}
    assert [row["request_id"] for row in runtime["requests"]] == [good["request_id"]]
    assert runtime["last_error"] == {"kind": "invalid_storage"}
    assert hass_storage[key]["data"]["requests"] == [good]
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert await entry.runtime_data.engine.async_winner(target) is not None
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert all(
        service == SERVICE_TURN_OFF and light == target for service, light in sent
    )


async def test_recovery_real_report_verifies_without_blocking_another_light(
    hass,
) -> None:
    """Subscribe to HA reports and keep dispatch independent during verification."""
    strip, side = "light.strip", "light.side"
    attributes = {
        ATTR_SUPPORTED_COLOR_MODES: [ColorMode.RGB],
        ATTR_SUPPORTED_FEATURES: 0,
        ATTR_BRIGHTNESS: 100,
    }
    hass.states.async_set(strip, STATE_ON, attributes)
    hass.states.async_set(side, STATE_OFF, attributes)
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_LIGHTS: [strip, side]},
        options={CONF_RECOVERY: {**RECOVERY_DEFAULTS, "verify": True}},
        minor_version=2,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    calls = []

    async def record(call):
        target = call.data["entity_id"]
        calls.append((target, call.context))
        if target == side:
            # Some integrations report during the blocking call without
            # propagating its Context. It must not start a parallel reassert.
            hass.states.async_set(side, STATE_ON, attributes)
            await asyncio.sleep(0)

    hass.services.async_register("light", SERVICE_TURN_ON, record)
    runtime = entry.runtime_data
    runtime.controller.invalidate_applied_state(strip)
    for target in (strip, side):
        await runtime.async_submit(
            Request(
                request_id=target,
                source="test",
                name="Verification",
                module="scene",
                priority=50,
                targets=frozenset({target}),
                command=LightCommand(brightness=100),
                activated_at=utc_now(),
            )
        )
    assert [target for target, _ in calls] == [strip, side]
    assert runtime.controller.delivery_diagnostics()[strip]["state"] == "awaiting"
    # The same state and attributes produce EVENT_STATE_REPORTED, not a
    # STATE_CHANGED event. A cached snapshot from before dispatch was ignored.
    hass.states.async_set(strip, STATE_ON, attributes, context=calls[0][1])
    await hass.async_block_till_done()
    assert runtime.controller.delivery_diagnostics() == {
        strip: {"state": "matched"},
        side: {"state": "matched"},
    }
    assert len(calls) == 2
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert runtime._recovery_tasks == {}


@pytest.mark.parametrize("language", ["es", "es-419"])
async def test_spanish_options_flow_translations_load(hass, language: str) -> None:
    """Home Assistant loads both supported Spanish catalogs without fallback."""
    translations = await async_get_translations(
        hass,
        language,
        "options",
        {DOMAIN},
    )

    prefix = f"component.{DOMAIN}.options.step.init"
    assert translations[f"{prefix}.title"] == "Administrar Smart LED Manager"
    assert translations[f"{prefix}.menu_options.lights"] == "Luces administradas"
    assert translations[f"{prefix}.menu_options.modes"] == "Modos de iluminación"


async def test_saving_options_keeps_registered_panel_across_real_entry_reload(
    hass,
) -> None:
    """Exercise the Core ConfigEntry update listener and real panel registry."""
    panels = hass.data.setdefault(frontend.DATA_PANELS, {})
    hass.states.async_set("light.strip", STATE_OFF)
    entry = MockConfigEntry(
        domain=DOMAIN, data={CONF_LIGHTS: ["light.strip"]}, minor_version=2
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert panels[PANEL_PATH].require_admin
    first_panel = panels[PANEL_PATH]
    first_runtime = entry.runtime_data
    updates = []
    remove_listener = hass.bus.async_listen(
        frontend.EVENT_PANELS_UPDATED, lambda _: updates.append(PANEL_PATH in panels)
    )
    try:
        assert hass.config_entries.async_update_entry(
            entry, options={CONF_RULES: [], CONF_TIE_BREAKER: "oldest"}
        )
        await hass.async_block_till_done()
        assert entry.runtime_data is not first_runtime
        applied_runtime = entry.runtime_data
        assert await hass.config_entries.async_reload(entry.entry_id)
        await hass.async_block_till_done()
        assert entry.runtime_data is not applied_runtime
        assert panels[PANEL_PATH] is first_panel
        assert False not in updates
        assert await hass.config_entries.async_unload(entry.entry_id)
        await hass.async_block_till_done()
        assert PANEL_PATH not in panels
    finally:
        remove_listener()


@pytest.mark.parametrize("setup_succeeds", [True, False])
async def test_editor_confirms_runtime_revision_after_real_reload(
    hass, hass_ws_client, setup_succeeds
) -> None:
    """Read acknowledgements over the actual HA transport during a reload."""
    panels = hass.data.setdefault(frontend.DATA_PANELS, {})
    hass.states.async_set("light.strip", STATE_OFF)
    entry = MockConfigEntry(
        domain=DOMAIN, data={CONF_LIGHTS: ["light.strip"]}, minor_version=2
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    client = await hass_ws_client()
    panel = panels[PANEL_PATH]
    accepted = asyncio.Event()
    resume = asyncio.Event()
    initialize = SmartLEDCoordinator.async_initialize

    async def initialize_later(coordinator) -> None:
        accepted.set()
        await resume.wait()
        if not setup_succeeds:
            raise RuntimeError("Test setup failure after options were accepted")
        await initialize(coordinator)

    async def command(msg_id, command_type, **data):
        await client.send_json(
            {
                "id": msg_id,
                "type": f"{DOMAIN}/{command_type}",
                "entry_id": entry.entry_id,
                **data,
            }
        )
        return await client.receive_json()

    old_revision = options_revision(entry.options)
    with patch.object(SmartLEDCoordinator, "async_initialize", initialize_later):
        try:
            response = await command(
                1,
                "smart_rules/mutate",
                operation="create",
                mutation_id="stable-request",
                revision=old_revision,
                rule={
                    "type": "state",
                    "name": "Test",
                    "source": "input_boolean.test",
                    "state": "on",
                    "targets": ["light.strip"],
                    "enabled": False,
                },
            )
            assert response["success"]
            new_revision = response["result"]["revision"]
            assert new_revision != old_revision
            await asyncio.wait_for(accepted.wait(), timeout=5)
            assert panels[PANEL_PATH] is panel
            pending = await command(2, "editor/status", mutation_id="stable-request")
            assert pending["result"]["status"] == "reloading"
            assert pending["result"]["revision"] == new_revision
            assert pending["result"]["applied_revision"] != new_revision
            assert (
                pending["result"]["mutation"]["rule"]["id"]
                == response["result"]["rule"]["id"]
            )
            denied = await command(
                3, "smart_rules/mutate", operation="delete", revision=new_revision
            )
            assert denied["error"]["code"] == "entry_not_loaded"
        finally:
            resume.set()
            await hass.async_block_till_done()

    settled = await command(4, "editor/status", mutation_id="stable-request")
    assert settled["result"]["revision"] == new_revision
    assert settled["result"]["status"] == ("ready" if setup_succeeds else "failed")
    assert settled["result"]["applied_revision"] == (
        new_revision if setup_succeeds else None
    )
    assert len(entry.options[CONF_RULES]) == 1
    assert panels[PANEL_PATH] is panel
    await client.close()


async def test_notice_definition_updates_action_schema_and_renews_one_request(
    hass, hass_ws_client
) -> None:
    hass.states.async_set(
        "light.strip", STATE_OFF, {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]}
    )
    # Both actions are test doubles. Supply their metadata so get_services
    # does not import unrelated integration dependencies for real light actions.
    for service in (SERVICE_TURN_ON, SERVICE_TURN_OFF):
        hass.services.async_register("light", service, lambda _call: None)
        async_set_service_schema(hass, "light", service, {})
    entry = MockConfigEntry(
        domain=DOMAIN, data={CONF_LIGHTS: ["light.strip"]}, minor_version=2
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    client = await hass_ws_client()

    async def options(message_id):
        await client.send_json({"id": message_id, "type": "get_services"})
        response = await client.receive_json()
        assert response["success"], response
        return response["result"][DOMAIN][SERVICE_RUN_NOTICE]["fields"]["notice_id"][
            "selector"
        ]["select"]["options"]

    async def mutate(message_id, operation, **data):
        await client.send_json(
            {
                "id": message_id,
                "type": f"{DOMAIN}/smart_rules/mutate",
                "entry_id": entry.entry_id,
                "revision": options_revision(entry.options),
                "operation": operation,
                **data,
            }
        )
        response = await client.receive_json()
        assert response["success"], response
        await hass.async_block_till_done()
        return response["result"]["rule"]

    async def run(notice_id):
        return await hass.services.async_call(
            DOMAIN,
            SERVICE_RUN_NOTICE,
            {"notice_id": notice_id},
            blocking=True,
            return_response=True,
        )

    assert await options(1) == []
    rule = await mutate(
        2,
        "create",
        rule={
            "type": "notice",
            "name": "Door",
            "targets": ["light.strip"],
            "duration": 15,
            "priority": 70,
            "rgb_color": [255, 80, 0],
        },
    )
    notice_id = rule["id"]
    assert await options(3) == [{"label": "Door", "value": notice_id}]
    now = utc_now()
    with patch(
        "custom_components.smart_led_manager.coordinator.utc_now", return_value=now
    ):
        request = await run(notice_id)
    runtime = entry.runtime_data
    with patch(
        "custom_components.smart_led_manager.coordinator.utc_now",
        return_value=now + timedelta(seconds=2),
    ):
        assert await run(notice_id) == request
    (pending,) = await runtime.engine.async_requests()
    assert pending.expires_at == now + timedelta(seconds=17)
    assert not pending.persistent
    diagnostics = await runtime.async_diagnostics()
    assert diagnostics["pending_controller_targets"] == []
    assert diagnostics["retained_controller_targets"] == ["light.strip"]
    assert diagnostics["recovery_targets"] == []
    assert diagnostics["unavailable_managed_targets"] == []
    await hass.services.async_call(
        DOMAIN,
        SERVICE_NOTIFY,
        {
            "request_id": "ceiling",
            "targets": ["light.strip"],
            "rgb_color": [0, 0, 255],
            "priority": 100,
            "duration": 60,
        },
        blocking=True,
    )
    assert (await runtime.engine.async_winner("light.strip")).request_id == "ceiling"
    await runtime.engine.async_expire(now + timedelta(seconds=18))
    await runtime.async_cancel("ceiling")
    assert await runtime.engine.async_winner("light.strip") is None
    await mutate(4, "update", rule_id=notice_id, rule={**rule, "name": "Renamed"})
    assert await options(5) == [{"label": "Renamed", "value": notice_id}]
    assert await entry.runtime_data.engine.async_requests() == ()
    assert await run(notice_id) == request
    await mutate(6, "delete", rule_id=notice_id)
    assert await options(7) == []
    assert await entry.runtime_data.engine.async_requests() == ()
    with pytest.raises(ServiceValidationError) as rejected:
        await run(notice_id)
    assert rejected.value.translation_key == "notice_not_found"
    await client.close()


@pytest.mark.parametrize(
    "scenario",
    [
        "preference",
        "rename",
        "delete",
        "duration",
        "disable",
        "retarget",
        "authorization",
        "reload",
        "restart",
        "expire_during_reload",
    ],
)
async def test_notice_lifetime_across_configuration_and_reload(
    hass, hass_ws_client, scenario
) -> None:
    """Only compatible configuration reloads transfer live transient executions."""
    light, side = "light.strip", "light.side"
    for target in (light, side):
        hass.states.async_set(target, STATE_OFF, {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]})
    sent = []

    async def record(call):
        sent.append((call.data["entity_id"], tuple(call.data["rgb_color"])))

    hass.services.async_register("light", SERVICE_TURN_ON, record)
    original = {
        "id": "saved",
        "type": "notice",
        "name": "Aviso",
        "target_selection": {"all_managed": True},
        "rgb_color": [255, 80, 0],
        "priority": 90,
        "duration": 2 if scenario == "expire_during_reload" else 60,
    }
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_LIGHTS: [light, side]},
        options={CONF_RULES: [original], CONF_MIN_COMMAND_INTERVAL: 0.1},
        minor_version=2,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    runtime = entry.runtime_data
    lower = Request(
        request_id="background",
        source="test",
        module="scene",
        name="Fondo vigente",
        targets=frozenset({side}),
        priority=60,
        command=LightCommand(color=(0, 0, 255)),
        persistent=True,
    )
    await runtime.async_submit(lower)

    async def run_saved():
        return await hass.services.async_call(
            DOMAIN,
            SERVICE_RUN_NOTICE,
            {"notice_id": "saved"},
            blocking=True,
            return_response=True,
        )

    started = await run_saved()
    active = await runtime.engine.async_winner(side)
    assert active.request_id == started["request_id"] and not active.persistent
    assert active.expires_at > utc_now()
    assert (light, (255, 80, 0)) in sent and (side, (255, 80, 0)) in sent
    initial_sends = len(sent)

    if scenario in {
        "preference",
        "rename",
        "delete",
        "retarget",
        "authorization",
        "duration",
        "disable",
    }:
        client = await hass_ws_client()
        command = {
            "id": 1,
            "entry_id": entry.entry_id,
            "revision": options_revision(entry.options),
        }
        if scenario in {"preference", "authorization"}:
            kind, item = (
                ("general", {CONF_SHOW_SIDEBAR: False})
                if scenario == "preference"
                else ("lights", {"targets": [side]})
            )
            command.update(
                type=f"{DOMAIN}/admin/mutate", operation="save", kind=kind, item=item
            )
        else:
            edits = {
                "rename": {"name": "Aviso renombrado"},
                "retarget": {"target_selection": {"entities": [side]}},
                "duration": {"duration": 75},
                "disable": {"enabled": False},
            }
            command.update(
                type=f"{DOMAIN}/smart_rules/mutate",
                operation="delete" if scenario == "delete" else "update",
                rule_id="saved",
            )
            if scenario != "delete":
                command["rule"] = {**original, **edits[scenario]}
        await client.send_json(command)
        response = await client.receive_json()
        assert response["success"], response
        await hass.async_block_till_done()
        assert entry.runtime_data.options_revision == response["result"]["revision"]
        await client.close()
    elif scenario == "expire_during_reload":
        initialize = SmartLEDCoordinator.async_initialize

        async def wait_for_expiry(new_runtime):
            assert runtime.status == "stopped"
            await asyncio.sleep(
                max(0.0, (active.expires_at - utc_now()).total_seconds()) + 0.01
            )
            await initialize(new_runtime)

        with patch.object(SmartLEDCoordinator, "async_initialize", wait_for_expiry):
            assert await hass.config_entries.async_reload(entry.entry_id)
        assert active.expires_at <= utc_now()
    elif scenario == "restart":
        assert await hass.config_entries.async_unload(entry.entry_id)
        assert await hass.config_entries.async_setup(entry.entry_id)
    else:
        assert await hass.config_entries.async_reload(entry.entry_id)

    successor = entry.runtime_data
    assert successor is not runtime
    assert runtime.expiry.deadline is None
    assert not runtime.controller.retained_targets
    assert not runtime.controller.pending_targets
    transferred = scenario in {"preference", "rename", "retarget", "authorization"}
    if transferred:
        resumed = await successor.engine.async_winner(side)
        assert resumed.request_id == active.request_id
        assert resumed.activated_at == active.activated_at
        assert resumed.expires_at == active.expires_at
        assert resumed.targets == (
            frozenset({side})
            if scenario in {"retarget", "authorization"}
            else active.targets
        )
        assert resumed.name == ("Aviso renombrado" if scenario == "rename" else "Aviso")
        assert all(color == (255, 80, 0) for _, color in sent[initial_sends:])
    else:
        assert (await successor.engine.async_requests()) == (lower,)
        assert sent[initial_sends:] == [(side, (0, 0, 255))]
    if scenario in {"delete", "disable"}:
        with pytest.raises(ServiceValidationError) as rejected:
            await run_saved()
        assert rejected.value.translation_key == (
            "notice_not_found" if scenario == "delete" else "notice_disabled"
        )
    else:
        assert successor.notice_choices() == [
            {
                "value": "saved",
                "label": "Aviso renombrado" if scenario == "rename" else "Aviso",
            }
        ]
    if scenario in {"retarget", "authorization"}:
        new_run = await run_saved()
        assert new_run["request_id"] == started["request_id"]
        assert new_run["targets"] == [side]
        assert sent[-1] == (side, (255, 80, 0))
    if scenario == "duration":
        await run_saved()
        restarted = await successor.engine.async_winner(side)
        assert restarted.expires_at - restarted.activated_at == timedelta(seconds=75)


@pytest.mark.parametrize(
    "resync,send_fails", [(True, False), (False, False), (True, True)]
)
async def test_temporal_offline_pause_preserves_d1_reconnect_choice(
    hass, resync, send_fails
) -> None:
    target = "light.strip"
    attributes = {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]}
    hass.states.async_set(target, STATE_OFF, attributes)
    sent = []

    async def record(call):
        sent.append(call.data["entity_id"])
        if send_fails and len(sent) == 1:
            raise HomeAssistantError("injected failure while available")

    hass.services.async_register("light", SERVICE_TURN_ON, record)
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_LIGHTS: [target]},
        options={
            CONF_MIN_COMMAND_INTERVAL: 0.1,
            CONF_RECOVERY: {
                **RECOVERY_DEFAULTS,
                "resync": resync,
                "profile": "custom",
                "attempts": 0,
            },
            CONF_RULES: [
                {
                    "id": "timed",
                    "name": "Aviso",
                    "type": "notice",
                    "targets": [target],
                    "rgb_color": [100, 40, 25],
                    "duration": 10,
                    "temporary_policy": "resume",
                    "pause_unavailable": True,
                    "max_wait": 60,
                }
            ],
        },
        minor_version=2,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    runtime = entry.runtime_data
    now = utc_now()
    seconds = 0.0
    runtime.engine._clock = lambda: now + timedelta(seconds=seconds)
    runtime.engine._monotonic = lambda: seconds
    result = await runtime.async_run_notice("timed")
    request_id = result["request_id"]
    assert sent == [target]
    seconds = 3
    assert (await runtime.engine.async_timing_snapshot())[request_id][1] == {target: 7}
    hass.states.async_set(target, STATE_UNAVAILABLE, attributes)
    await hass.async_block_till_done()
    seconds = 20
    balances = (await runtime.engine.async_timing_snapshot())[request_id][1]
    assert balances == {target: 7}
    assert (await runtime.async_diagnostics())["temporary"][0]["state"] == "unavailable"
    hass.states.async_set(target, STATE_OFF, attributes)
    await hass.async_block_till_done()
    assert sent == [target] * (2 if resync else 1)
    seconds = 27
    await runtime._async_expire()
    assert await runtime.engine.async_winner(target) is None
    assert not runtime._availability_tasks


async def test_resume_event_transfers_without_replay_or_store(hass) -> None:
    target = "light.strip"
    hass.states.async_set(target, STATE_OFF, {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]})
    hass.services.async_register("light", SERVICE_TURN_ON, lambda _call: None)
    definition = {
        "id": "timed_event",
        "name": "Evento",
        "type": "event",
        "targets": [target],
        "trigger": {"platform": "event", "event_type": "slm_timing_test"},
        "rgb_color": [150, 10, 20],
        "duration": 10,
        "temporary_policy": "resume",
        "max_wait": 60,
    }
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_LIGHTS: [target]},
        options={CONF_RULES: [definition]},
        minor_version=2,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    runtime = entry.runtime_data
    hass.bus.async_fire("slm_timing_test")
    await hass.async_block_till_done()
    old = await runtime.engine.async_winner(target)
    assert old.request_id == "rule:timed_event"
    assert runtime.rules._event_expiry == {}
    assert await runtime.engine.async_serialize(persistent_only=True) == []
    hass.config_entries.async_update_entry(
        entry, options={CONF_RULES: [{**definition, "name": "Renombrado"}]}
    )
    await hass.async_block_till_done()
    successor = entry.runtime_data
    assert successor is not runtime and runtime.status == "stopped"
    winner = await successor.engine.async_winner(target)
    assert winner.request_id == old.request_id
    assert (
        winner.activated_at == old.activated_at and winner.expires_at == old.expires_at
    )
    assert winner.name == "Renombrado"
    assert successor.rules._event_expiry == {}
    assert await successor.engine.async_serialize(persistent_only=True) == []
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert await entry.runtime_data.engine.async_winner(target) is None


async def test_failed_configuration_reload_cannot_resume_later(hass) -> None:
    target = "light.strip"
    hass.states.async_set(target, STATE_OFF, {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]})
    sent = []

    async def record(call):
        sent.append(call.data["entity_id"])

    hass.services.async_register("light", SERVICE_TURN_ON, record)
    definition = {
        "id": "in-flight",
        "name": "Aviso",
        "type": "notice",
        "targets": [target],
        "rgb_color": [100, 40, 25],
        "duration": 60,
        "temporary_policy": "resume",
    }
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_LIGHTS: [target]},
        options={CONF_RULES: [definition]},
        minor_version=2,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    runtime = entry.runtime_data
    await runtime.async_run_notice(definition["id"])
    assert sent == [target]
    with patch.object(
        type(hass.config_entries),
        "async_forward_entry_setups",
        side_effect=RuntimeError("configured fixture setup failed"),
    ):
        hass.config_entries.async_update_entry(
            entry,
            options={CONF_RULES: [{**definition, "name": "Renombrado"}]},
        )
        await hass.async_block_till_done()
    assert runtime.status == "stopped"
    assert entry.entry_id not in hass.data[DOMAIN]["entries"]
    assert sent == [target]
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert await entry.runtime_data.engine.async_winner(target) is None
    assert sent == [target]


@pytest.mark.parametrize("surface", ["panel", "options"])
@pytest.mark.parametrize("origin", ["saved", "ad_hoc", "both"])
async def test_b4_deletes_off_mode_without_restarting_the_notice(
    hass, hass_ws_client, hass_read_only_access_token, surface, origin
) -> None:
    a, b, c = "light.strip", "light.other", "light.external"
    attributes = {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]}
    for target in (a, b, c):
        hass.states.async_set(target, STATE_OFF, attributes)
    commands = []

    async def record(call):
        target = call.data["entity_id"]
        color = call.data.get("rgb_color")
        commands.append((target, call.service, color))
        hass.states.async_set(
            target, "on" if call.service == SERVICE_TURN_ON else STATE_OFF,
            {**attributes, "rgb_color": color, "brightness": call.data.get("brightness")},
            context=call.context,
        )

    for action in (SERVICE_TURN_ON, SERVICE_TURN_OFF):
        hass.services.async_register("light", action, record)
    off = {"mode_id": "off", "zone_id": "room", "name": "Off", "targets": [a],
           "priority": 60, "turn_on": False, "expose_switch": True}
    retained = {"mode_id": "retained", "zone_id": "other", "name": "Other", "targets": [b],
                "rgb_color": [40, 20, 60], "expose_switch": True}
    saved = {"id": "saved", "type": "notice", "name": "Saved", "targets": [a],
             "rgb_color": [210, 40, 20], "duration": 45, "priority": 85,
             "temporary_policy": "resume", "max_wait": 60}
    entry = MockConfigEntry(domain=DOMAIN, minor_version=2, data={CONF_LIGHTS: [a, b]}, options={
        CONF_ZONES: [{"zone_id": "room", "name": "Room", "targets": [a]},
                     {"zone_id": "other", "name": "Other room", "targets": [b]}],
        CONF_MODES: [off, retained], CONF_RULES: [saved], CONF_MIN_COMMAND_INTERVAL: 0.1,
    })
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    runtime = entry.runtime_data
    await runtime.async_activate_mode("retained")
    await runtime.async_activate_mode("off")
    if origin in {"saved", "both"}:
        await runtime.async_run_notice("saved")
    if origin in {"ad_hoc", "both"}:
        await hass.services.async_call(DOMAIN, SERVICE_NOTIFY, {
            "targets": [a], "request_id": "ad-hoc", "rgb_color": [20, 40, 210],
            "brightness": 127, "duration": 45, "priority": 95, "transition": 1,
        }, blocking=True)
    originals = {request.request_id: request for request in await runtime.engine.async_requests()
                 if request.module == "notification"}
    selected = (await runtime.engine.async_winner(a)).request_id
    timing = await runtime.engine.async_timing_snapshot()
    registry = er.async_get(hass)
    deleted_switch = mode_switch_unique_id(entry.entry_id, "off")
    retained_switch = mode_switch_unique_id(entry.entry_id, "retained")
    assert registry.async_get_entity_id("switch", DOMAIN, deleted_switch)
    before = len(commands)
    if surface == "panel":
        admin = await hass_ws_client()
        reader = await hass_ws_client(access_token=hass_read_only_access_token)
        message = {"type": f"{DOMAIN}/admin/mutate", "entry_id": entry.entry_id,
                   "kind": "mode", "operation": "delete", "item_id": "off",
                   "revision": options_revision(entry.options), "mutation_id": "b4-delete",
                   "selected": True}

        async def send(client, msg_id, fields=None):
            await client.send_json({"id": msg_id, **message, **(fields or {})})
            return await client.receive_json()

        assert (await send(reader, 1))["error"]["code"] == "unauthorized"
        assert (await send(admin, 1, {"selected": False}))["error"]["code"] == "mode_selection_changed"
        assert (await send(admin, 2, {"revision": "obsolete"}))["error"]["code"] == "conflict"
        assert (await send(admin, 3, {"item_id": "absent"}))["error"]["code"] == "mode_not_found"
        assert await runtime.engine.async_winner(a) == originals[selected]
        receipt = (await send(admin, 4))["result"]
        assert receipt["deleted_mode_id"] == "off"
        assert (await send(admin, 5))["result"] == receipt
        assert (await send(admin, 6, {"selected": False}))["error"]["code"] == "conflict"
    else:
        flow = hass.config_entries.options
        step = await flow.async_init(entry.entry_id)
        flow_id = step["flow_id"]
        await flow.async_configure(flow_id, {"next_step_id": "modes"})
        await flow.async_configure(flow_id, {"next_step_id": "delete_mode"})
        assert (await flow.async_configure(flow_id, {"mode_id": "off"}))["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    new = entry.runtime_data
    assert new is not runtime
    assert new.options_revision == options_revision(entry.options)
    restored = {request.request_id: request for request in await new.engine.async_requests()
                if request.module == "notification"}
    assert restored == originals
    assert (await new.engine.async_winner(a)).request_id == selected
    assert new.mode_snapshot()["selected"] == {"other": "retained"}
    assert not registry.async_get_entity_id("switch", DOMAIN, deleted_switch)
    assert registry.async_get_entity_id("switch", DOMAIN, retained_switch)
    assert not any(target == c or (target == a and service == SERVICE_TURN_OFF)
                   for target, service, color in commands[before:])
    assert not any(row["request_id"] in {*originals, "smart_led_manager:mode:off"}
                   for row in await new.storage.async_load())
    if timing:
        for run, (policy, balances, finished) in (await new.engine.async_timing_snapshot()).items():
            assert policy == timing[run][0] and finished == timing[run][2]
            assert 0 < balances[a] <= timing[run][1][a]
    with pytest.raises(ServiceValidationError) as rejected:
        await hass.services.async_call(DOMAIN, "activate_mode", {"mode_id": "off"}, blocking=True)
    assert rejected.value.translation_key == "mode_not_found"
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert await entry.runtime_data.engine.async_winner(a) is None
    assert entry.runtime_data.modes.is_selected("retained")


async def test_b4_handoff_survives_an_intermediate_revision_and_does_not_expand_targets(
    hass,
) -> None:
    a, b, c = "light.strip", "light.other", "light.external"
    for target in (a, b, c):
        hass.states.async_set(target, STATE_OFF, {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]})
    calls = []

    async def record(call):
        calls.append(call.data["entity_id"])

    hass.services.async_register("light", SERVICE_TURN_ON, record)
    entry = MockConfigEntry(domain=DOMAIN, minor_version=2, data={CONF_LIGHTS: [a, b]})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.services.async_call(DOMAIN, "activate", {
        "request_id": "out-of-scope", "targets": [a], "duration": 90,
        "rgb_color": [20, 40, 60], "priority": 10,
    }, blocking=True)
    await hass.services.async_call(DOMAIN, SERVICE_NOTIFY, {
        "request_id": "cancelled", "targets": [a], "duration": 90,
        "rgb_color": [20, 40, 60], "priority": 20,
    }, blocking=True)
    await entry.runtime_data.async_cancel("cancelled")
    await hass.services.async_call(DOMAIN, SERVICE_NOTIFY, {
        "request_id": "still-running", "targets": [a, b], "duration": 90,
        "rgb_color": [180, 5, 60], "brightness": 127, "priority": 90,
    }, blocking=True)
    old = (await entry.runtime_data.engine.async_winner(a)).to_dict()
    old_calls = len(calls)
    forward = type(hass.config_entries).async_forward_entry_setups
    latest = {CONF_LIGHTS: [a, c], CONF_MIN_COMMAND_INTERVAL: 0.2}
    advanced = False

    async def change_while_starting(manager, current, platforms):
        nonlocal advanced
        if current is entry and not advanced:
            advanced = True
            hass.config_entries.async_update_entry(entry, options=latest)
        await forward(manager, current, platforms)

    with patch.object(type(hass.config_entries), "async_forward_entry_setups",
                      autospec=True, side_effect=change_while_starting):
        hass.config_entries.async_update_entry(entry, options={CONF_LIGHTS: [a, b],
                                                               CONF_MIN_COMMAND_INTERVAL: 0.1})
        await hass.async_block_till_done()
    assert advanced and entry.runtime_data.options_revision == options_revision(latest)
    runtime = entry.runtime_data
    assert runtime.targets.authorized == {a, c}
    runs = await runtime.engine.async_requests()
    assert [item.to_dict() for item in runs] == [{**old, "targets": [a]}]
    assert all(target == a for target in calls[old_calls:])
    assert not await runtime.storage.async_load()


@pytest.mark.parametrize("scenario", ["masked", "expired", "collision", "failed"])
async def test_b4_handoff_does_not_revive_or_overwrite_ad_hoc_notices(hass, scenario) -> None:
    target = "light.strip"
    hass.states.async_set(target, STATE_OFF, {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]})
    colors = []

    async def record(call):
        colors.append(tuple(call.data["rgb_color"]))

    hass.services.async_register("light", SERVICE_TURN_ON, record)
    entry = MockConfigEntry(domain=DOMAIN, minor_version=2, data={CONF_LIGHTS: [target]})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    old = entry.runtime_data
    await hass.services.async_call(DOMAIN, SERVICE_NOTIFY, {
        "request_id": "notice", "targets": [target], "duration": 60,
        "rgb_color": [200, 40, 30], "priority": 80,
    }, blocking=True)
    notice = await old.engine.async_winner(target)
    newer = Request(
        request_id="notice" if scenario == "collision" else "mask",
        source="test",
        module="scene",
        name="Current winner",
        targets=frozenset({target}),
        priority=90,
        command=LightCommand(color=(20, 40, 200)),
        persistent=True,
    )
    if scenario == "masked":
        await old.async_submit(newer)
        assert await old.engine.async_winner(target) == newer
    initialize = SmartLEDCoordinator.async_initialize
    restore_run = SmartLEDCoordinator._async_restore_transient_run

    async def initialize_successor(runtime, *, defer_dispatch=False):
        if scenario == "failed":
            raise RuntimeError("B.4 fixture cannot initialize")
        await initialize(runtime, defer_dispatch=defer_dispatch)
        if scenario == "collision":
            await runtime.async_submit(newer)

    async def restore_successor(runtime, item):
        if scenario == "expired":
            with patch("custom_components.smart_led_manager.coordinator.utc_now",
                       return_value=notice.expires_at + timedelta(seconds=1)):
                await restore_run(runtime, item)
        else:
            await restore_run(runtime, item)

    before = len(colors)
    with (
        patch.object(SmartLEDCoordinator, "async_initialize", initialize_successor),
        patch.object(
            SmartLEDCoordinator, "_async_restore_transient_run",
            autospec=True, side_effect=restore_successor,
        ) as restore,
    ):
        hass.config_entries.async_update_entry(entry, options={CONF_SHOW_SIDEBAR: False})
        await hass.async_block_till_done()
        assert restore.await_count == (0 if scenario == "failed" else 1)
    if scenario == "failed":
        assert entry.entry_id not in hass.data[DOMAIN]["entries"]
        assert await hass.config_entries.async_reload(entry.entry_id)
    new = entry.runtime_data
    assert old is not new
    assert (200, 40, 30) not in colors[before:]
    if scenario in {"collision", "masked"}:
        assert await new.engine.async_winner(target) == newer
        if scenario == "masked":
            await new.async_cancel(newer.request_id)
            assert await new.engine.async_winner(target) == notice
    else:
        assert await new.engine.async_winner(target) is None
    assert notice.to_dict() not in await new.storage.async_load()


async def test_native_event_options_write_the_shared_temporal_policy(hass) -> None:
    target = "light.strip"
    entry = MockConfigEntry(
        domain=DOMAIN, data={CONF_LIGHTS: [target]}, minor_version=2
    )
    entry.add_to_hass(hass)
    flow = hass.config_entries.options
    form = await flow.async_init(entry.entry_id)
    await flow.async_configure(form["flow_id"], {"next_step_id": "rules"})
    form = await flow.async_configure(
        form["flow_id"], {"next_step_id": "add_event_rule"}
    )
    fields = probatio.to_field_list(
        form["data_schema"], custom_serializer=cv.custom_serializer
    )
    assert {"temporary_policy", "max_wait", "pause_unavailable"}.issubset(
        field["name"] for field in fields
    )
    output = await flow.async_configure(
        form["flow_id"],
        {
            "name": "Evento temporal",
            "trigger": [{"platform": "event", "event_type": "event_d2_test"}],
            "targets": [target],
            "priority": 70,
            "rgb_color": [120, 30, 40],
            "brightness_intent": "set",
            "brightness_pct": 75,
            "transition": 0,
            "duration": 0.5,
            "temporary_policy": "resume",
            "max_wait": "900",
            "pause_unavailable": True,
        },
    )
    assert output["type"] is FlowResultType.CREATE_ENTRY, output
    (saved,) = entry.options[CONF_RULES]
    assert saved["brightness"] == 191
    assert (
        saved["temporary_policy"],
        saved["max_wait"],
        saved["pause_unavailable"],
    ) == ("resume", 900, True)


async def test_panel_and_native_preferences_share_revision_and_live_ranking(
    hass, hass_ws_client
) -> None:
    """Apply preferences on both surfaces and read the real engine decisions."""
    panels = hass.data.setdefault(frontend.DATA_PANELS, {})
    for light in ("light.strip", "light.side"):
        hass.states.async_set(light, STATE_UNAVAILABLE)
    rules = [
        {
            "id": "saved-notice",
            "type": "notice",
            "name": "Aviso guardado",
            "targets": ["light.strip"],
            "duration": 3,
        }
    ]
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_LIGHTS: ["light.strip", "light.side"]},
        options={
            CONF_RULES: rules,
            CONF_SHOW_SIDEBAR: False,
            CONF_TIE_BREAKER: "oldest",
            CONF_MANUAL_POLICY: "respect",
            CONF_MIN_COMMAND_INTERVAL: 0.45,
            "apiToken": "sensitive-value-from-options",
        },
        minor_version=2,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    client = await hass_ws_client()
    message_id = 0

    async def command(command_type, **values):
        nonlocal message_id
        message_id += 1
        await client.send_json(
            {
                "id": message_id,
                "type": f"{DOMAIN}/{command_type}",
                "entry_id": entry.entry_id,
                **values,
            }
        )
        return await client.receive_json()

    async def read(command_type):
        response = await command(command_type)
        assert response["success"], response
        return response["result"]

    async def save(kind, item, revision):
        return await command(
            "admin/mutate", kind=kind, operation="save", item=item, revision=revision
        )

    initial = await read("admin/get")
    assert initial["admin"]["preferences"] == {
        CONF_SHOW_SIDEBAR: False,
        CONF_TIE_BREAKER: "oldest",
        CONF_MANUAL_POLICY: "respect",
        CONF_MIN_COMMAND_INTERVAL: 0.45,
        CONF_RELEASE_DETECTED_MANUAL_ON_MODE: False,
    }
    assert panels[PANEL_PATH].sidebar_title is None
    now = utc_now() - timedelta(seconds=10)
    for index, (request_id, targets, priority) in enumerate(
        [
            ("z-early", ["light.strip"], 80),
            ("a-middle", ["light.strip", "light.side"], 80),
            ("y-late", ["light.strip"], 80),
            ("0-low", ["light.strip"], 40),
        ]
    ):
        activated = now + timedelta(seconds=index)
        await entry.runtime_data.async_submit(
            Request(
                request_id=request_id,
                source="test",
                module="scene",
                name=request_id,
                targets=frozenset(targets),
                priority=priority,
                persistent=True,
                command=LightCommand(color=(255, 120, 0)),
                activated_at=activated,
                updated_at=activated,
                metadata={"arbitrary": "sensitive-from-metadata"},
            )
        )
    entry.runtime_data._record_recovery_error(
        "light.side", "test", "sensitive-error-message"
    )
    diagnostics = await read("admin/diagnostics")
    runtime = diagnostics["runtime"]
    assert runtime["winners"] == {"light.strip": "z-early", "light.side": "a-middle"}
    assert runtime["request_decisions"]["a-middle"] == {
        "winning_targets": ["light.side"],
        "masked_targets": ["light.strip"],
    }
    assert runtime["request_decisions"]["0-low"]["masked_targets"] == ["light.strip"]
    assert runtime["last_error"] == {"kind": "recovery_failed", "target": "light.side"}
    assert runtime["pending_controller_targets"] == []
    assert runtime["retained_controller_targets"] == ["light.side", "light.strip"]
    assert runtime["unavailable_managed_targets"] == ["light.side", "light.strip"]
    assert runtime["history"]
    assert "sensitive-" not in json.dumps(diagnostics)
    assert diagnostics["entry"]["options"]["apiToken"] == "**REDACTED**"

    flow = await hass.config_entries.options.async_init(entry.entry_id)
    native = await hass.config_entries.options.async_configure(
        flow["flow_id"], {"next_step_id": "advanced"}
    )
    assert native["step_id"] == "advanced"
    desired = {
        CONF_TIE_BREAKER: "newest",
        CONF_MANUAL_POLICY: "temporary",
        CONF_MIN_COMMAND_INTERVAL: 1.05,
        CONF_RELEASE_DETECTED_MANUAL_ON_MODE: True,
    }
    invalid = await save(
        "priorities", {**desired, CONF_MIN_COMMAND_INTERVAL: 1.04}, initial["revision"]
    )
    assert invalid["error"]["code"] == "invalid_command_interval"
    invalid_release = await save(
        "priorities",
        {**desired, CONF_RELEASE_DETECTED_MANUAL_ON_MODE: "true"},
        initial["revision"],
    )
    assert invalid_release["error"]["code"] == "invalid_engine_preference"
    changed = await save("priorities", {**desired, CONF_RULES: []}, initial["revision"])
    assert changed["success"], changed
    await hass.async_block_till_done()
    assert entry.runtime_data.options_revision == changed["result"]["revision"]
    assert entry.options[CONF_RULES] == rules
    assert entry.options[CONF_RELEASE_DETECTED_MANUAL_ON_MODE] is True
    assert entry.runtime_data.release_detected_manual_on_mode is True
    assert not entry.options[CONF_SHOW_SIDEBAR]
    assert (await read("admin/diagnostics"))["runtime"]["winners"][
        "light.strip"
    ] == "y-late"
    stale_native = await hass.config_entries.options.async_configure(
        flow["flow_id"], desired
    )
    assert stale_native["reason"] == "configuration_changed"
    stale_panel = await save("general", {CONF_SHOW_SIDEBAR: True}, initial["revision"])
    assert stale_panel["error"]["code"] == "conflict"

    native_flow = await hass.config_entries.options.async_init(entry.entry_id)
    await hass.config_entries.options.async_configure(
        native_flow["flow_id"], {"next_step_id": "advanced"}
    )
    invalid_native = await hass.config_entries.options.async_configure(
        native_flow["flow_id"], {**desired, CONF_MIN_COMMAND_INTERVAL: 1.06}
    )
    assert invalid_native["errors"]["base"] == "invalid_command_interval"
    saved_native = await hass.config_entries.options.async_configure(
        native_flow["flow_id"],
        {
            **desired,
            CONF_TIE_BREAKER: "lexical",
            CONF_RELEASE_DETECTED_MANUAL_ON_MODE: False,
        },
    )
    assert saved_native["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    current = await read("admin/get")
    assert current["admin"]["preferences"][CONF_TIE_BREAKER] == "lexical"
    assert (
        current["admin"]["preferences"][CONF_RELEASE_DETECTED_MANUAL_ON_MODE] is False
    )
    assert (await read("admin/diagnostics"))["runtime"]["winners"][
        "light.strip"
    ] == "a-middle"
    general = await save(
        "general",
        {CONF_SHOW_SIDEBAR: True, CONF_TIE_BREAKER: "newest"},
        current["revision"],
    )
    assert general["success"], general
    await hass.async_block_till_done()
    assert panels[PANEL_PATH].sidebar_title == "Smart LED Manager"
    assert entry.options[CONF_TIE_BREAKER] == "lexical"
    assert entry.options[CONF_RULES] == rules
    await client.close()


@pytest.fixture
async def manual_mode_setup(hass):
    """Create a real entry with one partly overlapping zone and a separate zone."""
    a, b, c = "light.strip", "light.side", "light.desk"
    attributes = {
        ATTR_SUPPORTED_COLOR_MODES: ["rgb"],
        "color_mode": "rgb",
        ATTR_BRIGHTNESS: 180,
    }
    for target in (a, b, c):
        hass.states.async_set(
            target, STATE_ON, {**attributes, "rgb_color": [0, 255, 0]}
        )
    commands = []

    async def apply(call):
        target = call.data["entity_id"]
        commands.append((target, tuple(call.data["rgb_color"])))
        hass.states.async_set(
            target,
            STATE_ON,
            {
                **attributes,
                "rgb_color": call.data["rgb_color"],
                ATTR_BRIGHTNESS: call.data.get(ATTR_BRIGHTNESS, 180),
            },
            context=call.context,
        )

    hass.services.async_register("light", SERVICE_TURN_ON, apply)

    async def setup(policy, enabled):
        entry = MockConfigEntry(
            domain=DOMAIN,
            data={CONF_LIGHTS: [a, b, c]},
            options={
                CONF_MANUAL_POLICY: policy,
                CONF_MIN_COMMAND_INTERVAL: 0.1,
                CONF_ZONES: [
                    {"zone_id": "room", "name": "Room", "targets": [a, b]},
                    {"zone_id": "office", "name": "Office", "targets": [c]},
                ],
                CONF_MODES: [
                    {
                        "mode_id": "base",
                        "zone_id": "room",
                        "name": "Base",
                        "targets": [a, b],
                        "rgb_color": [0, 0, 255],
                        "priority": 40,
                    },
                    {
                        "mode_id": "reading",
                        "zone_id": "room",
                        "name": "Reading",
                        "targets": [a],
                        "rgb_color": [255, 0, 0],
                        "priority": 45,
                        "expose_switch": True,
                    },
                ],
                **(
                    {CONF_RELEASE_DETECTED_MANUAL_ON_MODE: enabled}
                    if enabled is not None
                    else {}
                ),
            },
            minor_version=2,
        )
        entry.add_to_hass(hass)
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
        return entry

    async def detect(*targets, color=(170, 40, 210)):
        for target in targets:
            hass.states.async_set(target, STATE_ON, {**attributes, "rgb_color": color})
        await hass.async_block_till_done()

    return setup, detect, commands, a, b, c


@pytest.mark.parametrize(
    ("route", "same_mode", "policy", "enabled"),
    [
        ("action", False, "respect", None),
        ("switch", True, "respect", False),
        ("action", False, "temporary", True),
        ("panel", False, "respect", True),
        ("selector", True, "respect", True),
        ("switch", True, "respect", True),
        ("action", False, "respect", True),
        ("zone_action", True, "respect", True),
        ("script", True, "respect", True),
    ],
)
async def test_mode_activation_releases_only_detected_manual_in_its_targets(
    hass, hass_ws_client, manual_mode_setup, route, same_mode, policy, enabled
):
    setup, detect, commands, a, b, c = manual_mode_setup
    entry = await setup(policy, enabled)
    runtime = entry.runtime_data
    await runtime.async_activate_mode("reading" if same_mode else "base")
    await detect(a, b, c)
    detected = f"manual:detected:{a}"
    assert (await runtime.engine.async_winner(a)).request_id == detected
    originals = {
        request.request_id: request for request in await runtime.engine.async_requests()
    }
    assert originals[detected].priority == 60
    commands.clear()

    registry = er.async_get(hass)
    switch = registry.async_get_entity_id(
        "switch", DOMAIN, mode_switch_unique_id(entry.entry_id, "reading")
    )
    select = registry.async_get_entity_id(
        "select", DOMAIN, zone_select_unique_id(entry.entry_id, "room")
    )
    if same_mode and route == "switch":
        # A native turn_on must reach the entity even when its state is already on.
        assert hass.states.get(switch).state == STATE_ON

    async def activate():
        if route == "panel":
            client = await hass_ws_client()
            await client.send_json(
                {
                    "id": 1,
                    "type": f"{DOMAIN}/admin/mode",
                    "entry_id": entry.entry_id,
                    "revision": options_revision(entry.options),
                    "mode_id": "reading",
                    "active": True,
                }
            )
            response = await client.receive_json()
            await client.close()
            assert response["success"], response
        else:
            service_domain, service, data = {
                "selector": (
                    "select",
                    "select_option",
                    {"entity_id": select, "option": "Reading"},
                ),
                "switch": ("switch", "turn_on", {"entity_id": switch}),
                "action": (DOMAIN, "activate_mode", {"mode_id": "reading"}),
                "zone_action": (
                    DOMAIN,
                    "set_zone_mode",
                    {"zone_id": "room", "mode_id": "reading"},
                ),
                "script": ("script", "manual_mode", {}),
            }[route]
            await hass.services.async_call(service_domain, service, data, blocking=True)
        await hass.async_block_till_done()

    if route == "script":
        assert await async_setup_component(
            hass,
            "script",
            {
                "script": {
                    "manual_mode": {
                        "sequence": [
                            {
                                "action": f"{DOMAIN}.activate_mode",
                                "data": {"mode_id": "reading"},
                            }
                        ]
                    }
                }
            },
        )
    await activate()
    effective = bool(enabled and policy == "respect")
    mode_id = runtime.modes.request_id("reading")
    assert runtime.modes.is_selected("reading")
    assert (await runtime.engine.async_winner(a)).request_id == (
        mode_id if effective else detected
    )
    saved = {
        request.request_id: request for request in await runtime.engine.async_requests()
    }
    assert (detected not in saved) == effective
    for target in (b, c):
        request_id = f"manual:detected:{target}"
        assert saved[request_id] == originals[request_id]
    assert commands == ([(a, (255, 0, 0))] if effective else [])
    if effective and same_mode:
        assert saved[mode_id] == originals[mode_id]
    commands.clear()
    await activate()
    assert not commands
    assert {
        request.request_id: request for request in await runtime.engine.async_requests()
    } == saved

    if route == "switch" and effective:
        assert detected not in {
            item["request_id"] for item in await runtime.storage.async_load()
        }
        assert await hass.config_entries.async_reload(entry.entry_id)
        await hass.async_block_till_done()
        runtime = entry.runtime_data
        assert runtime.release_detected_manual_on_mode is True
        assert (await runtime.engine.async_winner(a)).request_id == mode_id
        await detect(a, color=(100, 180, 30))
        assert (await runtime.engine.async_winner(a)).request_id == detected
        # A new, legitimate override survives an ordinary reload; mode restore
        # is not an explicit activation.
        assert await hass.config_entries.async_reload(entry.entry_id)
        await hass.async_block_till_done()
        assert (await entry.runtime_data.engine.async_winner(a)).request_id == detected


async def test_mode_manual_release_keeps_explicit_rule_and_notice_intents(
    hass, manual_mode_setup
):
    setup, detect, commands, a, b, c = manual_mode_setup
    entry = await setup("respect", True)
    runtime = entry.runtime_data
    await runtime.async_activate_mode("base")
    await detect(a, b, c)
    await runtime.async_set_manual_override(
        frozenset({a}),
        enabled=True,
        command=LightCommand(color=(255, 255, 0)),
        priority=65,
    )
    now = utc_now()
    rule = Request(
        request_id="rule:test",
        source="test",
        name="Rule",
        module="rule",
        targets=frozenset({a}),
        priority=55,
        command=LightCommand(color=(255, 0, 255)),
        activated_at=now,
        updated_at=now,
    )
    await runtime.async_submit(rule)
    await hass.services.async_call(
        DOMAIN,
        SERVICE_NOTIFY,
        {
            "request_id": "mr-notice",
            "targets": [a],
            "rgb_color": [0, 255, 255],
            "priority": 95,
            "duration": 120,
        },
        blocking=True,
    )
    previous = {
        request.request_id: request for request in await runtime.engine.async_requests()
    }
    assert previous[f"manual:detected:{a}"].priority == 60
    await runtime.async_deactivate_mode("base")
    assert f"manual:detected:{a}" in {
        request.request_id for request in await runtime.engine.async_requests()
    }
    commands.clear()
    await runtime.async_activate_mode("reading")
    current = {
        request.request_id: request for request in await runtime.engine.async_requests()
    }
    assert f"manual:detected:{a}" not in current
    for key in (
        f"manual:{a}",
        f"manual:detected:{b}",
        f"manual:detected:{c}",
        rule.request_id,
        "mr-notice",
    ):
        assert current[key] == previous[key]
    assert not commands
    assert (await runtime.engine.async_winner(a)).request_id == "mr-notice"
    await runtime.async_cancel("mr-notice")
    assert (await runtime.engine.async_winner(a)).request_id == f"manual:{a}"


async def test_template_unit_is_validated_and_persisted_through_the_existing_catalog(
    hass, hass_ws_client
) -> None:
    hass.states.async_set(
        "light.strip", STATE_OFF, {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]}
    )
    hass.states.async_set(
        "sensor.draw", "100", {"device_class": "power", "unit_of_measurement": "W"}
    )
    hass.states.async_set(
        "sensor.total", "2", {"device_class": "energy", "unit_of_measurement": "kWh"}
    )
    entry = MockConfigEntry(
        domain=DOMAIN, data={CONF_LIGHTS: ["light.strip"]}, minor_version=2
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    client = await hass_ws_client()
    request = {"entry_id": entry.entry_id, "type": f"{DOMAIN}/smart_rules/get"}
    await client.send_json({**request, "id": 1})
    catalog = (await client.receive_json())["result"]
    assert catalog["selections"]["template_sources"] == {
        "sensor.draw": "power",
        "sensor.total": "energy",
    }
    rule = {
        "name": "Power",
        "type": "numeric",
        "category": "power",
        "source": "sensor.draw",
        "source_unit": "kW",
        "enabled": False,
        "targets": ["light.strip"],
        "points": [
            {"value": 0, "rgb": [0, 0, 255]},
            {"value": 400, "rgb": [255, 0, 0]},
        ],
        "activation": {"operator": "above", "threshold": 10, "hysteresis": 2},
    }
    mutate = {
        **request,
        "type": f"{DOMAIN}/smart_rules/mutate",
        "operation": "create",
        "revision": catalog["revision"],
    }
    await client.send_json({**mutate, "id": 2, "rule": rule})
    assert (await client.receive_json())["error"]["code"] == "rule_unit_changed"
    assert not entry.options.get(CONF_RULES)
    rule["source_unit"] = "W"
    await client.send_json({**mutate, "id": 3, "rule": rule})
    saved = (await client.receive_json())["result"]
    await hass.async_block_till_done()
    assert entry.runtime_data.options_revision == saved["revision"]
    await client.send_json({**request, "id": 4})
    (persisted,) = (await client.receive_json())["result"]["rules"]
    assert persisted["category"] == "power"
    assert persisted["rule"]["id"] == saved["rule"]["id"]
    assert persisted["rule"]["source_unit"] == "W"
    assert persisted["rule"]["activation"]["hysteresis"] == 2
    await client.close()


async def test_admin_center_reuses_config_entry_and_exclusive_mode_engine(
    hass, hass_ws_client
) -> None:
    """Drive the new panel's WebSocket contracts against a real HA runtime."""
    for entity in ("light.strip", "light.desk"):
        hass.states.async_set(entity, STATE_OFF, {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]})
    hass.states.async_set("light.group", STATE_OFF, {"entity_id": ["light.strip"]})
    sent = []

    async def record(call):
        entities = call.data["entity_id"]
        sent.extend([entities] if isinstance(entities, str) else entities)

    hass.services.async_register("light", SERVICE_TURN_ON, record)
    entry = MockConfigEntry(
        domain=DOMAIN, data={CONF_LIGHTS: ["light.strip"]}, minor_version=2
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    client = await hass_ws_client()
    area = ar.async_get(hass).async_create("Office")
    msg_id = 0

    async def cmd(command, **data):
        nonlocal msg_id
        msg_id += 1
        await client.send_json(
            {
                "id": msg_id,
                "type": f"{DOMAIN}/admin/{command}",
                "entry_id": entry.entry_id,
                **data,
            }
        )
        return await client.receive_json()

    async def mutate(kind, operation, **data):
        result = await cmd(
            "mutate",
            kind=kind,
            operation=operation,
            revision=options_revision(entry.options),
            **data,
        )
        assert result["success"], result
        await hass.async_block_till_done()
        assert entry.runtime_data.options_revision == result["result"]["revision"]
        return result["result"]["item"]

    original = (await cmd("get"))["result"]["admin"]
    assert original["managed"] == ["light.strip"]
    assert {light["entity_id"] for light in original["lights"]} == {
        "light.strip",
        "light.desk",
    }
    group = await cmd(
        "mutate",
        kind="lights",
        operation="save",
        revision=options_revision(entry.options),
        item={"targets": ["light.group"]},
    )
    assert group["error"]["code"] == "group_not_authorized"
    await mutate("lights", "save", item={"targets": ["light.strip", "light.desk"]})

    zone = await mutate(
        "zone",
        "create",
        item={"name": "Office", "targets": ["light.strip"], "area_id": area.id},
    )
    zone_id = zone["zone_id"]
    first = await mutate(
        "mode",
        "create",
        item={
            "name": "Cinema",
            "zone_id": zone_id,
            "targets": ["light.strip"],
            "rgb_color": [40, 20, 255],
            "expose_switch": True,
        },
    )
    second = await mutate(
        "mode",
        "create",
        item={
            "name": "Reading",
            "zone_id": zone_id,
            "targets": ["light.strip"],
            "rgb_color": [255, 204, 128],
        },
    )
    registry = er.async_get(hass)
    unique_id = mode_switch_unique_id(entry.entry_id, first["mode_id"])
    switch_id = registry.async_get_entity_id("switch", DOMAIN, unique_id)
    assert switch_id
    changed = await mutate("zone", "update", item_id=zone_id, item={"name": "Studio"})
    assert changed["zone_id"] == zone_id and changed["area_id"] == area.id
    assert registry.async_get_entity_id("switch", DOMAIN, unique_id) == switch_id

    denied = await cmd(
        "mutate",
        kind="zone",
        operation="delete",
        revision=options_revision(entry.options),
        item_id=zone_id,
    )
    assert denied["error"]["code"] == "zone_has_modes"
    stale = await cmd(
        "mutate",
        kind="zone",
        operation="update",
        revision=options_revision({}),
        item_id=zone_id,
        item={"name": "Old"},
    )
    assert stale["error"]["code"] == "conflict"

    for mode in (first, second):
        result = await cmd(
            "mode",
            revision=options_revision(entry.options),
            mode_id=mode["mode_id"],
            active=True,
        )
        assert (
            result["result"]["status"][zone_id]["selected_mode_id"] == mode["mode_id"]
        )
    assert set(sent) == {"light.strip"}
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    persisted = (await cmd("get"))["result"]["admin"]
    assert persisted["status"][zone_id]["selected_mode_id"] == second["mode_id"]
    assert registry.async_get_entity_id("switch", DOMAIN, unique_id) == switch_id

    cleared = await cmd(
        "mode",
        revision=options_revision(entry.options),
        mode_id=second["mode_id"],
        active=False,
    )
    assert cleared["result"]["status"][zone_id]["selected_mode_id"] is None
    for mode in (first, second):
        await mutate("mode", "delete", item_id=mode["mode_id"], selected=False)
    await mutate("zone", "delete", item_id=zone_id)
    assert (await cmd("get"))["result"]["admin"]["zones"] == []
    await client.close()


async def test_b5_publishes_selector_metadata_for_all_catalog_mutations(hass, hass_ws_client) -> None:
    a, b, empty_target = "light.strip", "light.side", "light.extra"
    for light in (a, b, empty_target):
        hass.states.async_set(light, STATE_OFF, {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]})
    entry = MockConfigEntry(domain=DOMAIN, minor_version=2, data={CONF_LIGHTS: [a, b, empty_target]})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    client = await hass_ws_client()

    async def choices(service, field):
        await client.send_json_auto_id({"type": "get_services"})
        response = await client.receive_json()
        assert response["success"]
        field = response["result"][DOMAIN][service]["fields"][field]
        return {item["value"]: item["label"] for item in field["selector"]["select"]["options"]}

    async def mutate(route, operation, **fields):
        await client.send_json_auto_id({
            "type": f"{DOMAIN}/{route}/mutate", "entry_id": entry.entry_id,
            "revision": options_revision(entry.options), "operation": operation, **fields,
        })
        response = await client.receive_json()
        assert response["success"], response
        await hass.async_block_till_done()
        assert entry.runtime_data.options_revision == response["result"]["revision"]
        return response["result"]

    zone_a = (await mutate("admin", "create", kind="zone", item={"name": "Sala", "targets": [a]}))["item"]
    zone_b = (await mutate("admin", "create", kind="zone", item={"name": "Cocina", "targets": [b]}))["item"]
    zone_empty = (await mutate("admin", "create", kind="zone", item={"name": "Libre", "targets": [empty_target]}))["item"]
    assert await choices("set_zone_mode", "zone_id") == {
        zone_a["zone_id"]: "Sala", zone_b["zone_id"]: "Cocina", zone_empty["zone_id"]: "Libre",
    }
    modes = []
    for zone in (zone_a, zone_b):
        result = await mutate("admin", "create", kind="mode", item={
            "name": "Cine", "zone_id": zone["zone_id"], "targets": zone["targets"],
        })
        modes.append(result["item"]["mode_id"])

    async def check_modes(labels):
        for action in ("activate_mode", "deactivate_mode", "set_zone_mode"):
            assert await choices(action, "mode_id") == labels

    await check_modes({modes[0]: "Cine — Sala", modes[1]: "Cine — Cocina"})
    await mutate("admin", "update", kind="mode", item_id=modes[0], item={"name": "Lectura"})
    await mutate("admin", "update", kind="zone", item_id=zone_a["zone_id"], item={"name": "Estudio"})
    await check_modes({modes[0]: "Lectura — Estudio", modes[1]: "Cine — Cocina"})
    await mutate("admin", "delete", kind="mode", item_id=modes[0], selected=False)
    await mutate("admin", "delete", kind="zone", item_id=zone_empty["zone_id"])
    await check_modes({modes[1]: "Cine — Cocina"})
    assert await choices("set_zone_mode", "zone_id") == {zone_a["zone_id"]: "Estudio", zone_b["zone_id"]: "Cocina"}
    rule = (await mutate("smart_rules", "create", rule={
        "type": "notice", "name": "Aviso B.5", "targets": [a], "rgb_color": [5, 25, 90], "duration": 5,
    }))["rule"]
    assert await choices("run_notice", "notice_id") == {rule["id"]: rule["name"]}
    await mutate("smart_rules", "update", rule_id=rule["id"], rule={**rule, "name": "Aviso editado"})
    assert await choices("run_notice", "notice_id") == {rule["id"]: "Aviso editado"}
    await mutate("smart_rules", "delete", rule_id=rule["id"])
    assert await choices("run_notice", "notice_id") == {}
    await client.close()


async def test_native_mode_actions_and_script_keep_stable_ids(hass) -> None:
    """Native scripts can select independent modes without creating switches."""
    studio = {"zone_id": "studio", "name": "Estudio", "targets": ["light.strip"]}
    office = {"zone_id": "office", "name": "Oficina", "targets": ["light.office"]}
    cinema = {
        "mode_id": "cinema",
        "name": "Cine",
        **{key: studio[key] for key in ("zone_id", "targets")},
    }
    office_cinema = {
        "mode_id": "office-cinema",
        "name": "Cine",
        **{key: office[key] for key in ("zone_id", "targets")},
    }
    for light in ("light.strip", "light.office", "light.main"):
        hass.states.async_set(light, STATE_ON, {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]})
    external_calls = []

    async def record(call):
        if call.data["entity_id"] == "light.main":
            external_calls.append("light.main")

    hass.services.async_register("light", SERVICE_TURN_OFF, record)
    hass.services.async_register("light", SERVICE_TURN_ON, lambda _call: None)
    for service in (SERVICE_TURN_ON, SERVICE_TURN_OFF):
        async_set_service_schema(hass, "light", service, {})
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_LIGHTS: ["light.strip", "light.office"]},
        options={CONF_ZONES: [studio, office], CONF_MODES: [cinema, office_cinema]},
        minor_version=2,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    assert await async_setup_component(
        hass,
        "script",
        {
            "script": {
                "room": {
                    "sequence": [
                        {
                            "action": "light.turn_off",
                            "data": {"entity_id": "light.main"},
                        },
                        {
                            "action": f"{DOMAIN}.activate_mode",
                            "data": {"mode_id": "cinema"},
                        },
                    ],
                }
            }
        },
    )
    await hass.async_block_till_done()

    async def mode_field(operation):
        services = await async_get_all_descriptions(hass)
        return services[DOMAIN][operation]["fields"]["mode_id"]

    async def action(operation, **data):
        await hass.services.async_call(DOMAIN, operation, data, blocking=True)

    field = await mode_field("activate_mode")
    assert field["required"]
    assert field["selector"]["select"]["options"] == [
        {"value": "cinema", "label": "Cine — Estudio"},
        {"value": "office-cinema", "label": "Cine — Oficina"},
    ]
    assert not (await mode_field("set_zone_mode"))["required"]
    assert not er.async_get(hass).async_get_entity_id(
        "switch", DOMAIN, mode_switch_unique_id(entry.entry_id, "cinema")
    )
    with pytest.raises(ServiceValidationError) as wrong_zone:
        await action("set_zone_mode", zone_id="office", mode_id="cinema")
    assert wrong_zone.value.translation_key == "mode_not_in_zone"
    await action("set_zone_mode", zone_id="office", mode_id="office-cinema")
    await hass.services.async_call("script", "room", {}, blocking=True)
    await hass.async_block_till_done()
    assert hass.states.get("script.room").state == STATE_OFF
    assert external_calls == ["light.main"]
    modes = entry.runtime_data.modes
    assert modes.is_selected("cinema") and modes.is_selected("office-cinema")
    await action(
        SERVICE_NOTIFY,
        request_id="priority-over-cinema",
        targets=["light.strip"],
        rgb_color=[255, 0, 0],
        priority=90,
        duration=30,
    )
    assert (await entry.runtime_data.engine.async_winner("light.strip")).request_id == (
        "priority-over-cinema"
    )
    await action(SERVICE_CANCEL, request_id="priority-over-cinema")
    assert modes.is_selected("cinema")
    assert external_calls == ["light.main"]
    before = await entry.runtime_data.engine.async_requests()
    await action("activate_mode", mode_id="cinema")
    assert await entry.runtime_data.engine.async_requests() == before
    await action("set_zone_mode", zone_id="office")
    await action("deactivate_mode", mode_id="office-cinema")
    assert modes.is_selected("cinema") and not modes.is_selected("office-cinema")

    renamed = {**cinema, "name": "Película"}
    hass.config_entries.async_update_entry(
        entry,
        options={
            **entry.options,
            CONF_MODES: [renamed, office_cinema],
            CONF_ZONES: [{**studio, "name": "Sala"}, office],
        },
    )
    await hass.async_block_till_done()
    assert (await mode_field("deactivate_mode"))["selector"]["select"]["options"][
        0
    ] == {
        "value": "cinema",
        "label": "Película — Sala",
    }
    await action("deactivate_mode", mode_id="cinema")
    await hass.services.async_call("script", "room", {}, blocking=True)
    await hass.async_block_till_done()
    assert entry.runtime_data.modes.is_selected("cinema")
    assert external_calls == ["light.main", "light.main"]
    hass.config_entries.async_update_entry(
        entry,
        options={
            **entry.options,
            CONF_MODES: [office_cinema],
        },
    )
    await hass.async_block_till_done()
    with pytest.raises(ServiceValidationError) as deleted:
        await action("activate_mode", mode_id="cinema")
    assert deleted.value.translation_key == "mode_not_found"
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert (await mode_field("activate_mode"))["selector"]["select"]["options"] == []


async def test_mode_switch_keeps_registry_customizations(hass) -> None:
    """Aliases added by the mode coexist with Home Assistant customizations."""
    hass.states.async_set(
        "light.strip", STATE_OFF, {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]}
    )
    hass.services.async_register("light", SERVICE_TURN_ON, lambda _call: None)
    mode = {
        "mode_id": "cinema",
        "zone_id": "living",
        "name": "Cine",
        "targets": ["light.strip"],
        "expose_switch": True,
        "switch_include_zone": True,
        "switch_aliases": ["  Cine  sala ", "cine sala", ""],
    }
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_LIGHTS: ["light.strip"]},
        minor_version=2,
        options={
            CONF_ZONES: [
                {"zone_id": "living", "name": "Sala", "targets": ["light.strip"]}
            ],
            CONF_MODES: [mode],
            CONF_RULES: [
                {
                    "id": "paused-notice",
                    "type": "notice",
                    "name": "Aviso de prueba",
                    "targets": ["light.strip"],
                    "rgb_color": [255, 0, 0],
                    "duration": 60,
                    "temporary_policy": "resume",
                    "max_wait": 300,
                }
            ],
        },
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    registry = er.async_get(hass)
    unique_id = mode_switch_unique_id(entry.entry_id, "cinema")
    entity_id = registry.async_get_entity_id("switch", DOMAIN, unique_id)
    row = registry.async_get(entity_id)
    assert row.original_name == "Cine — Sala"
    assert [alias for alias in row.aliases if isinstance(alias, str)] == ["Cine sala"]
    await hass.services.async_call(
        DOMAIN, SERVICE_RUN_NOTICE, {"notice_id": "paused-notice"}, blocking=True
    )
    running = await entry.runtime_data.engine.async_winner("light.strip")
    customized_id = "switch.personalizado"
    registry.async_update_entity(
        entity_id,
        new_entity_id=customized_id,
        name="Mi cine",
        aliases=["Sala privada"],
    )
    await hass.async_block_till_done()

    async def configure(**updates):
        assert hass.config_entries.async_update_entry(
            entry,
            options={
                **entry.options,
                CONF_MODES: [{**entry.options[CONF_MODES][0], **updates}],
            },
        )
        await hass.async_block_till_done()
        assert (
            registry.async_get_entity_id("switch", DOMAIN, unique_id) == customized_id
        )
        return registry.async_get(customized_id)

    renamed = await configure(switch_name="  Película   familiar ")
    assert renamed.aliases == ["Sala privada"]
    assert renamed.original_name == "Película familiar"
    resumed = await entry.runtime_data.engine.async_winner("light.strip")
    assert resumed.request_id == running.request_id
    assert resumed.activated_at == running.activated_at
    assert (await configure(expose_switch=False)).name == "Mi cine"
    row = await configure(
        expose_switch=True, switch_aliases=["Sala privada", "Cine familiar"]
    )
    assert row.name == "Mi cine"
    assert row.original_name == "Película familiar"
    assert row.aliases == ["Sala privada", "Cine familiar"]
    assert (await configure(switch_aliases=[])).aliases == ["Sala privada"]


@pytest.mark.parametrize("resync", [False, True])
async def test_off_mode_recovers_conditionally_without_any_on_order(
    hass, resync
) -> None:
    target = "light.strip"
    attributes = {
        ATTR_SUPPORTED_COLOR_MODES: ["rgb"],
        ATTR_SUPPORTED_FEATURES: LightEntityFeature.TRANSITION,
        ATTR_BRIGHTNESS: 200,
        "rgb_color": (255, 0, 0),
    }
    hass.states.async_set(target, STATE_UNAVAILABLE, attributes)
    calls = []

    async def send(call):
        calls.append((call.service, dict(call.data)))
        hass.states.async_set(target, STATE_OFF, attributes)

    for service in (SERVICE_TURN_ON, SERVICE_TURN_OFF):
        hass.services.async_register("light", service, send)
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_LIGHTS: [target]},
        minor_version=2,
        options={
            CONF_ZONES: [{"zone_id": "room", "name": "Sala", "targets": [target]}],
            CONF_MODES: [
                {
                    "mode_id": "off",
                    "zone_id": "room",
                    "name": "Apagado",
                    "targets": [target],
                    "turn_on": False,
                    "allow_turn_on": False,
                    "rgb_color": [0, 255, 0],
                    "animation": "blink",
                    "transition": 0.25,
                    "expose_switch": True,
                }
            ],
            CONF_RECOVERY: {**RECOVERY_DEFAULTS, "resync": resync},
        },
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.services.async_call(
        DOMAIN, "activate_mode", {"mode_id": "off"}, blocking=True
    )
    await hass.async_block_till_done()
    assert calls == []
    hass.states.async_set(target, STATE_ON, attributes)
    await hass.async_block_till_done()
    assert calls == (
        [(SERVICE_TURN_OFF, {"entity_id": target, "transition": 0.25})]
        if resync
        else []
    )
    assert hass.states.get(target).state == (STATE_OFF if resync else STATE_ON)
    mode_switch = er.async_get(hass).async_get_entity_id(
        "switch", DOMAIN, mode_switch_unique_id(entry.entry_id, "off")
    )
    assert hass.states.get(mode_switch).state == STATE_ON
    runtime = entry.runtime_data
    assert runtime.modes.is_selected("off")
    assert not runtime.animations.active_targets
    before = list(calls)
    await hass.services.async_call(
        DOMAIN, "deactivate_mode", {"mode_id": "off"}, blocking=True
    )
    await hass.async_block_till_done()
    assert calls == before
    assert hass.states.get(mode_switch).state == STATE_OFF


@pytest.mark.parametrize("interruption", ["reconnect", "reload"])
async def test_off_selection_websocket_completes_when_its_sender_is_cancelled(
    hass, hass_ws_client, interruption
) -> None:
    target = "light.strip"
    attrs = {ATTR_SUPPORTED_COLOR_MODES: ["rgb"]}
    hass.states.async_set(target, STATE_ON, attrs)
    started = asyncio.Event()
    cancelled = asyncio.Event()
    release = asyncio.Event()
    sends = []

    async def turn_off(_call):
        sends.append(monotonic())
        if len(sends) == 1:
            started.set()
            try:
                await release.wait()
            except asyncio.CancelledError:
                cancelled.set()
                raise
        hass.states.async_set(target, STATE_OFF, attrs)

    hass.services.async_register("light", SERVICE_TURN_OFF, turn_off)
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_LIGHTS: [target]},
        minor_version=2,
        options={
            CONF_MIN_COMMAND_INTERVAL: 0.1,
            CONF_ZONES: [{"zone_id": "room", "name": "Sala", "targets": [target]}],
            CONF_MODES: [
                {
                    "mode_id": "off",
                    "zone_id": "room",
                    "name": "Apagado",
                    "targets": [target],
                    "turn_on": False,
                    "expose_switch": True,
                }
            ],
        },
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    previous = entry.runtime_data
    client = await hass_ws_client()

    async def select(command_id, active):
        await client.send_json(
            {
                "id": command_id,
                "type": f"{DOMAIN}/admin/mode",
                "entry_id": entry.entry_id,
                "revision": options_revision(entry.options),
                "mode_id": "off",
                "active": active,
            }
        )

    reload_task = None
    try:
        await select(1, True)
        await asyncio.wait_for(started.wait(), timeout=3)
        if interruption == "reconnect":
            hass.states.async_set(target, STATE_UNAVAILABLE, attrs)
            hass.states.async_set(target, STATE_ON, attrs)
        else:
            reload_task = asyncio.create_task(
                hass.config_entries.async_reload(entry.entry_id)
            )
        await asyncio.wait_for(cancelled.wait(), timeout=3)
        result = await asyncio.wait_for(client.receive_json(), timeout=3)
        assert result["id"] == 1
        assert result["success"]
        if reload_task is not None:
            assert await asyncio.wait_for(reload_task, timeout=3)
            assert entry.runtime_data is not previous
            assert not previous.controller.pending_targets
        await hass.async_block_till_done()
        assert hass.states.get(target).state == STATE_OFF
        assert len(sends) == 2
        assert sends[1] - sends[0] >= 0.09
        assert entry.runtime_data.modes.is_selected("off")
        mode_switch = er.async_get(hass).async_get_entity_id(
            "switch", DOMAIN, mode_switch_unique_id(entry.entry_id, "off")
        )
        assert hass.states.get(mode_switch).state == STATE_ON
        await select(2, False)
        result = await asyncio.wait_for(client.receive_json(), timeout=3)
        assert result["id"] == 2
        assert result["success"]
        assert not entry.runtime_data.modes.is_selected("off")
        assert not entry.runtime_data.animations.active_targets
        assert not entry.runtime_data.controller.pending_targets
    finally:
        release.set()
        if reload_task is not None and not reload_task.done():
            reload_task.cancel()
            await asyncio.gather(reload_task, return_exceptions=True)


async def test_official_bus_button_and_event_entity_triggers_do_not_replay(
    hass,
) -> None:
    assert await async_setup_component(hass, "homeassistant", {})
    events = []

    async def submit(request):
        events.append(request)

    async def cancel(_):
        pass

    guard = {"type": "state", "entity_id": "input_boolean.permission", "state": "on"}
    triggers = {
        "bus": {"platform": "event", "event_type": "slm_test_c1"},
        "button": {"platform": "state", "entity_id": "input_button.lab", "to": None},
        "event": {"platform": "state", "entity_id": "event.lab", "to": None},
    }
    rules = [
        {
            "id": name,
            "name": name,
            "type": "event",
            "trigger": trigger,
            "targets": ["light.strip"],
            "duration": 8,
            "conditions": guard,
        }
        for name, trigger in triggers.items()
    ]
    states = hass.states
    states.async_set("input_boolean.permission", "off")
    states.async_set("input_button.lab", "2026-11-24T14:00:00+00:00")
    states.async_set("event.lab", "2026-11-24T14:00:00+00:00")
    manager = RuleManager(hass, rules, frozenset({"light.strip"}), submit, cancel)
    try:
        await manager.async_setup()
        hass.bus.async_fire("slm_test_c1")
        await hass.async_block_till_done()
        assert not events
        states.async_set("input_boolean.permission", "on")
        await hass.async_block_till_done()
        assert not events
        states.async_set("input_button.lab", "2026-11-24T14:00:01+00:00")
        states.async_set("event.lab", "2026-11-24T14:00:01+00:00")
        hass.bus.async_fire("slm_test_c1")
        await hass.async_block_till_done()
        assert {item.request_id for item in events} == {
            "rule:bus",
            "rule:button",
            "rule:event",
        }
        states.async_set(
            "event.lab", "2026-11-24T14:00:01+00:00", {"metadata": "changed"}
        )
        await hass.async_block_till_done()
        assert len(events) == 3
    finally:
        await manager.async_shutdown()
    hass.bus.async_fire("slm_test_c1")
    states.async_set("input_button.lab", "2026-11-24T14:00:02+00:00")
    await hass.async_block_till_done()
    assert len(events) == 3


async def test_setup_action_and_unload_lifecycle(hass) -> None:
    """Setup registers actions, applies intent, and unloads runtime tasks."""
    light_calls = []

    async def _record_light_call(call) -> None:
        light_calls.append(call)

    hass.services.async_register("light", SERVICE_TURN_ON, _record_light_call)
    hass.states.async_set(
        "light.strip",
        STATE_OFF,
        {
            ATTR_SUPPORTED_COLOR_MODES: [ColorMode.RGB],
            ATTR_SUPPORTED_FEATURES: 0,
        },
    )
    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id=DOMAIN,
        data={CONF_LIGHTS: ["light.strip"]},
        options={
            CONF_RULES: [],
            CONF_TIE_BREAKER: "newest",
            CONF_MIN_COMMAND_INTERVAL: 0,
            CONF_MANUAL_POLICY: "service_only",
        },
    )
    entry.add_to_hass(hass)

    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert hass.services.has_service(DOMAIN, SERVICE_NOTIFY)
    assert entry.entry_id in hass.data[DOMAIN]["entries"]

    response = await hass.services.async_call(
        DOMAIN,
        SERVICE_NOTIFY,
        {
            "request_id": "notice:test",
            "targets": ["light.strip"],
            "rgb_color": [20, 40, 60],
            "animation": "fixed",
            "duration": 30,
        },
        blocking=True,
        return_response=True,
    )
    assert response["request_id"] == "notice:test"
    assert light_calls
    assert light_calls[-1].data["rgb_color"] == (20, 40, 60)

    await hass.services.async_call(
        DOMAIN,
        SERVICE_CANCEL,
        {"request_id": "notice:test"},
        blocking=True,
    )
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert entry.entry_id not in hass.data[DOMAIN]["entries"]


async def test_unload_cancels_animation_listeners_and_late_commands(hass) -> None:
    """An active animation cannot outlive entry unload."""
    light_calls = []
    first_frame = asyncio.Event()

    async def _record_light_call(call) -> None:
        light_calls.append(call)
        first_frame.set()

    hass.services.async_register("light", SERVICE_TURN_ON, _record_light_call)
    hass.services.async_register("light", SERVICE_TURN_OFF, _record_light_call)
    hass.states.async_set(
        "light.strip",
        STATE_OFF,
        {
            ATTR_SUPPORTED_COLOR_MODES: [ColorMode.RGB],
            ATTR_SUPPORTED_FEATURES: 0,
        },
    )
    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id=f"{DOMAIN}-unload",
        data={CONF_LIGHTS: ["light.strip"]},
        options={
            CONF_RULES: [],
            CONF_TIE_BREAKER: "newest",
            CONF_MIN_COMMAND_INTERVAL: 0,
            CONF_MANUAL_POLICY: "service_only",
        },
    )
    entry.add_to_hass(hass)

    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    coordinator = entry.runtime_data
    assert coordinator._unsub_lights is not None
    assert coordinator._listeners

    await hass.services.async_call(
        DOMAIN,
        SERVICE_NOTIFY,
        {
            "request_id": "notice:unload",
            "targets": ["light.strip"],
            "rgb_color": [255, 128, 0],
            "animation": "blink",
            "period": 0.5,
            "duration": 60,
        },
        blocking=True,
        return_response=True,
    )
    await asyncio.wait_for(first_frame.wait(), timeout=1)
    assert "light.strip" in coordinator.animations.active_targets
    assert coordinator.expiry.deadline is not None

    assert await hass.config_entries.async_unload(entry.entry_id)
    calls_after_unload = len(light_calls)
    await asyncio.sleep(0.3)

    assert len(light_calls) == calls_after_unload
    assert coordinator.animations.active_targets == frozenset()
    assert coordinator.controller.pending_targets == frozenset()
    assert coordinator.expiry.deadline is None
    assert coordinator._recovery_tasks == {}
    assert coordinator._unsub_lights is None
    assert coordinator._listeners == set()
    assert coordinator.status == "stopped"


async def test_options_flow_adds_and_deletes_graphical_rules(hass) -> None:
    """The native options UI owns state and numeric rule lifecycle."""
    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id=DOMAIN,
        data={CONF_LIGHTS: ["light.strip"]},
        options={
            CONF_RULES: [],
            CONF_TIE_BREAKER: "newest",
            CONF_MIN_COMMAND_INTERVAL: 0.75,
            CONF_MANUAL_POLICY: "service_only",
        },
    )
    entry.add_to_hass(hass)

    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] is FlowResultType.MENU
    assert "rules" in result["menu_options"]
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "rules"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "add_state_rule"}
    )
    assert result["type"] is FlowResultType.FORM
    fields = probatio.to_field_list(
        result["data_schema"], custom_serializer=cv.custom_serializer
    )
    state = next(field for field in fields if field["name"] == "state")
    assert state["context"] == {"filter_entity": "source"}
    assert (
        "condition"
        in next(field for field in fields if field["name"] == "conditions")["selector"]
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {
            "name": "Puerta abierta",
            "source": "binary_sensor.door",
            "operator": "equals",
            "state": "on",
            "targets": ["light.strip"],
            "priority": 65,
            "rgb_color": [255, 0, 0],
            "brightness_intent": "set",
            "brightness_pct": 50,
            "transition": 0,
            "enabled": True,
            "conditions": [
                {
                    "condition": "state",
                    "entity_id": "input_boolean.presence",
                    "state": "on",
                }
            ],
            "schedule_enabled": True,
            "schedule_after": "22:00:00",
            "schedule_before": "06:00:00",
            "schedule_days": ["mon"],
            "dwell": {"seconds": 30},
        },
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    state_rule = result["data"][CONF_RULES][0]
    assert state_rule["type"] == "state"
    assert state_rule["brightness"] == 128
    assert state_rule["targets"] == ["light.strip"]
    assert state_rule["conditions"]["entity_id"] == "input_boolean.presence"
    assert state_rule["schedule"]["after"] == "22:00"
    assert state_rule["for_seconds"] == 30

    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "rules"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "add_numeric_rule"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {
            "name": "Temperatura",
            "source": "sensor.temperature",
            "targets": ["light.strip"],
            "priority": 40,
            "mode": "interpolate",
            "brightness_intent": "set",
            "brightness_pct": 70,
            "transition": 1,
            "minimum_change": 0.5,
            "minimum_interval": 5,
            "enabled": True,
        },
    )
    assert result["type"] is FlowResultType.MENU
    assert result["step_id"] == "numeric_points"
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "save_numeric_rule"}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    rules = result["data"][CONF_RULES]
    assert len(rules) == 2
    assert rules[1]["type"] == "numeric"
    assert rules[1]["brightness"] == 179
    assert rules[1]["points"][0] == {"value": 16.0, "rgb": [0, 0, 255]}

    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "rules"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "delete_rule"}
    )
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"rule_id": state_rule["id"]}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert [rule["type"] for rule in result["data"][CONF_RULES]] == ["numeric"]


async def test_rule_edit_and_delete_reload_rebuilds_only_current_intent(hass) -> None:
    """Reload waits for the old catalog and reconstructs only saved rules."""
    light_calls = []

    async def _record_light_call(call) -> None:
        light_calls.append(call)

    hass.services.async_register("light", SERVICE_TURN_ON, _record_light_call)
    for entity_id in ("light.one", "light.two"):
        hass.states.async_set(
            entity_id,
            STATE_OFF,
            {
                ATTR_SUPPORTED_COLOR_MODES: [ColorMode.RGB],
                ATTR_SUPPORTED_FEATURES: 0,
            },
        )
    hass.states.async_set("binary_sensor.door", STATE_ON)
    original = {
        "id": "door",
        "type": "state",
        "name": "Puerta",
        "source": "binary_sensor.door",
        "operator": "equals",
        "state": STATE_ON,
        "targets": ["light.one"],
        "priority": 40,
        "rgb_color": [0, 0, 255],
        "brightness": 200,
        "transition": 0,
    }
    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id=f"{DOMAIN}-rule-reload",
        data={CONF_LIGHTS: ["light.one", "light.two"]},
        options={
            CONF_RULES: [original],
            CONF_TIE_BREAKER: "newest",
            CONF_MIN_COMMAND_INTERVAL: 0,
            CONF_MANUAL_POLICY: "service_only",
        },
    )
    entry.add_to_hass(hass)

    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    old_runtime = entry.runtime_data
    assert (
        await old_runtime.engine.async_winner("light.one")
    ).request_id == "rule:door"

    edited = {
        **original,
        "targets": ["light.two"],
        "priority": 70,
        "rgb_color": [255, 0, 0],
    }
    hass.config_entries.async_update_entry(
        entry,
        options={**dict(entry.options), CONF_RULES: [edited]},
    )
    await hass.async_block_till_done()
    current_runtime = entry.runtime_data

    assert current_runtime is not old_runtime
    assert old_runtime.status == "stopped"
    assert old_runtime.rules._tasks == set()
    assert await current_runtime.engine.async_winner("light.one") is None
    winner = await current_runtime.engine.async_winner("light.two")
    assert winner.request_id == "rule:door"
    assert winner.priority == 70
    assert winner.command.color == (255, 0, 0)
    assert light_calls[-1].data["rgb_color"] == (255, 0, 0)

    hass.config_entries.async_update_entry(
        entry,
        options={**dict(entry.options), CONF_RULES: []},
    )
    await hass.async_block_till_done()

    assert await entry.runtime_data.engine.async_requests() == ()


async def test_options_flow_creates_zone_and_mode_definitions(hass) -> None:
    """Zones and modes are created through native, validated option forms."""
    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id=f"{DOMAIN}-modes",
        data={CONF_LIGHTS: ["light.one", "light.two"]},
        options={
            CONF_RULES: [],
            CONF_ZONES: [],
            CONF_MODES: [],
            CONF_TIE_BREAKER: "newest",
            CONF_MIN_COMMAND_INTERVAL: 0.75,
            CONF_MANUAL_POLICY: "service_only",
        },
    )
    entry.add_to_hass(hass)

    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "zones"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "add_zone"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {"name": "Sala", "targets": ["light.one", "light.two"]},
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    zone = result["data"][CONF_ZONES][0]
    assert zone["name"] == "Sala"
    assert zone["targets"] == ["light.one", "light.two"]

    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "modes"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "add_mode"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {
            "zone_id": zone["zone_id"],
            "name": "Lectura",
            "targets": ["light.one"],
            "priority": 50,
            "rgb_color": [255, 180, 80],
            "brightness_intent": "set",
            "brightness_pct": 63,
            "transition": 1,
            "allow_turn_on": True,
            "animation": "fixed",
            "period": 1,
            "expose_switch": True,
        },
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    mode = result["data"][CONF_MODES][0]
    assert mode["zone_id"] == zone["zone_id"]
    assert mode["name"] == "Lectura"
    assert mode["rgb_color"] == [255, 180, 80]
    assert mode["brightness"] == 161
    assert mode["expose_switch"] is True
    assert mode["turn_on"] is True

    flow = hass.config_entries.options
    menu = await flow.async_init(entry.entry_id)
    flow_id = menu["flow_id"]
    await flow.async_configure(flow_id, {"next_step_id": "modes"})
    await flow.async_configure(flow_id, {"next_step_id": "add_mode"})
    result = await flow.async_configure(
        flow_id,
        {
            "zone_id": zone["zone_id"],
            "name": "Apagado",
            "targets": ["light.two"],
            "turn_on": False,
        },
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY, result
    saved = next(
        item for item in entry.options[CONF_MODES] if item["name"] == "Apagado"
    )
    assert saved["turn_on"] is False and saved["rgb_color"] is None


async def test_alpha2_entities_migrate_to_stable_zone_devices(hass) -> None:
    """Existing entity IDs and custom names survive their device reassociation."""
    hass.states.async_set(
        "light.one",
        STATE_OFF,
        {
            ATTR_SUPPORTED_COLOR_MODES: [ColorMode.RGB],
            ATTR_SUPPORTED_FEATURES: 0,
        },
    )
    area = ar.async_get(hass).async_create("Sala")
    zone = {
        "zone_id": "living",
        "name": "Sala",
        "targets": ["light.one"],
        CONF_AREA_ID: area.id,
    }
    mode = {
        "mode_id": "cinema",
        "zone_id": "living",
        "name": "Cine",
        "targets": ["light.one"],
        "priority": 50,
        "rgb_color": [0, 0, 255],
        "brightness": 180,
        "transition": 1,
        "allow_turn_on": True,
        "animation": "fixed",
        "period": 1,
        "expose_switch": True,
    }
    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id=f"{DOMAIN}-alpha2-migration",
        minor_version=1,
        data={CONF_LIGHTS: ["light.one"]},
        options={
            CONF_RULES: [],
            CONF_ZONES: [zone],
            CONF_MODES: [mode],
            CONF_TIE_BREAKER: "newest",
            CONF_MIN_COMMAND_INTERVAL: 0,
            CONF_MANUAL_POLICY: "service_only",
        },
    )
    entry.add_to_hass(hass)
    devices = dr.async_get(hass)
    entities = er.async_get(hass)
    central = devices.async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers={central_device_identifier(entry.entry_id)},
        name="Smart LED Manager",
    )
    old_select = entities.async_get_or_create(
        "select",
        DOMAIN,
        zone_select_unique_id(entry.entry_id, "living"),
        config_entry=entry,
        device_id=central.id,
        original_name="Modo de Sala",
    )
    old_switch = entities.async_get_or_create(
        "switch",
        DOMAIN,
        mode_switch_unique_id(entry.entry_id, "cinema"),
        config_entry=entry,
        device_id=central.id,
        original_name="Cine",
    )
    entities.async_update_entity(old_switch.entity_id, name="Cine personalizado")

    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    migrated_select = entities.async_get(old_select.entity_id)
    migrated_switch = entities.async_get(old_switch.entity_id)
    zone_device = devices.async_get_device_by_identifier(
        zone_device_identifier(entry.entry_id, "living"), entry.entry_id
    )
    central_device = devices.async_get_device_by_identifier(
        central_device_identifier(entry.entry_id), entry.entry_id
    )
    assert zone_device is not None
    assert central_device is not None
    assert zone_device.name == "Sala"
    assert zone_device.area_id == area.id
    assert migrated_select is not None
    assert migrated_switch is not None
    assert migrated_select.entity_id == old_select.entity_id
    assert migrated_switch.entity_id == old_switch.entity_id
    assert migrated_select.device_id == zone_device.id
    assert migrated_switch.device_id == zone_device.id
    assert migrated_switch.name == "Cine personalizado"
    assert (
        entities.async_get_entity_id(
            "sensor", DOMAIN, f"{entry.entry_id}_engine_status"
        )
        is not None
    )
    sensor_id = entities.async_get_entity_id(
        "sensor", DOMAIN, f"{entry.entry_id}_engine_status"
    )
    assert entities.async_get(sensor_id).device_id == central_device.id
    assert (
        len(
            [
                item
                for item in er.async_entries_for_config_entry(entities, entry.entry_id)
                if item.unique_id == old_select.unique_id
            ]
        )
        == 1
    )
