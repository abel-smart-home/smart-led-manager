"""D.2 logical budgets, dynamic targets and safe transfer primitives."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

import pytest

from custom_components.smart_led_manager.core.engine import PriorityEngine
from custom_components.smart_led_manager.core.temporal import ResumePolicy
from custom_components.smart_led_manager.models import LightCommand, Request, TieBreaker
from custom_components.smart_led_manager.modules.modes import ModeManager
from custom_components.smart_led_manager.modules.rule_schema import (
    RuleValidationError,
    normalize_rule,
    resume_policy,
)

A, B, C = "light.room", "light.kitchen", "light.desk"
BASE = datetime(2026, 11, 30, tzinfo=UTC)


class Clock:
    seconds = 0.0

    def now(self) -> datetime:
        return BASE + timedelta(seconds=self.seconds)

    def monotonic(self) -> float:
        return self.seconds

    def engine(self) -> PriorityEngine:
        return PriorityEngine(clock=self.now, monotonic_clock=self.monotonic)

    def request(
        self,
        key: str,
        targets: frozenset[str],
        priority: int = 70,
        duration: float | None = None,
    ) -> Request:
        now = self.now()
        return Request(
            key,
            "test",
            key,
            "notification",
            targets,
            priority,
            LightCommand(),
            activated_at=now,
            updated_at=now,
            expires_at=now + timedelta(seconds=duration) if duration else None,
        )


async def test_realtime_and_fractional_deadlines_stay_exact() -> None:
    clock = Clock()
    engine = clock.engine()
    await engine.async_submit(clock.request("ceiling", frozenset({A}), 90))
    await engine.async_submit(
        clock.request("legacy", frozenset({A, B}), duration=0.125)
    )
    assert await engine.async_next_expiry() == BASE + timedelta(seconds=0.125)
    clock.seconds = 0.125
    assert [change.target for change in await engine.async_expire()] == [B]
    assert (await engine.async_winner(A)).request_id == "ceiling"
    assert await engine.async_winner(B) is None


@pytest.mark.parametrize("pause", [False, True])
async def test_off_mode_ranks_and_preserves_notice_lifetime(pause) -> None:
    clock = Clock()
    engine = clock.engine()
    zones = [{"zone_id": "room", "name": "Sala", "targets": [A]}]
    modes = ModeManager(
        engine,
        zones,
        [
            {
                "mode_id": "off",
                "zone_id": "room",
                "name": "Apagado",
                "targets": [A],
                "turn_on": False,
                "priority": 80,
            },
            {
                "mode_id": "ceiling",
                "zone_id": "room",
                "name": "Apagado alto",
                "targets": [A],
                "turn_on": False,
                "priority": 100,
            },
        ],
        frozenset({A}),
        clock=clock.now,
    )
    await engine.async_submit(clock.request("lower", frozenset({A}), 40))
    await modes.async_activate("off")
    assert not (await engine.async_winner(A)).command.turn_on
    clock.seconds = 1
    await engine.async_submit(
        clock.request("notice", frozenset({A}), 90, 10),
        resume=ResumePolicy(10, 60, False) if pause else None,
    )
    assert (await engine.async_winner(A)).request_id == "notice"
    clock.seconds = 4
    await modes.async_activate("ceiling")
    assert not (await engine.async_winner(A)).command.turn_on
    before = await engine.async_requests()
    assert not (await modes.async_activate("ceiling")).changed
    assert await engine.async_requests() == before
    if pause:
        assert (await engine.async_timing_snapshot())["notice"][1] == {A: 7}
    clock.seconds = 14
    await engine.async_expire()
    await modes.async_activate("off")
    if pause:
        assert (await engine.async_winner(A)).request_id == "notice"
        clock.seconds = 21
        await engine.async_expire()
    assert not (await engine.async_winner(A)).command.turn_on
    clock.seconds = 22
    await engine.async_submit(
        clock.request("paused", frozenset({A}), 70, 10),
        resume=ResumePolicy(10, 60, False),
    )
    await modes.async_activate("ceiling")
    clock.seconds = 23
    await engine.async_submit(clock.request("tie", frozenset({A}), 100))
    assert (await engine.async_winner(A)).request_id == "tie"
    await engine.async_set_tie_breaker(TieBreaker.OLDEST)
    assert not (await engine.async_winner(A)).command.turn_on
    assert await engine.async_next_expiry() == BASE + timedelta(seconds=92)
    clock.seconds = 92
    await engine.async_expire()
    assert not any(
        request.request_id == "paused" for request in await engine.async_requests()
    )
    await engine.async_cancel("tie")
    await modes.async_set_zone_mode("room", None)
    assert (await engine.async_winner(A)).request_id == "lower"


async def test_resumes_remaining_time_per_light_and_keeps_original_rank() -> None:
    clock = Clock()
    engine = clock.engine()
    await engine.async_submit(
        clock.request("notice", frozenset({A, B}), duration=10),
        resume=ResumePolicy(10, 300, False),
    )
    clock.seconds = 3
    await engine.async_submit(clock.request("ceiling", frozenset({A}), 90, 15))
    clock.seconds = 10
    assert [change.target for change in await engine.async_expire()] == [B]
    assert await engine.async_winner(B) is None
    clock.seconds = 18
    await engine.async_expire()
    winner = await engine.async_winner(A)
    assert winner.activated_at == BASE
    assert winner.expires_at == BASE + timedelta(seconds=310)
    assert engine.delivery_deadline(winner, A) == BASE + timedelta(seconds=25)
    clock.seconds = 25
    assert not engine.is_winner(A, "notice")
    assert engine.delivery_deadline(winner, A) == clock.now()
    assert [change.target for change in await engine.async_expire()] == [A]
    assert await engine.async_requests() == ()


async def test_initial_mask_and_multiple_pauses_keep_the_same_absolute_boundary() -> (
    None
):
    clock = Clock()
    engine = clock.engine()
    await engine.async_submit(clock.request("ceiling", frozenset({A}), 90))
    await engine.async_submit(
        clock.request("notice", frozenset({A}), duration=10),
        resume=ResumePolicy(10, 60, True),
    )
    clock.seconds = 20
    await engine.async_cancel("ceiling")
    clock.seconds = 22
    await engine.async_set_available(A, False)
    clock.seconds = 40
    await engine.async_set_available(A, True)
    clock.seconds = 43
    await engine.async_set_available(A, False)
    snapshot = await engine.async_timing_snapshot()
    assert snapshot["notice"][1] == {A: 5}
    assert await engine.async_next_expiry() == BASE + timedelta(seconds=70)
    clock.seconds = 70
    await engine.async_expire()
    await engine.async_set_available(A, True)
    assert await engine.async_winner(A) is None


async def test_offline_pause_disabled_and_later_renewal_do_not_accumulate() -> None:
    clock = Clock()
    engine = clock.engine()
    await engine.async_set_available(A, False)
    await engine.async_submit(
        clock.request("notice", frozenset({A}), duration=10),
        resume=ResumePolicy(10, 60, False),
    )
    clock.seconds = 7
    assert (await engine.async_timing_snapshot())["notice"][1] == {A: 3}
    await engine.async_submit(
        clock.request("notice", frozenset({A}), duration=10),
        resume=ResumePolicy(10, 60, False),
    )
    assert (await engine.async_timing_snapshot())["notice"][1] == {A: 10}
    assert len(await engine.async_requests()) == 1
    await engine.async_cancel("notice")
    assert await engine.async_next_expiry() is None


async def test_dynamic_targets_share_original_time_and_cannot_return_after_removal() -> (
    None
):
    clock = Clock()
    engine = clock.engine()
    await engine.async_submit(
        clock.request("rule:timed", frozenset({A, B}), duration=10),
        resume=ResumePolicy(10, 60, False),
    )
    clock.seconds = 4
    changes = await engine.async_reconcile_timed_targets(
        "rule:timed", frozenset({B, C})
    )
    assert [change.target for change in changes] == sorted((A, C))
    _, balances, finished = (await engine.async_timing_snapshot())["rule:timed"]
    assert balances == {B: 6, C: 6}
    assert finished == {A}
    await engine.async_reconcile_timed_targets("rule:timed", frozenset({A, B, C}))
    assert await engine.async_winner(A) is None
    clock.seconds = 10
    await engine.async_expire()
    await engine.async_reconcile_timed_targets("rule:timed", frozenset({A}))
    assert await engine.async_requests() == ()


async def test_event_can_admit_a_new_target_after_temporarily_losing_all() -> None:
    clock = Clock()
    engine = clock.engine()
    await engine.async_submit(
        clock.request("rule:timed", frozenset({A}), duration=10),
        resume=ResumePolicy(10, 60, False),
    )
    clock.seconds = 2
    await engine.async_reconcile_timed_targets("rule:timed", frozenset())
    assert await engine.async_winner(A) is None
    clock.seconds = 4
    await engine.async_reconcile_timed_targets("rule:timed", frozenset({A, B}))
    assert await engine.async_winner(A) is None
    assert (await engine.async_timing_snapshot())["rule:timed"][1] == {B: 6}
    assert await engine.async_next_expiry() == BASE + timedelta(seconds=10)


async def test_handoff_preserves_budget_deadline_and_tombstones() -> None:
    clock = Clock()
    old = clock.engine()
    await old.async_submit(
        clock.request("notice", frozenset({A, B}), duration=10),
        resume=ResumePolicy(10, 60, False),
    )
    clock.seconds = 2
    await old.async_reconcile_timed_targets("notice", frozenset({A}))
    snapshot = (await old.async_timing_snapshot())["notice"]
    (request,) = await old.async_requests()
    clock.seconds = 18
    new = clock.engine()
    await new.async_restore_run(request, snapshot)
    assert await new.async_next_expiry() == BASE + timedelta(seconds=26)
    assert (await new.async_timing_snapshot())["notice"][2] == {B}
    clock.seconds = 70
    assert await clock.engine().async_restore_run(request, snapshot) == ()


@pytest.mark.parametrize("kind", ["notice", "event"])
def test_shared_schema_validates_opt_in_without_rewriting_legacy(kind) -> None:
    rule = {
        "id": "safe",
        "name": "Test",
        "type": kind,
        "targets": [A],
        "duration": 0.125,
    }
    if kind == "event":
        rule["trigger"] = {"platform": "event", "event_type": "slm_test"}
    assert "temporary_policy" not in normalize_rule(rule)
    assert resume_policy(normalize_rule({**rule, "temporary_policy": "resume"})) == (
        ResumePolicy(0.125, 300, False)
    )
    for fields in ({"max_wait": 31}, {"max_wait": True}, {"pause_unavailable": "yes"}):
        with pytest.raises(RuleValidationError):
            normalize_rule({**rule, "temporary_policy": "resume", **fields})
