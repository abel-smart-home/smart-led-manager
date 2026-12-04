"""Tests for the capability-aware RGB controller."""

from __future__ import annotations

import asyncio
import unittest
from datetime import timedelta
from time import monotonic
from unittest.mock import AsyncMock, call, patch

from homeassistant.components.light import (
    ATTR_BRIGHTNESS,
    ATTR_COLOR_MODE,
    ATTR_RGB_COLOR,
    ATTR_SUPPORTED_COLOR_MODES,
    ColorMode,
)
from homeassistant.const import (
    ATTR_SUPPORTED_FEATURES,
    STATE_OFF,
    STATE_ON,
    STATE_UNAVAILABLE,
)
from homeassistant.core import State
from homeassistant.exceptions import HomeAssistantError, Unauthorized

from custom_components.smart_led_manager.controllers.base import (
    ApplyStatus,
    UnsupportedLightCommandError,
)
from custom_components.smart_led_manager.controllers.rgb import (
    RGBLightController,
    _Confirmation,
)
from custom_components.smart_led_manager.models import LightCommand, utc_now


class _States:
    def __init__(self, values: dict[str, State]) -> None:
        self.values = values

    def get(self, entity_id: str) -> State | None:
        return self.values.get(entity_id)


class _Services:
    def __init__(self, outcomes: list[Exception | None] | None = None) -> None:
        self.calls: list[tuple[str, str, dict[str, object]]] = []
        self.outcomes = list(outcomes or [])
        self.attempted = asyncio.Event()

    async def async_call(
        self,
        domain: str,
        service: str,
        data: dict[str, object],
        *,
        blocking: bool,
        context,
    ) -> None:
        self.calls.append((domain, service, data))
        self.attempted.set()
        if self.outcomes:
            outcome = self.outcomes.pop(0)
            if outcome is not None:
                raise outcome


class _Hass:
    def __init__(self, state: State) -> None:
        self.states = _States({state.entity_id: state})
        self.services = _Services()


def _state(value: str = STATE_OFF, modes: list[str | ColorMode] | None = None) -> State:
    return State(
        "light.strip",
        value,
        {
            ATTR_SUPPORTED_COLOR_MODES: modes or [ColorMode.RGB],
            ATTR_SUPPORTED_FEATURES: 0,
        },
    )


class ControllerTests(unittest.IsolatedAsyncioTestCase):
    def _use_retry_clock(self, sleep: AsyncMock) -> None:
        now = 10.0

        async def tick(delay: float) -> None:
            nonlocal now
            now += delay

        sleep.side_effect = tick
        self.enterContext(
            patch(
                "custom_components.smart_led_manager.controllers.rgb.monotonic",
                side_effect=lambda: now,
            )
        )

    async def test_zero_retries_keeps_initial_and_real_reconnection(self) -> None:
        target = "light.strip"
        hass = _Hass(_state())
        hass.services = _Services([TimeoutError("send failed"), None])
        controller = RGBLightController(
            hass, max_recovery_attempts=0, minimum_interval=0.1
        )
        self.addAsyncCleanup(controller.async_shutdown)
        first = await controller.async_apply(target, LightCommand(color=(11, 20, 30)))
        self.assertTrue(first.retry_exhausted)
        self.assertEqual(
            controller.delivery_diagnostics()[target]["state"], "exhausted"
        )
        self.assertEqual(
            (await controller.async_retry(target)).status, ApplyStatus.RETAINED
        )
        self.assertEqual(
            (await controller.async_retry(target, reassert=True)).status,
            ApplyStatus.RETAINED,
        )
        self.assertEqual(len(hass.services.calls), 1)
        controller.mark_unavailable(target)
        self.assertEqual(
            (await controller.async_retry(target, reconnect=True)).status,
            ApplyStatus.APPLIED,
        )
        self.assertEqual(len(hass.services.calls), 2)
        controller.invalidate_applied_state(target)
        self.assertEqual(
            (await controller.async_retry(target, reassert=True)).status,
            ApplyStatus.APPLIED,
        )
        self.assertEqual(len(hass.services.calls), 3)

    async def test_permission_failure_is_terminal_and_redacted(self) -> None:
        hass = _Hass(_state())
        hass.services = _Services([Unauthorized()])
        controller = RGBLightController(hass)
        self.addAsyncCleanup(controller.async_shutdown)
        result = await controller.async_apply("light.strip", LightCommand())
        self.assertEqual(result.status, ApplyStatus.BLOCKED)
        self.assertEqual(
            controller.delivery_diagnostics(), {"light.strip": {"state": "blocked"}}
        )
        self.assertEqual(
            (await controller.async_retry("light.strip")).status, ApplyStatus.RETAINED
        )
        self.assertEqual(len(hass.services.calls), 1)

    @patch(
        "custom_components.smart_led_manager.controllers.rgb.asyncio.sleep",
        new_callable=AsyncMock,
    )
    async def test_fresh_disagreement_and_send_failure_share_budget(
        self, sleep: AsyncMock
    ) -> None:
        self._use_retry_clock(sleep)
        target = "light.strip"
        hass = _Hass(_state())
        hass.services = _Services([None, TimeoutError("send lost"), None])
        controller = RGBLightController(
            hass, max_recovery_attempts=2, confirmation_window=5, retry_base_delay=2
        )
        self.addAsyncCleanup(controller.async_shutdown)
        first = await controller.async_apply(target, LightCommand())
        self.assertTrue(first.verify_pending)

        async def disagree(*_args) -> bool:
            hass.states.values[target] = _state(STATE_OFF)
            return False

        with patch.object(controller, "_async_confirm", side_effect=disagree):
            result = await controller.async_retry(target)
        self.assertTrue(result.retry_exhausted)
        self.assertEqual(len(hass.services.calls), 3)
        self.assertEqual(sleep.await_args_list, [call(2.0), call(2.0)])
        self.assertEqual(
            controller.delivery_diagnostics()[target],
            {"state": "exhausted", "attempts": 2},
        )

    @patch(
        "custom_components.smart_led_manager.controllers.rgb.asyncio.sleep",
        new_callable=AsyncMock,
    )
    async def test_late_matching_report_avoids_a_corrective_send(
        self, sleep: AsyncMock
    ) -> None:
        target = "light.strip"
        hass = _Hass(_state())
        controller = RGBLightController(hass, confirmation_window=5)
        self.addAsyncCleanup(controller.async_shutdown)
        await controller.async_apply(target, LightCommand())

        async def report(_delay: float) -> None:
            hass.states.values[target] = _state(STATE_ON)

        sleep.side_effect = report
        with patch.object(controller, "_async_confirm", return_value=False):
            self.assertEqual(
                (await controller.async_retry(target)).status, ApplyStatus.APPLIED
            )
        self.assertEqual(len(hass.services.calls), 1)
        self.assertEqual(
            controller.delivery_diagnostics()[target], {"state": "matched"}
        )

    async def test_animation_keeps_latest_frame_without_reopening_exhaustion(
        self,
    ) -> None:
        target = "light.strip"
        hass = _Hass(_state())
        hass.services = _Services([TimeoutError("send lost")])
        controller = RGBLightController(
            hass, max_recovery_attempts=0, confirmation_window=5
        )
        self.addAsyncCleanup(controller.async_shutdown)
        first = await controller.async_apply(
            target, LightCommand(color=(1, 2, 3)), animated=True
        )
        self.assertTrue(first.retry_exhausted)
        for brightness in (20, 50, 70):
            result = await controller.async_apply(
                target, LightCommand(brightness=brightness), animated=True
            )
            self.assertEqual(result.status, ApplyStatus.RETAINED)
        self.assertEqual(len(hass.services.calls), 1)
        resumed = await controller.async_retry(target, reconnect=True)
        self.assertEqual(resumed.status, ApplyStatus.APPLIED)
        self.assertFalse(resumed.verify_pending)
        self.assertEqual(hass.services.calls[-1][2][ATTR_BRIGHTNESS], 70)

    async def test_incompatible_animation_does_not_repeat_blocked_projection(
        self,
    ) -> None:
        target = "light.strip"
        hass = _Hass(_state(modes=[ColorMode.BRIGHTNESS]))
        controller = RGBLightController(hass)
        self.addAsyncCleanup(controller.async_shutdown)
        with self.assertRaises(UnsupportedLightCommandError):
            await controller.async_apply(
                target, LightCommand(color=(1, 2, 3)), animated=True
            )
        result = await controller.async_apply(
            target, LightCommand(color=(4, 5, 6)), animated=True
        )
        self.assertEqual(result.status, ApplyStatus.RETAINED)
        self.assertEqual(
            controller.delivery_diagnostics()[target], {"state": "blocked"}
        )
        self.assertEqual(hass.services.calls, [])

    def test_report_freshness_transition_tolerances_and_color_mode(self) -> None:
        start = utc_now()
        after = start + timedelta(seconds=10)
        deadline = after + timedelta(seconds=5)
        direct = _Confirmation(
            after,
            deadline,
            True,
            {ATTR_BRIGHTNESS: 100, ATTR_RGB_COLOR: (30, 40, 50)},
            True,
        )
        attributes = {
            ATTR_COLOR_MODE: ColorMode.RGB,
            ATTR_BRIGHTNESS: 103,
            ATTR_RGB_COLOR: (35, 35, 55),
        }

        def report(at, attrs=attributes, state=STATE_ON):
            return State("light.strip", state, attrs, last_reported=at)

        self.assertIsNone(direct.compare(report(after - timedelta(milliseconds=1))))
        self.assertIsNone(direct.compare(report(deadline + timedelta(milliseconds=1))))
        self.assertTrue(direct.compare(report(deadline)))
        self.assertFalse(
            direct.compare(report(deadline, {**attributes, ATTR_BRIGHTNESS: 104}))
        )
        self.assertFalse(direct.compare(report(deadline, state=STATE_OFF)))
        self.assertIsNone(direct.compare(report(deadline, {ATTR_BRIGHTNESS: 103})))
        self.assertIsNone(
            direct.compare(
                report(deadline, {**attributes, ATTR_COLOR_MODE: ColorMode.RGBW})
            )
        )
        converted = _Confirmation(after, deadline, True, direct.projection, False)
        self.assertIsNone(converted.compare(report(deadline)))
        self.assertIs(
            converted.compare(report(deadline, {**attributes, ATTR_BRIGHTNESS: 104})),
            False,
        )
        off = _Confirmation(after, deadline, False, {}, False)
        self.assertTrue(off.compare(report(deadline, state=STATE_OFF)))
        self.assertFalse(off.compare(report(deadline, state=STATE_ON)))
        self.assertIsNone(off.compare(report(after, state=STATE_OFF)))

    """Exercise deduplication, offline retention, and stale work replacement."""

    async def test_applies_and_deduplicates_command(self) -> None:
        hass = _Hass(_state())
        controller = RGBLightController(hass, minimum_interval=0.1)
        command = LightCommand(color=(1, 2, 3), brightness=100)

        first = await controller.async_apply("light.strip", command)
        second = await controller.async_apply("light.strip", command)

        self.assertEqual(first.status, ApplyStatus.APPLIED)
        self.assertEqual(second.status, ApplyStatus.DEDUPLICATED)
        self.assertEqual(len(hass.services.calls), 1)
        self.assertEqual(hass.services.calls[0][2][ATTR_RGB_COLOR], (1, 2, 3))
        self.assertEqual(hass.services.calls[0][2][ATTR_BRIGHTNESS], 100)
        self.assertEqual(controller.pending_targets, frozenset())
        self.assertEqual(controller.retained_targets, {"light.strip"})
        await controller.async_shutdown()

    async def test_retains_offline_intent_and_retries_once_available(self) -> None:
        hass = _Hass(_state(STATE_UNAVAILABLE))
        controller = RGBLightController(hass, minimum_interval=0.1)

        result = await controller.async_apply(
            "light.strip", LightCommand(color=(4, 5, 6))
        )
        self.assertEqual(controller.pending_targets, frozenset())
        self.assertEqual(controller.retained_targets, {"light.strip"})
        hass.states.values["light.strip"] = _state()
        retry = await controller.async_retry("light.strip")

        self.assertEqual(result.status, ApplyStatus.OFFLINE)
        self.assertEqual(retry.status, ApplyStatus.APPLIED)
        self.assertEqual(controller.pending_targets, frozenset())
        self.assertEqual(len(hass.services.calls), 1)
        await controller.async_shutdown()

    async def test_recovery_rechecks_group_status_and_current_authorization(
        self,
    ) -> None:
        hass = _Hass(_state(STATE_UNAVAILABLE))
        permitted = True
        target = "light.strip"
        controller = RGBLightController(hass, may_send=lambda _: permitted)
        intent = LightCommand(color=(4, 5, 6))
        assert (
            await controller.async_apply(target, intent)
        ).status is ApplyStatus.OFFLINE
        hass.states.values[target] = State(
            target, STATE_OFF, {**_state().attributes, "entity_id": ["light.other"]}
        )
        assert (await controller.async_retry(target)).status is ApplyStatus.SUPERSEDED
        assert not controller.retained_targets
        permitted = False
        hass.states.values[target] = _state()
        assert (
            await controller.async_apply(target, intent)
        ).status is ApplyStatus.SUPERSEDED
        assert not hass.services.calls
        await controller.async_shutdown()

    @patch(
        "custom_components.smart_led_manager.controllers.rgb.asyncio.sleep",
        new_callable=AsyncMock,
    )
    async def test_transient_send_failures_use_bounded_progressive_retry(
        self, sleep: AsyncMock
    ) -> None:
        self._use_retry_clock(sleep)
        hass = _Hass(_state(STATE_UNAVAILABLE))
        hass.services = _Services(
            [
                TimeoutError("Zigbee timeout 1"),
                HomeAssistantError("Zigbee timeout 2"),
                None,
            ]
        )
        controller = RGBLightController(
            hass,
            minimum_interval=0.1,
            max_recovery_attempts=3,
            retry_base_delay=1,
            retry_max_delay=4,
        )
        retained = await controller.async_apply(
            "light.strip", LightCommand(color=(0, 0, 255))
        )
        hass.states.values["light.strip"] = _state()

        result = await controller.async_retry("light.strip")

        self.assertEqual(retained.status, ApplyStatus.OFFLINE)
        self.assertEqual(result.status, ApplyStatus.APPLIED)
        self.assertEqual(len(hass.services.calls), 3)
        self.assertEqual(sleep.await_args_list, [call(1.0), call(2.0)])
        await controller.async_shutdown()

    @patch(
        "custom_components.smart_led_manager.controllers.rgb.asyncio.sleep",
        new_callable=AsyncMock,
    )
    async def test_retry_exhaustion_retains_current_intent(
        self, sleep: AsyncMock
    ) -> None:
        self._use_retry_clock(sleep)
        hass = _Hass(_state(STATE_UNAVAILABLE))
        hass.services = _Services(
            [HomeAssistantError("device did not respond") for _ in range(3)]
        )
        controller = RGBLightController(
            hass,
            minimum_interval=0.1,
            max_recovery_attempts=3,
            retry_base_delay=1,
            retry_max_delay=4,
        )
        await controller.async_apply("light.strip", LightCommand(color=(0, 0, 255)))
        hass.states.values["light.strip"] = _state()

        result = await controller.async_retry("light.strip")

        self.assertEqual(result.status, ApplyStatus.OFFLINE)
        self.assertIn("failed after 3 attempts", result.detail)
        self.assertEqual(len(hass.services.calls), 3)
        self.assertEqual(sleep.await_args_list, [call(1.0), call(2.0)])
        self.assertEqual(controller.pending_targets, frozenset())
        self.assertIn("light.strip", controller.retained_targets)
        await controller.async_shutdown()

    @patch(
        "custom_components.smart_led_manager.controllers.rgb.asyncio.sleep",
        new_callable=AsyncMock,
    )
    async def test_default_recovery_window_is_bounded_and_progressive(
        self, sleep: AsyncMock
    ) -> None:
        self._use_retry_clock(sleep)
        hass = _Hass(_state(STATE_UNAVAILABLE))
        hass.services = _Services(
            [HomeAssistantError("device did not respond") for _ in range(8)]
        )
        controller = RGBLightController(hass, minimum_interval=0.1)
        await controller.async_apply("light.strip", LightCommand(color=(255, 0, 0)))
        hass.states.values["light.strip"] = _state(STATE_ON)

        result = await controller.async_retry("light.strip")

        self.assertEqual(result.status, ApplyStatus.OFFLINE)
        self.assertIn("failed after 8 attempts", result.detail)
        self.assertEqual(len(hass.services.calls), 8)
        self.assertEqual(
            sleep.await_args_list,
            [call(5.0), call(10.0), call(20.0), call(40.0)] + [call(60.0)] * 3,
        )
        self.assertEqual(controller.pending_targets, frozenset())
        self.assertIn("light.strip", controller.retained_targets)
        await controller.async_shutdown()

    async def test_cancel_during_retry_backoff_discards_current_intent(self) -> None:
        hass = _Hass(_state(STATE_UNAVAILABLE))
        hass.services = _Services([HomeAssistantError("device did not respond")])
        controller = RGBLightController(
            hass,
            minimum_interval=0.1,
            retry_base_delay=60,
            retry_max_delay=60,
        )
        await controller.async_apply("light.strip", LightCommand(color=(255, 128, 0)))
        hass.states.values["light.strip"] = _state()
        pending = asyncio.create_task(controller.async_retry("light.strip"))
        await hass.services.attempted.wait()

        await controller.async_cancel("light.strip")
        result = await pending

        self.assertEqual(result.status, ApplyStatus.SUPERSEDED)
        self.assertEqual(len(hass.services.calls), 1)
        self.assertNotIn("light.strip", controller.pending_targets)
        await controller.async_shutdown()

    async def test_new_intent_supersedes_command_waiting_in_retry_backoff(
        self,
    ) -> None:
        hass = _Hass(_state(STATE_UNAVAILABLE))
        hass.services = _Services([HomeAssistantError("device did not respond"), None])
        controller = RGBLightController(
            hass,
            minimum_interval=0.1,
            retry_base_delay=1,
            retry_max_delay=1,
        )
        backoff_started = asyncio.Event()
        release_backoff = asyncio.Event()

        async def _wait_for_release(delay: float) -> None:
            if delay == 1.0:
                backoff_started.set()
                await release_backoff.wait()
            else:
                self.assertLessEqual(delay, 0.1)

        with patch(
            "custom_components.smart_led_manager.controllers.rgb.asyncio.sleep",
            side_effect=_wait_for_release,
        ):
            await controller.async_apply(
                "light.strip", LightCommand(color=(255, 128, 0))
            )
            hass.states.values["light.strip"] = _state()
            old = asyncio.create_task(controller.async_retry("light.strip"))
            await backoff_started.wait()
            new = asyncio.create_task(
                controller.async_apply("light.strip", LightCommand(color=(0, 0, 255)))
            )
            release_backoff.set()
            old_result, new_result = await asyncio.gather(old, new)

        self.assertEqual(old_result.status, ApplyStatus.SUPERSEDED)
        self.assertEqual(new_result.status, ApplyStatus.APPLIED)
        self.assertEqual(
            [item[2][ATTR_RGB_COLOR] for item in hass.services.calls],
            [(255, 128, 0), (0, 0, 255)],
        )
        await controller.async_shutdown()

    async def test_shutdown_during_retry_backoff_cancels_all_work(self) -> None:
        hass = _Hass(_state(STATE_UNAVAILABLE))
        hass.services = _Services([HomeAssistantError("device did not respond")])
        controller = RGBLightController(
            hass,
            minimum_interval=0.1,
            retry_base_delay=60,
            retry_max_delay=60,
        )
        await controller.async_apply("light.strip", LightCommand(color=(0, 0, 255)))
        hass.states.values["light.strip"] = _state()
        pending = asyncio.create_task(controller.async_retry("light.strip"))
        await hass.services.attempted.wait()

        await controller.async_shutdown()
        result = await pending

        self.assertEqual(result.status, ApplyStatus.SUPERSEDED)
        self.assertEqual(len(hass.services.calls), 1)
        self.assertEqual(controller.pending_targets, frozenset())
        self.assertEqual(controller._workers, {})

    async def test_invalidated_cached_state_forces_physical_resend(self) -> None:
        hass = _Hass(_state())
        controller = RGBLightController(hass, minimum_interval=0.1)
        command = LightCommand(color=(0, 0, 255))
        first = await controller.async_apply("light.strip", command)
        hass.states.values["light.strip"] = State(
            "light.strip",
            STATE_ON,
            {
                ATTR_SUPPORTED_COLOR_MODES: [ColorMode.RGB],
                ATTR_SUPPORTED_FEATURES: 0,
                ATTR_RGB_COLOR: (0, 0, 255),
            },
        )
        controller.invalidate_applied_state("light.strip")

        recovered = await controller.async_retry("light.strip")

        self.assertEqual(first.status, ApplyStatus.APPLIED)
        self.assertEqual(recovered.status, ApplyStatus.APPLIED)
        self.assertEqual(len(hass.services.calls), 2)
        await controller.async_shutdown()

    async def test_rejects_rgb_for_non_color_light(self) -> None:
        hass = _Hass(_state(modes=[ColorMode.COLOR_TEMP]))
        controller = RGBLightController(hass, minimum_interval=0.1)

        with self.assertRaises(UnsupportedLightCommandError):
            await controller.async_apply("light.strip", LightCommand(color=(255, 0, 0)))

        self.assertEqual(hass.services.calls, [])
        await controller.async_shutdown()

    async def test_new_desired_state_supersedes_delayed_frame(self) -> None:
        hass = _Hass(_state())
        controller = RGBLightController(hass, minimum_interval=0.1)
        controller._last_sent["light.strip"] = monotonic()

        old = asyncio.create_task(
            controller.async_apply("light.strip", LightCommand(color=(255, 0, 0)))
        )
        await asyncio.sleep(0.01)
        new = asyncio.create_task(
            controller.async_apply("light.strip", LightCommand(color=(0, 0, 255)))
        )
        old_result, new_result = await asyncio.gather(old, new)

        self.assertEqual(old_result.status, ApplyStatus.SUPERSEDED)
        self.assertEqual(new_result.status, ApplyStatus.APPLIED)
        self.assertEqual(len(hass.services.calls), 1)
        self.assertEqual(hass.services.calls[0][2][ATTR_RGB_COLOR], (0, 0, 255))
        await controller.async_shutdown()

    async def test_off_supersedes_a_delayed_frame_and_deduplicates(self) -> None:
        target = "light.strip"
        hass = _Hass(_state(STATE_ON))
        controller = RGBLightController(hass, minimum_interval=0.1)
        self.addAsyncCleanup(controller.async_shutdown)
        controller._last_sent[target] = monotonic()
        frame = asyncio.create_task(
            controller.async_apply(
                target, LightCommand(color=(10, 200, 10)), animated=True
            )
        )
        await asyncio.sleep(0)
        command = LightCommand(turn_on=False)
        off = await controller.async_apply(target, command, allow_turn_on=False)
        self.assertEqual((await frame).status, ApplyStatus.SUPERSEDED)
        self.assertEqual(off.status, ApplyStatus.APPLIED)
        duplicate = await controller.async_apply(target, command, allow_turn_on=False)
        self.assertEqual(duplicate.status, ApplyStatus.DEDUPLICATED)
        self.assertEqual(
            hass.services.calls, [("light", "turn_off", {"entity_id": target})]
        )

    async def test_cancel_discards_delayed_stale_command(self) -> None:
        """A winner release cannot leak a command waiting on the rate limit."""
        hass = _Hass(_state())
        controller = RGBLightController(hass, minimum_interval=0.1)
        controller._last_sent["light.strip"] = monotonic()

        pending = asyncio.create_task(
            controller.async_apply("light.strip", LightCommand(color=(255, 128, 0)))
        )
        await asyncio.sleep(0.01)
        await controller.async_cancel("light.strip")
        result = await pending

        self.assertEqual(result.status, ApplyStatus.SUPERSEDED)
        self.assertNotIn("light.strip", controller.pending_targets)
        self.assertEqual(hass.services.calls, [])
        await controller.async_shutdown()

    async def test_cancelled_in_flight_frame_invalidates_the_trusted_off_state(
        self,
    ) -> None:
        target = "light.strip"
        hass = _Hass(_state(STATE_OFF))
        controller = RGBLightController(hass, minimum_interval=0.1)
        self.addAsyncCleanup(controller.async_shutdown)
        accepted = asyncio.Event()
        physical_on = False
        calls = []

        async def send(_domain, service, _data, **_kwargs) -> None:
            nonlocal physical_on
            calls.append(service)
            physical_on = service == "turn_on"
            if physical_on:
                accepted.set()
                await asyncio.Future()

        hass.services.async_call = send
        off = LightCommand(turn_on=False)
        self.assertEqual(
            (await controller.async_apply(target, off)).status,
            ApplyStatus.ALREADY_MATCHED,
        )
        frame = asyncio.create_task(
            controller.async_apply(target, LightCommand(), animated=True)
        )
        await asyncio.wait_for(accepted.wait(), timeout=1)
        await controller.async_cancel(target)
        self.assertEqual((await frame).status, ApplyStatus.SUPERSEDED)
        self.assertEqual(
            (await controller.async_apply(target, off)).status, ApplyStatus.APPLIED
        )
        self.assertEqual(calls, ["turn_on", "turn_off"])
        self.assertFalse(physical_on)

    async def test_off_replaces_an_unverified_order_despite_an_older_off_report(
        self,
    ) -> None:
        target = "light.strip"
        hass = _Hass(_state(STATE_OFF))
        controller = RGBLightController(
            hass, minimum_interval=0.1, confirmation_window=5
        )
        self.addAsyncCleanup(controller.async_shutdown)
        checking = asyncio.Event()

        async def confirm(*_args) -> None:
            checking.set()
            await asyncio.Future()

        initial = await controller.async_apply(target, LightCommand())
        self.assertTrue(initial.verify_pending)
        with patch.object(controller, "_async_confirm", side_effect=confirm):
            verify = asyncio.create_task(controller.async_retry(target))
            await asyncio.wait_for(checking.wait(), timeout=1)
            await controller.async_cancel(target)
            self.assertEqual((await verify).status, ApplyStatus.SUPERSEDED)
        result = await controller.async_apply(target, LightCommand(turn_on=False))
        self.assertEqual(result.status, ApplyStatus.APPLIED)
        self.assertEqual(
            [service for _, service, _ in hass.services.calls], ["turn_on", "turn_off"]
        )

    async def test_reconnection_does_not_cancel_the_waiter_for_the_same_intent(
        self,
    ) -> None:
        target = "light.strip"
        hass = _Hass(_state(STATE_ON))
        controller = RGBLightController(hass, minimum_interval=0.1)
        self.addAsyncCleanup(controller.async_shutdown)
        accepted = asyncio.Event()
        calls = []

        async def send(_domain, service, _data, **_kwargs) -> None:
            calls.append(service)
            if len(calls) == 1:
                accepted.set()
                await asyncio.Future()

        hass.services.async_call = send
        original = asyncio.create_task(
            controller.async_apply(target, LightCommand(turn_on=False))
        )
        await asyncio.wait_for(accepted.wait(), timeout=1)
        controller.mark_unavailable(target)
        controller.invalidate_applied_state(target)
        reconnect = asyncio.create_task(controller.async_retry(target, reconnect=True))
        initial, retry = await asyncio.wait_for(
            asyncio.gather(original, reconnect), timeout=1
        )
        self.assertEqual(initial.status, ApplyStatus.SUPERSEDED)
        self.assertEqual(retry.status, ApplyStatus.APPLIED)
        self.assertEqual(calls, ["turn_off", "turn_off"])

    async def test_a_stalled_service_has_a_deadline_and_other_lights_can_send(
        self,
    ) -> None:
        stuck, side = "light.strip", "light.side"
        hass = _Hass(_state(STATE_ON))
        hass.states.values[side] = State(side, STATE_ON)
        controller = RGBLightController(hass, max_recovery_attempts=0)
        self.addAsyncCleanup(controller.async_shutdown)
        started = asyncio.Event()

        async def send(_domain, _service, data, **_kwargs) -> None:
            if data["entity_id"] == stuck:
                started.set()
                await asyncio.Future()

        hass.services.async_call = send
        off = LightCommand(turn_on=False)
        with patch(
            "custom_components.smart_led_manager.controllers.rgb._SERVICE_TIMEOUT", 0.2
        ):
            stalled = asyncio.create_task(controller.async_apply(stuck, off))
            await asyncio.wait_for(started.wait(), timeout=1)
            self.assertEqual(
                (await controller.async_apply(side, off)).status, ApplyStatus.APPLIED
            )
            self.assertFalse(stalled.done())
            result = await asyncio.wait_for(stalled, timeout=1)
        self.assertEqual(result.status, ApplyStatus.OFFLINE)
        self.assertIn("TimeoutError", result.detail)
        self.assertFalse(controller.pending_targets)

    async def test_command_expiring_before_dispatch_is_never_sent(self) -> None:
        hass = _Hass(_state())
        controller = RGBLightController(hass)
        self.addAsyncCleanup(controller.async_shutdown)
        queued = asyncio.Event()
        target = "light.strip"
        deadline = utc_now() + timedelta(seconds=1)
        dispatch = controller._async_dispatch

        async def dispatch_and_signal(*args):
            queued.set()
            return await dispatch(*args)

        with (
            patch.object(
                controller, "_async_dispatch", side_effect=dispatch_and_signal
            ),
            patch(
                "custom_components.smart_led_manager.controllers.rgb.utc_now"
            ) as clock,
        ):
            clock.return_value = deadline - timedelta(seconds=1)
            async with controller._global_lock:
                pending = asyncio.create_task(
                    controller.async_apply(
                        target,
                        LightCommand(color=(255, 128, 0)),
                        expires_at=deadline,
                    )
                )
                await asyncio.wait_for(queued.wait(), timeout=2)
                self.assertEqual(controller.pending_targets, {target})
                clock.return_value = deadline
            result = await pending

        self.assertEqual(result.status, ApplyStatus.SUPERSEDED)
        self.assertEqual(hass.services.calls, [])
        self.assertFalse(controller.pending_targets)
        self.assertFalse(controller.retained_targets)

    async def test_recovery_drops_an_expired_retained_intent(self) -> None:
        target = "light.strip"
        hass = _Hass(_state(STATE_UNAVAILABLE))
        controller = RGBLightController(hass)
        self.addAsyncCleanup(controller.async_shutdown)
        deadline = utc_now() + timedelta(seconds=1)
        with patch(
            "custom_components.smart_led_manager.controllers.rgb.utc_now"
        ) as clock:
            clock.return_value = deadline - timedelta(seconds=1)
            result = await controller.async_apply(
                target, LightCommand(color=(4, 5, 6)), expires_at=deadline
            )
            self.assertEqual(result.status, ApplyStatus.OFFLINE)
            self.assertIn(target, controller.retained_targets)
            self.assertFalse(controller.pending_targets)
            hass.states.values[target] = _state()
            clock.return_value = deadline
            retry = await controller.async_retry(target)

        self.assertEqual(retry.status, ApplyStatus.SUPERSEDED)
        self.assertFalse(controller.retained_targets)
        self.assertEqual(hass.services.calls, [])

    async def test_context_cache_is_pruned_without_event_context(self) -> None:
        """Platforms that drop Context cannot grow attribution memory forever."""
        controller = RGBLightController(_Hass(_state()), minimum_interval=0.1)
        controller._contexts["expired"] = 0

        self.assertFalse(controller.is_own_context(None))
        self.assertEqual(controller._contexts, {})


if __name__ == "__main__":
    unittest.main()
