"""Manual release with the real engine, Store and a controllable delivery boundary."""

from __future__ import annotations

import asyncio
from dataclasses import replace
from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import pytest
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.util.file import AtomicWriter

from custom_components.smart_led_manager.const import (
    CONF_LIGHTS,
    CONF_MIN_COMMAND_INTERVAL,
    CONF_MODES,
    CONF_ZONES,
    DOMAIN,
)
from custom_components.smart_led_manager.controllers.base import (
    ApplyResult,
    ApplyStatus,
)
from custom_components.smart_led_manager.coordinator import (
    ManualReleaseError,
    SmartLEDCoordinator,
)
from custom_components.smart_led_manager.models import LightCommand, Request, utc_now
from custom_components.smart_led_manager.storage import (
    SmartLEDStorage,
    StorageWriteError,
)

A = "light.strip"
B = "light.strip_other"
C = "light.unmanaged"
EXPLICIT = f"manual:{A}"
DETECTED = f"manual:detected:{A}"
MODE = "smart_led_manager:mode:off"


@pytest.fixture
async def runtime(tmp_path):
    hass = HomeAssistant(str(tmp_path))
    entry = SimpleNamespace(
        entry_id="release-test",
        state=ConfigEntryState.LOADED,
        data={CONF_LIGHTS: [A, B]},
        options={
            CONF_MIN_COMMAND_INTERVAL: 0.1,
            CONF_ZONES: [{"zone_id": "room", "name": "Room", "targets": [A, B]}],
            CONF_MODES: [
                {
                    "mode_id": "off",
                    "zone_id": "room",
                    "name": "Off",
                    "targets": [A, B],
                    "turn_on": False,
                }
            ],
        },
    )
    hass.config_entries = SimpleNamespace(async_get_entry=lambda _: entry)
    coordinator = SmartLEDCoordinator(hass, entry)
    entry.runtime_data = coordinator
    hass.data[DOMAIN] = {"entries": {entry.entry_id: coordinator}}

    async def apply(target, command, **kwargs):
        return ApplyResult(target, ApplyStatus.APPLIED)

    coordinator.controller.async_apply = AsyncMock(side_effect=apply)
    for target in (A, B, C):
        hass.states.async_set(target, "on", {"supported_color_modes": ["rgb"]})
    await coordinator.async_initialize()
    try:
        with patch(
            "custom_components.smart_led_manager.coordinator.is_aggregate_light",
            return_value=False,
        ):
            yield coordinator
    finally:
        await coordinator.async_shutdown()
        hass.config_entries = None
        await hass.async_stop(force=True)


def intent(request_id, target=A, *, priority=60, persistent=True, expires_at=None):
    now = utc_now()
    manual = request_id.startswith("manual:")
    return Request(
        request_id=request_id,
        source="manual_action" if manual else "test",
        name=request_id,
        module="manual_override" if manual else "notification",
        targets=frozenset({target}),
        priority=priority,
        command=LightCommand(color=(255, 30, 120)),
        activated_at=now,
        updated_at=now,
        persistent=persistent,
        expires_at=expires_at,
    )


async def revision(runtime, target=A):
    return (await runtime.async_diagnostics())["manual_release"][target]["revision"]


@pytest.mark.parametrize("ids", [(EXPLICIT,), (DETECTED,), (EXPLICIT, DETECTED)])
async def test_joint_release_exposes_only_off_mode_and_preserves_other_targets(
    runtime, ids
):
    await runtime.async_activate_mode("off")
    other = intent(f"manual:{B}", B)
    similar_id = intent(f"{EXPLICIT}_extra", A, priority=20)
    for request in (other, similar_id, *(intent(request_id) for request_id in ids)):
        await runtime.async_submit(request)
    runtime.controller.async_apply.reset_mock()
    current_revision = await revision(runtime)
    with patch.object(
        runtime.storage, "async_save", wraps=runtime.storage.async_save
    ) as save:
        result = await runtime.async_release_manual(
            A, expected_revision=current_revision
        )
        repeated = await runtime.async_release_manual(
            A, expected_revision=current_revision
        )
    assert result["status"] == "confirmed"
    assert result["removed"] == sorted(ids)
    assert result["persistence"] == "confirmed"
    assert repeated["status"] == "no_change"
    assert save.await_count == 1
    assert (await runtime.async_diagnostics())["winners"] == {
        A: MODE,
        B: other.request_id,
    }
    assert other in await runtime.engine.async_requests()
    assert {item["request_id"] for item in await runtime.storage.async_load()} == {
        MODE,
        other.request_id,
        similar_id.request_id,
    }
    runtime.controller.async_apply.assert_awaited_once()
    assert runtime.controller.async_apply.await_args.args == (
        A,
        LightCommand(turn_on=False),
    )


async def test_masked_release_keeps_notice_deadline_and_follows_current_intent(runtime):
    await runtime.async_activate_mode("off")
    await runtime.async_submit(intent(EXPLICIT))
    notice = intent(
        "test_notice",
        priority=90,
        persistent=False,
        expires_at=utc_now() + timedelta(seconds=10),
    )
    await runtime.async_submit(notice)
    runtime.controller.async_apply.reset_mock()
    assert (
        await runtime.async_release_manual(A, expected_revision=await revision(runtime))
    )["status"] == "confirmed"
    assert (await runtime.async_diagnostics())["winners"][A] == notice.request_id
    assert notice in await runtime.engine.async_requests()
    runtime.controller.async_apply.assert_not_awaited()
    await runtime.async_set_zone_mode("room", None)
    await runtime.async_cancel(notice.request_id)
    assert A not in (await runtime.async_diagnostics())["winners"]
    runtime.controller.async_apply.assert_not_awaited()


async def test_mode_release_repairs_an_unconfirmed_write_without_resending(runtime):
    runtime.manual_policy = "respect"
    runtime.release_detected_manual_on_mode = True
    await runtime.async_activate_mode("off")
    await runtime._async_detect_manual(A, runtime.hass.states.get(A))
    assert (await runtime.engine.async_winner(A)).request_id == DETECTED
    before = await runtime.storage.async_load()
    runtime.controller.async_apply.reset_mock()
    with patch.object(
        AtomicWriter, "commit", side_effect=OSError("injected Store failure")
    ):
        with pytest.raises(StorageWriteError):
            await runtime.async_activate_mode("off")
        assert await runtime.storage.async_load() == before
        assert runtime.persistence_pending
        assert (await runtime.engine.async_winner(A)).request_id == MODE
    runtime.controller.async_apply.assert_awaited_once()
    await runtime.async_activate_mode("off")
    runtime.controller.async_apply.assert_awaited_once()
    assert not runtime.persistence_pending
    assert {item["request_id"] for item in await runtime.storage.async_load()} == {MODE}


async def test_mode_release_ignores_pre_activation_queued_manual_event(runtime):
    runtime.manual_policy = "respect"
    runtime.release_detected_manual_on_mode = True
    epoch = runtime._manual_mode_epochs.get(A, 0)
    state = runtime.hass.states.get(A)
    await runtime.async_activate_mode("off")
    await runtime._async_detect_manual(A, state, mode_epoch=epoch)
    assert (await runtime.engine.async_winner(A)).request_id == MODE
    await runtime._async_detect_manual(
        A, state, mode_epoch=runtime._manual_mode_epochs[A]
    )
    assert (await runtime.engine.async_winner(A)).request_id == DETECTED


@pytest.mark.parametrize("ids", [(EXPLICIT,), (DETECTED,), (EXPLICIT, DETECTED)])
async def test_unconfirmed_store_and_deliberate_repair_after_ids_leave_ram(
    runtime, ids
):
    await runtime.async_activate_mode("off")
    for request_id in ids:
        await runtime.async_submit(intent(request_id))
    read_revision = await revision(runtime)
    disk_before = await runtime.storage.async_load()
    with patch.object(
        AtomicWriter, "commit", side_effect=OSError("injected Store failure")
    ):
        with pytest.raises(StorageWriteError):
            await runtime.async_release_manual(A, expected_revision=read_revision)
        assert await runtime.storage.async_load() == disk_before
        report = await runtime.async_diagnostics()
        assert report["persistence_pending"]
        assert report["manual_release"][A]["persistence_pending"]
        assert not set(ids).intersection(report["request_decisions"])
        assert report["winners"][A] == MODE
        with pytest.raises(StorageWriteError):
            await runtime.async_release_manual(A, expected_revision=read_revision)
    result = await runtime.async_release_manual(A, expected_revision=read_revision)
    assert result["removed"] == []
    assert result["status"] == "confirmed"
    assert result["persistence"] == "confirmed"
    assert [item["request_id"] for item in await runtime.storage.async_load()] == [MODE]
    assert not (await runtime.async_diagnostics())["persistence_pending"]


async def test_repair_only_never_cancels_a_new_manual_or_a_masking_notice(runtime):
    original = intent(EXPLICIT)
    notice = intent(
        "test_notice",
        priority=90,
        persistent=False,
        expires_at=utc_now() + timedelta(seconds=10),
    )
    for request in (original, notice):
        await runtime.async_submit(request)
    old_revision = await revision(runtime)
    new_intent = replace(original, command=LightCommand(color=(60, 80, 200)))
    with patch.object(
        AtomicWriter, "commit", side_effect=OSError("injected Store failure")
    ):
        with pytest.raises(StorageWriteError):
            await runtime.async_release_manual(A, expected_revision=old_revision)
        with pytest.raises(StorageWriteError):
            await runtime.async_submit(new_intent)
    with pytest.raises(ManualReleaseError, match="manual control changed"):
        await runtime.async_release_manual(A, expected_revision=old_revision)
    assert (
        await runtime.async_release_manual(
            A, expected_revision=await revision(runtime), repair_only=True
        )
    )["removed"] == []
    assert set((await runtime.async_diagnostics())["request_decisions"]) == {
        EXPLICIT,
        notice.request_id,
    }
    records = await runtime.storage.async_load()
    assert records[0]["command"]["color"] == [60, 80, 200]
    assert (await runtime.async_diagnostics())["winners"][A] == notice.request_id


async def test_concurrent_releases_are_serialized_and_recheck_the_runtime(runtime):
    await runtime.async_submit(intent(EXPLICIT))
    read_revision = await revision(runtime)
    started = asyncio.Event()
    continue_write = asyncio.Event()
    save = runtime.storage.async_save

    async def delayed_write(records):
        started.set()
        await continue_write.wait()
        await save(records)

    with patch.object(
        runtime.storage, "async_save", side_effect=delayed_write
    ) as store:
        first = asyncio.create_task(
            runtime.async_release_manual(A, expected_revision=read_revision)
        )
        await started.wait()
        second = asyncio.create_task(
            runtime.async_release_manual(A, expected_revision=read_revision)
        )
        assert not second.done()
        continue_write.set()
        results = await asyncio.gather(first, second)
    assert [result["status"] for result in results] == ["confirmed", "no_change"]
    assert store.await_count == 1
    await runtime.async_submit(intent(EXPLICIT))
    async with runtime._mutation_lock:
        delayed = asyncio.create_task(runtime.async_release_manual(A))
        runtime.entry.options = {CONF_LIGHTS: [B]}
    with pytest.raises(ManualReleaseError, match="configuration changed"):
        await delayed
    assert EXPLICIT in (await runtime.async_diagnostics())["request_decisions"]


async def test_historical_multiple_destinations_use_the_same_release(runtime):
    await runtime.async_set_manual_override(frozenset({A, B}), enabled=True)
    assert set((await runtime.async_diagnostics())["winners"]) == {A, B}
    await runtime.async_set_manual_override(frozenset({A, B}), enabled=False)
    assert await runtime.storage.async_load() == []
    assert not (await runtime.async_diagnostics())["winners"]
    with pytest.raises(ManualReleaseError, match="not available"):
        await runtime.async_release_manual(C, expected_revision="other-target")


@pytest.mark.parametrize("outcome", ["confirmed", "unrepaired", "repaired"])
async def test_actual_store_is_visible_after_restart(runtime, outcome):
    await runtime.async_submit(intent(EXPLICIT))
    read_revision = await revision(runtime)
    if outcome == "confirmed":
        await runtime.async_release_manual(A, expected_revision=read_revision)
    else:
        with (
            patch.object(
                AtomicWriter, "commit", side_effect=OSError("injected Store failure")
            ),
            pytest.raises(StorageWriteError),
        ):
            await runtime.async_release_manual(A, expected_revision=read_revision)
        if outcome == "repaired":
            await runtime.async_release_manual(
                A, expected_revision=read_revision, repair_only=True
            )
    await runtime.async_shutdown()
    # A new Core and Store instance read the same files without any RAM from the old coordinator.
    restarted = HomeAssistant(runtime.hass.config.config_dir)
    try:
        stored = await SmartLEDStorage(restarted, runtime.entry.entry_id).async_load()
        assert [item["request_id"] for item in stored] == (
            [EXPLICIT] if outcome == "unrepaired" else []
        )
    finally:
        await restarted.async_stop(force=True)


async def test_waiting_release_rejects_a_retired_coordinator(runtime):
    await runtime.async_submit(intent(EXPLICIT))
    pending = asyncio.Event()

    async def attempt():
        pending.set()
        return await runtime.async_release_manual(A)

    async with runtime._mutation_lock:
        task = asyncio.create_task(attempt())
        await pending.wait()
        runtime.entry.runtime_data = object()
    with pytest.raises(ManualReleaseError, match="not loaded"):
        await task
    assert [item["request_id"] for item in await runtime.storage.async_load()] == [
        EXPLICIT
    ]


async def test_logical_confirmation_is_independent_of_delivery_failure(runtime):
    await runtime.async_activate_mode("off")
    await runtime.async_submit(intent(EXPLICIT))
    runtime.controller.async_apply.side_effect = HomeAssistantError(
        "injected delivery failure"
    )
    result = await runtime.async_release_manual(
        A, expected_revision=await revision(runtime)
    )
    assert result["status"] == "confirmed"
    assert result["persistence"] == "confirmed"
    report = await runtime.async_diagnostics()
    assert report["winners"][A] == MODE
    assert report["last_error"] == {"kind": "send_failed", "target": A}
    assert report["recovery_targets"] == [A]
    assert [item["request_id"] for item in await runtime.storage.async_load()] == [MODE]
