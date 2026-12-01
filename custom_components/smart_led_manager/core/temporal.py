"""In-memory budgets for one resumable request."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timedelta


@dataclass(frozen=True, slots=True)
class ResumePolicy:
    """Opt-in policy for a saved notice or a rule triggered by an event."""

    duration: float
    max_wait: int
    pause_unavailable: bool


@dataclass(slots=True)
class Budget:
    """Consume time only between two logical winner transitions."""

    seconds: float
    running_since: float | None = None

    def remaining(self, clock: float) -> float:
        elapsed = 0 if self.running_since is None else clock - self.running_since
        return max(0, self.seconds - elapsed)

    def set_running(self, clock: float, running: bool) -> None:
        if running == (self.running_since is not None):
            return
        self.seconds = self.remaining(clock)
        self.running_since = clock if running else None


@dataclass(slots=True)
class TimedRun:
    """Keep independent budgets and tombstones under a single request ID."""

    policy: ResumePolicy
    budgets: dict[str, Budget]
    finished: set[str] = field(default_factory=set)

    def reconcile(self, targets: frozenset[str], remaining_real: float) -> None:
        """Withdraw old targets and admit each new target at most once."""
        for target in self.budgets.keys() - targets:
            del self.budgets[target]
            self.finished.add(target)
        for target in targets - self.budgets.keys() - self.finished:
            if remaining_real > 0:
                self.budgets[target] = Budget(remaining_real)
            else:
                self.finished.add(target)

    def deadline(self, target: str, wall: datetime, clock: float) -> datetime | None:
        """Project the running monotonic budget onto the scheduler's UTC clock."""
        if (budget := self.budgets.get(target)) is None:
            return wall
        if budget.running_since is None:
            return None
        return wall + timedelta(seconds=budget.remaining(clock))
