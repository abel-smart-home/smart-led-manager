"""Deterministic external-change races across coordinator replacement."""

import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import pytest
from homeassistant.core import Context, HomeAssistant, State

from custom_components.smart_led_manager.const import CONF_LIGHTS, CONF_MANUAL_POLICY
from custom_components.smart_led_manager.controllers.base import (
    ApplyResult,
    ApplyStatus,
)
from custom_components.smart_led_manager.coordinator import SmartLEDCoordinator

TARGET = "light.strip"
MANUAL_ID = f"manual:detected:{TARGET}"


def _external_change(brightness):
    return SimpleNamespace(
        context=Context(),
        data={
            "entity_id": TARGET,
            "old_state": State(TARGET, "on", {"brightness": 10}),
            "new_state": State(TARGET, "on", {"brightness": brightness}),
        },
    )


@pytest.mark.parametrize("policy", ["temporary", "respect"])
@pytest.mark.parametrize("phase", ["scheduled", "waiting_lock", "in_flight"])
async def test_manual_events_cannot_outlive_their_coordinator(tmp_path, policy, phase):
    hass = HomeAssistant(str(tmp_path))
    entry = SimpleNamespace(
        entry_id="manual-lifecycle",
        data={CONF_LIGHTS: [TARGET]},
        options={CONF_MANUAL_POLICY: policy},
    )
    old = SmartLEDCoordinator(hass, entry)
    retired = asyncio.Event()
    allow_detection = asyncio.Event()
    detector_started = asyncio.Event()
    allow_delivery_to_finish = asyncio.Event()
    delivery_started = asyncio.Event()
    detector = old._async_detect_manual
    original_transport_shutdown = old.controller.async_shutdown

    async def detect(target, state, **kwargs):
        detector_started.set()
        await allow_detection.wait()
        await detector(target, state, **kwargs)

    async def apply(*args, **kwargs):
        delivery_started.set()
        await allow_delivery_to_finish.wait()
        return ApplyResult(TARGET, ApplyStatus.APPLIED)

    async def stop_transport():
        await original_transport_shutdown()
        retired.set()

    await old.async_initialize()
    shutdown = None
    successor = None
    try:
        with (
            patch.object(old, "_async_detect_manual", side_effect=detect),
            patch.object(old.controller, "async_apply", side_effect=apply) as delivery,
            patch.object(old.controller, "async_shutdown", side_effect=stop_transport),
            patch.object(old.expiry, "schedule", wraps=old.expiry.schedule) as schedule,
            patch.object(
                old.storage, "async_save", wraps=old.storage.async_save
            ) as save,
        ):
            if phase != "scheduled":
                allow_detection.set()
            if phase == "waiting_lock":
                await old._mutation_lock.acquire()
            old._async_light_state_changed(_external_change(70))
            await asyncio.wait_for(detector_started.wait(), 3)
            if phase == "in_flight":
                await asyncio.wait_for(delivery_started.wait(), 3)
            for brightness in (100, 120):
                old._async_light_state_changed(_external_change(brightness))
            shutdown = asyncio.create_task(old.async_shutdown())
            await asyncio.wait_for(retired.wait(), 3)
            allow_detection.set()
            allow_delivery_to_finish.set()
            if phase == "waiting_lock":
                old._mutation_lock.release()
            await asyncio.wait_for(shutdown, 3)
            assert not old._manual_tasks
            await hass.async_block_till_done()

            in_flight = phase == "in_flight"
            assert delivery.await_count == int(in_flight)
            schedule.assert_not_called()
            requests = await old.engine.async_requests()
            assert [request.command.brightness for request in requests] == (
                [70] if in_flight else []
            )
            assert save.await_count == 1 + int(in_flight and policy == "respect")

            successor = SmartLEDCoordinator(hass, entry)
            successor_delivery = AsyncMock(
                return_value=ApplyResult(TARGET, ApplyStatus.APPLIED)
            )
            with patch.object(successor.controller, "async_apply", successor_delivery):
                await successor.async_initialize()
                restored = await successor.engine.async_requests()
                if in_flight and policy == "respect":
                    assert restored[0].request_id == MANUAL_ID
                    assert restored[0].command.brightness == 70
                else:
                    assert not restored
                # Consecutive events on the new runtime keep its latest command.
                successor._async_light_state_changed(_external_change(140))
                successor._async_light_state_changed(_external_change(180))
                await hass.async_block_till_done()
                [winner] = await successor.engine.async_requests()
                assert winner.request_id == MANUAL_ID
                assert winner.command.brightness == 180
                assert winner.persistent is (policy == "respect")
                assert (winner.expires_at is None) is (policy == "respect")
                durable = await successor.storage.async_load()
                assert [item["command"]["brightness"] for item in durable] == (
                    [180] if policy == "respect" else []
                )
    finally:
        allow_detection.set()
        allow_delivery_to_finish.set()
        if phase == "waiting_lock" and shutdown is None and old._mutation_lock.locked():
            old._mutation_lock.release()
        if shutdown is None:
            await old.async_shutdown(save=False)
        if successor is not None:
            await successor.async_shutdown()
        await hass.async_stop(force=True)
