"""Concurrency-safe per-target priority engine."""

from __future__ import annotations

import asyncio
from collections.abc import Callable, Iterable
from dataclasses import replace
from datetime import datetime, timedelta
from time import monotonic
from typing import Any

from ..models import (
    DecisionChange,
    Request,
    TemporaryPolicy,
    TieBreaker,
    ensure_utc,
    utc_now,
)
from .priority import choose_winner, ranking_key
from .temporal import Budget, ResumePolicy, TimedRun

Clock = Callable[[], datetime]


class PriorityEngine:
    """Store requests and resolve one deterministic winner per target.

    Mutations are protected by one asyncio lock.  They return decision changes
    instead of invoking I/O while the lock is held; the Home Assistant layer can
    then cancel animations and apply commands without creating an engine
    re-entrancy deadlock.
    """

    def __init__(
        self,
        *,
        tie_breaker: TieBreaker = TieBreaker.NEWEST,
        clock: Clock = utc_now,
        monotonic_clock: Callable[[], float] = monotonic,
    ) -> None:
        self._tie_breaker = TieBreaker(tie_breaker)
        self._clock = clock
        self._monotonic = monotonic_clock
        self._requests: dict[str, Request] = {}
        self._timed: dict[str, TimedRun] = {}
        self._unavailable: set[str] = set()
        self._reported_temporal_winners: dict[str, Request | None] = {}
        self._lock = asyncio.Lock()

    @property
    def tie_breaker(self) -> TieBreaker:
        """Return the configured tie policy."""

        return self._tie_breaker

    async def async_set_tie_breaker(
        self, tie_breaker: TieBreaker
    ) -> tuple[DecisionChange, ...]:
        """Change tie policy and report every resulting target decision."""

        policy = TieBreaker(tie_breaker)
        async with self._lock:
            if policy is self._tie_breaker:
                return ()
            now = self._now()
            targets = self._all_targets()
            previous = self._winners(targets, now)
            self._tie_breaker = policy
            return self._changes(previous, targets, now, "tie_breaker")

    async def async_submit(
        self, request: Request, *, resume: ResumePolicy | None = None
    ) -> tuple[DecisionChange, ...]:
        """Create or replace a request atomically.

        Replacing a losing request still updates the stored request even when no
        decision changes are returned.  Its newest state is therefore applied if
        a higher-priority request later ends.
        """

        if not isinstance(request, Request):
            raise TypeError("request must be a Request")
        async with self._lock:
            now = self._now()
            old = self._requests.get(request.request_id)
            targets = set(request.targets)
            if old is not None:
                targets.update(old.targets)
            previous = self._winners(targets, now)
            self._timed.pop(request.request_id, None)
            if resume is not None:
                if request.persistent or request.expires_at is None:
                    raise ValueError("resumable intent must be transient and bounded")
                request = replace(
                    request,
                    temporary_policy=TemporaryPolicy.RESUME,
                    expires_at=request.expires_at + timedelta(seconds=resume.max_wait),
                )
                self._timed[request.request_id] = TimedRun(
                    resume,
                    {target: Budget(resume.duration) for target in request.targets},
                )
            self._requests[request.request_id] = request
            return self._changes(previous, targets, now, "submit")

    async def async_reconcile_timed_targets(
        self, request_id: str, targets: frozenset[str]
    ) -> tuple[DecisionChange, ...]:
        """Change dynamic eligibility without renewing a timer or its rank."""
        async with self._lock:
            run = self._timed.get(request_id)
            if run is None:
                return ()
            request = self._requests[request_id]
            now = self._now()
            affected = request.targets | targets
            previous = self._winners(affected, now)
            elapsed = (now - request.activated_at).total_seconds()
            run.reconcile(targets, max(0, run.policy.duration - elapsed))
            if not request.is_valid(now) or (
                not run.budgets and elapsed >= run.policy.duration
            ):
                del self._timed[request_id]
                del self._requests[request_id]
            elif targets:
                self._requests[request_id] = replace(request, targets=targets)
            return self._changes(previous, affected, now, "targets")

    async def async_set_available(self, target: str, available: bool) -> None:
        """Pause or resume the budget of the same logical winner on availability."""
        async with self._lock:
            if available:
                self._unavailable.discard(target)
            else:
                self._unavailable.add(target)
            winner = self._winner(target, self._now(), self._monotonic())
            self._update_budget(target, winner, self._monotonic())

    def watches_availability(self, target: str) -> bool:
        """Return whether availability changes a current or masked budget."""
        return any(
            run.policy.pause_unavailable and target in run.budgets
            for run in self._timed.values()
        )

    def manages_timing(self, request_id: str) -> bool:
        """Identify executions created by this runtime's opt-in path."""
        return request_id in self._timed

    def delivery_deadline(self, request: Request, target: str) -> datetime | None:
        """Return the current target deadline for new frames and retained delivery."""
        now = self._now()
        current = self._requests.get(request.request_id)
        run = self._timed.get(request.request_id)
        if (
            run is None
            or current is None
            or current.activated_at != request.activated_at
        ):
            return now
        clock = self._monotonic()
        if self._winner(target, now, clock) != current:
            return now
        deadline = run.deadline(target, now, clock)
        return (
            min(deadline, current.expires_at)
            if deadline is not None
            else current.expires_at
        )

    def is_winner(self, target: str, request_id: str | None) -> bool:
        """Revalidate a dispatch while an earlier decision is being cancelled."""
        winner = self._winner(target, self._now(), self._monotonic())
        return winner is not None and winner.request_id == request_id

    async def async_timing_snapshot(
        self,
    ) -> dict[str, tuple[ResumePolicy, dict[str, float], frozenset[str]]]:
        """Read active monotonic balances without charging time between runtimes."""
        async with self._lock:
            clock = self._monotonic()
            return {
                key: (
                    run.policy,
                    {
                        target: budget.remaining(clock)
                        for target, budget in run.budgets.items()
                    },
                    frozenset(run.finished),
                )
                for key, run in self._timed.items()
            }

    async def async_restore_run(
        self,
        request: Request,
        snapshot: tuple[ResumePolicy, dict[str, float], frozenset[str]] | None,
    ) -> tuple[DecisionChange, ...]:
        """Import a previously validated in-memory run with its original boundary."""
        async with self._lock:
            now = self._now()
            if request.persistent or not request.is_valid(now):
                return ()
            previous = self._winners(request.targets, now)
            if snapshot is not None:
                policy, balances, finished = snapshot
                budgets = {
                    target: Budget(seconds)
                    for target, seconds in balances.items()
                    if seconds > 0 and target in request.targets
                }
                if not budgets:
                    return ()
                self._timed[request.request_id] = TimedRun(
                    policy, budgets, set(finished) | (balances.keys() - budgets.keys())
                )
            self._requests[request.request_id] = request
            return self._changes(previous, request.targets, now, "reload")

    async def async_deactivate(
        self, request_id: str, *, updated_at: datetime | None = None
    ) -> tuple[DecisionChange, ...]:
        """Mark a request inactive while retaining it for history/storage."""

        async with self._lock:
            current = self._requests.get(request_id)
            if current is None or not current.active:
                return ()
            now = self._now()
            changed_at = ensure_utc(updated_at or now, field_name="updated_at")
            previous = self._winners_before_removal((current,), current.targets, now)
            self._timed.pop(request_id, None)
            self._requests[request_id] = replace(
                current, active=False, updated_at=changed_at
            )
            return self._changes(previous, current.targets, now, "deactivate")

    async def async_cancel(self, request_id: str) -> tuple[DecisionChange, ...]:
        """Remove one request and report affected targets."""

        async with self._lock:
            current = self._requests.get(request_id)
            if current is None:
                return ()
            now = self._now()
            previous = self._winners_before_removal((current,), current.targets, now)
            self._timed.pop(request_id, None)
            del self._requests[request_id]
            return self._changes(previous, current.targets, now, "cancel")

    async def async_cancel_matching(
        self, predicate: Callable[[Request], bool]
    ) -> tuple[DecisionChange, ...]:
        """Remove all requests accepted by ``predicate`` in one transaction."""

        async with self._lock:
            matching = [
                request for request in self._requests.values() if predicate(request)
            ]
            if not matching:
                return ()
            now = self._now()
            targets = {target for request in matching for target in request.targets}
            previous = self._winners_before_removal(matching, targets, now)
            for request in matching:
                self._timed.pop(request.request_id, None)
                del self._requests[request.request_id]
            return self._changes(previous, targets, now, "cancel_matching")

    async def async_replace_matching(
        self,
        predicate: Callable[[Request], bool],
        request: Request | None,
        *,
        reason: str = "replace_matching",
    ) -> tuple[DecisionChange, ...]:
        """Remove matching requests and optionally insert one in one transaction.

        The returned decisions compare the state before the complete replacement
        with its final state. Consumers therefore never observe an intermediate
        winner while a mutually exclusive intent is switched.
        """

        if request is not None and not isinstance(request, Request):
            raise TypeError("request must be a Request or None")
        async with self._lock:
            matching = [
                current for current in self._requests.values() if predicate(current)
            ]
            if not matching and request is None:
                return ()
            now = self._now()
            targets = {target for current in matching for target in current.targets}
            if request is not None:
                targets.update(request.targets)
            previous = self._winners_before_removal(matching, targets, now)
            for current in matching:
                self._timed.pop(current.request_id, None)
                del self._requests[current.request_id]
            if request is not None:
                self._timed.pop(request.request_id, None)
                self._requests[request.request_id] = request
            return self._changes(previous, targets, now, reason)

    async def async_expire(
        self, now: datetime | None = None
    ) -> tuple[DecisionChange, ...]:
        """Discard every request whose real-time expiry has elapsed."""

        reference = ensure_utc(now or self._clock(), field_name="now")
        async with self._lock:
            clock = self._monotonic()
            expired = [
                request
                for request in self._requests.values()
                if request.expires_at is not None and request.expires_at <= reference
            ]
            targets = {target for request in expired for target in request.targets}
            for key, run in list(self._timed.items()):
                elapsed = {
                    target
                    for target, budget in run.budgets.items()
                    if budget.remaining(clock) <= 0
                }
                if not elapsed:
                    continue
                targets.update(elapsed)
                run.finished.update(elapsed)
                for target in elapsed:
                    del run.budgets[target]
                if not run.budgets and (request := self._requests[key]) not in expired:
                    expired.append(request)
            if not targets:
                return ()
            previous = self._winners_before_removal(expired, targets, reference)
            for request in expired:
                self._timed.pop(request.request_id, None)
                del self._requests[request.request_id]
            return self._changes(previous, targets, reference, "expire")

    async def async_restore(
        self, serialized: Iterable[dict[str, Any]], *, replace_existing: bool = False
    ) -> tuple[DecisionChange, ...]:
        """Restore valid serialized requests in one transaction.

        Expired records are deliberately discarded during recovery.  Duplicate
        identifiers in the input resolve deterministically to the last record.
        """

        restored: dict[str, Request] = {}
        for item in serialized:
            request = Request.from_dict(item)
            restored[request.request_id] = request

        async with self._lock:
            now = self._now()
            restored = {
                request_id: request
                for request_id, request in restored.items()
                if request.is_valid(now)
            }
            targets = self._all_targets()
            targets.update(
                target for request in restored.values() for target in request.targets
            )
            previous = self._winners(targets, now)
            if replace_existing:
                self._requests.clear()
                self._timed.clear()
            self._requests.update(restored)
            return self._changes(previous, targets, now, "restore")

    async def async_winner(
        self, target: str, *, now: datetime | None = None
    ) -> Request | None:
        """Return the current winner for one target."""

        async with self._lock:
            reference = ensure_utc(now or self._clock(), field_name="now")
            return self._winner(target, reference, self._monotonic())

    async def async_requests(self) -> tuple[Request, ...]:
        """Return an immutable, identifier-sorted request snapshot."""

        async with self._lock:
            return tuple(self._requests[key] for key in sorted(self._requests))

    async def async_serialize(
        self, *, persistent_only: bool = False
    ) -> list[dict[str, Any]]:
        """Return JSON-compatible storage records."""

        async with self._lock:
            requests = self._requests.values()
            if persistent_only:
                requests = (
                    request
                    for request in requests
                    if request.persistent and request.active
                )
            return [
                request.to_dict()
                for request in sorted(requests, key=lambda item: item.request_id)
            ]

    async def async_next_expiry(self) -> datetime | None:
        """Return the earliest future expiry among active requests."""

        async with self._lock:
            now = self._now()
            expiries = [
                request.expires_at
                for request in self._requests.values()
                if request.active
                and request.expires_at is not None
                and request.expires_at > now
            ]
            clock = self._monotonic()
            for key, run in self._timed.items():
                expiries.append(self._requests[key].expires_at)
                expiries.extend(
                    now + timedelta(seconds=budget.remaining(clock))
                    for budget in run.budgets.values()
                    if budget.running_since is not None
                )
            return min(expiries, default=None)

    def _now(self) -> datetime:
        return ensure_utc(self._clock(), field_name="clock")

    def _all_targets(self) -> set[str]:
        return {
            target for request in self._requests.values() for target in request.targets
        }

    def _winners(
        self, targets: Iterable[str], now: datetime
    ) -> dict[str, Request | None]:
        clock = self._monotonic()
        return {target: self._winner(target, now, clock) for target in targets}

    def _winner(self, target: str, now: datetime, clock: float) -> Request | None:
        return choose_winner(
            (
                request
                for key, request in self._requests.items()
                if key not in self._timed
                or (
                    (budget := self._timed[key].budgets.get(target)) is not None
                    and budget.remaining(clock) > 0
                )
            ),
            target,
            self._tie_breaker,
            now=now,
        )

    def _update_budget(self, target: str, winner: Request | None, clock: float) -> bool:
        tracked = False
        for key, run in self._timed.items():
            if (budget := run.budgets.get(target)) is None:
                continue
            tracked = True
            budget.set_running(
                clock,
                winner is not None
                and winner.request_id == key
                and (
                    not run.policy.pause_unavailable or target not in self._unavailable
                ),
            )
        return tracked

    def _changes(
        self,
        previous: dict[str, Request | None],
        targets: Iterable[str],
        now: datetime,
        reason: str,
    ) -> tuple[DecisionChange, ...]:
        changes: list[DecisionChange] = []
        clock = self._monotonic()
        for target in sorted(set(targets)):
            current = self._winner(target, now, clock)
            before = self._reported_temporal_winners.pop(target, previous.get(target))
            if self._update_budget(target, current, clock):
                self._reported_temporal_winners[target] = current
            if (
                reason == "targets"
                and before is not None
                and current is not None
                and before.request_id == current.request_id
                and before.activated_at == current.activated_at
            ):
                continue
            if before != current:
                changes.append(
                    DecisionChange(
                        target=target,
                        previous=before,
                        current=current,
                        reason=reason,
                    )
                )
        return tuple(changes)

    def _winner_before_expiry(self, target: str, reference: datetime) -> Request | None:
        """Resolve the winner just before an exact expiry boundary."""

        candidates = [
            request
            for request in self._requests.values()
            if target in request.targets
            and request.active
            and (request.expires_at is None or request.expires_at >= reference)
        ]
        if not candidates:
            return None
        return min(
            candidates, key=lambda request: ranking_key(request, self._tie_breaker)
        )

    def _winners_before_removal(
        self,
        requests: Iterable[Request],
        targets: Iterable[str],
        reference: datetime,
    ) -> dict[str, Request | None]:
        """Resolve physical winners before intent is removed or disabled."""

        # A timer or terminal action can run after a wall-clock deadline.
        # Reconstruct each affected target at its earliest active expiry boundary,
        # not at the later processing time, so a still-visible expired winner is
        # included in the previous decision. Inactive records never define a
        # physical decision boundary.
        boundaries: dict[str, datetime] = {}
        for request in requests:
            expires_at = request.expires_at
            if not request.active or expires_at is None or expires_at > reference:
                continue
            for target in request.targets:
                boundary = boundaries.get(target)
                if boundary is None or expires_at < boundary:
                    boundaries[target] = expires_at

        previous: dict[str, Request | None] = {}
        for target in targets:
            boundary = boundaries.get(target)
            previous[target] = (
                self._winner_before_expiry(target, boundary)
                if boundary is not None
                else self._winner(target, reference, self._monotonic())
            )
        return previous
