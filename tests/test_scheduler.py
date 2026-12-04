"""Tests for cancellable expiration and animation scheduling."""

from __future__ import annotations

import asyncio
import unittest
from datetime import timedelta

from custom_components.smart_led_manager.core.scheduler import (
    AnimationScheduler,
    DeadlineScheduler,
)
from custom_components.smart_led_manager.models import (
    AnimationKind,
    AnimationSpec,
    LightCommand,
    Request,
    utc_now,
)


def _request(animation: AnimationSpec) -> Request:
    now = utc_now()
    return Request(
        request_id="animated",
        source="test",
        name="Animated",
        module="test",
        targets=frozenset({"light.strip"}),
        priority=70,
        command=LightCommand(color=(255, 0, 0), brightness=200, animation=animation),
        activated_at=now,
        updated_at=now,
    )


class SchedulerTests(unittest.IsolatedAsyncioTestCase):
    """Verify replacement and cancellation behavior."""

    async def test_deadline_callback_can_schedule_next_deadline(self) -> None:
        scheduler = DeadlineScheduler()
        called: list[int] = []
        completed = asyncio.Event()

        async def second() -> None:
            called.append(2)
            completed.set()

        async def first() -> None:
            called.append(1)
            scheduler.schedule(utc_now() + timedelta(milliseconds=10), second)

        scheduler.schedule(utc_now() + timedelta(milliseconds=10), first)
        await asyncio.wait_for(completed.wait(), timeout=1)

        self.assertEqual(called, [1, 2])
        await scheduler.async_shutdown()

    async def test_shutdown_cancels_a_due_callback_waiting_on_a_mutation(self) -> None:
        scheduler = DeadlineScheduler()
        lock = asyncio.Lock()
        started = asyncio.Event()
        completed = asyncio.Event()
        cancelled = asyncio.Event()

        async def expire() -> None:
            started.set()
            try:
                async with lock:
                    completed.set()
            except asyncio.CancelledError:
                cancelled.set()
                raise

        async with lock:
            scheduler.schedule(utc_now(), expire)
            await asyncio.wait_for(started.wait(), timeout=1)
            await asyncio.wait_for(scheduler.async_shutdown(), timeout=1)
            self.assertTrue(cancelled.is_set())
        self.assertFalse(completed.is_set())

    async def test_new_winner_cancels_continuous_animation(self) -> None:
        scheduler = AnimationScheduler()
        frames: list[LightCommand] = []

        async def apply(command: LightCommand) -> None:
            frames.append(command)

        await scheduler.async_apply(
            "light.strip",
            _request(AnimationSpec(kind=AnimationKind.BLINK, interval=0.2)),
            apply,
        )
        await asyncio.sleep(0.12)
        await scheduler.async_apply("light.strip", _request(AnimationSpec()), apply)

        self.assertNotIn("light.strip", scheduler.active_targets)
        self.assertTrue(frames[-1].turn_on)
        self.assertEqual(frames[-1].color, (255, 0, 0))
        await scheduler.async_shutdown()

    async def test_cancelling_the_replacement_does_not_apply_the_new_frame(
        self,
    ) -> None:
        scheduler = AnimationScheduler()
        started = asyncio.Event()
        cleaning = asyncio.Event()
        sent = asyncio.Event()

        async def old_frame(_command: LightCommand) -> None:
            started.set()
            try:
                await asyncio.Future()
            finally:
                cleaning.set()
                await asyncio.Future()

        async def new_frame(_command: LightCommand) -> None:
            sent.set()

        target = "light.strip"
        animated = _request(AnimationSpec(kind=AnimationKind.BLINK))
        await scheduler.async_apply(target, animated, old_frame)
        await asyncio.wait_for(started.wait(), timeout=1)
        replacement = asyncio.create_task(
            scheduler.async_apply(target, _request(AnimationSpec()), new_frame)
        )
        await asyncio.wait_for(cleaning.wait(), timeout=1)
        replacement.cancel()
        with self.assertRaises(asyncio.CancelledError):
            await asyncio.wait_for(replacement, timeout=1)
        self.assertFalse(sent.is_set())
        self.assertFalse(scheduler.active_targets)

    async def test_finite_pulse_settles_on_base_command(self) -> None:
        scheduler = AnimationScheduler()
        frames: list[LightCommand] = []

        async def apply(command: LightCommand) -> None:
            frames.append(command)

        await scheduler.async_apply(
            "light.strip",
            _request(
                AnimationSpec(kind=AnimationKind.PULSE, interval=0.4, repetitions=1)
            ),
            apply,
        )
        await asyncio.sleep(0.55)

        self.assertEqual(frames[-1].brightness, 200)
        self.assertNotIn("light.strip", scheduler.active_targets)

    async def test_shutdown_cancels_animation_without_late_frames(self) -> None:
        scheduler = AnimationScheduler()
        frames: list[LightCommand] = []
        first_frame = asyncio.Event()

        async def apply(command: LightCommand) -> None:
            frames.append(command)
            first_frame.set()

        await scheduler.async_apply(
            "light.strip",
            _request(AnimationSpec(kind=AnimationKind.BLINK, interval=0.2)),
            apply,
        )
        await asyncio.wait_for(first_frame.wait(), timeout=1)

        await scheduler.async_shutdown()
        count_after_shutdown = len(frames)
        await asyncio.sleep(0.15)

        self.assertEqual(len(frames), count_after_shutdown)
        self.assertEqual(scheduler.active_targets, frozenset())


if __name__ == "__main__":
    unittest.main()
