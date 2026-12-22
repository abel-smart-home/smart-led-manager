"""Task-scoped, single-use state for the integration's configuration reload."""

from __future__ import annotations

from contextvars import ContextVar
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any

from .core.temporal import ResumePolicy
from .models import Request

if TYPE_CHECKING:
    from .coordinator import SmartLEDCoordinator


@dataclass(frozen=True, slots=True)
class TransientRun:
    """A catalog execution or an ad hoc notice with its original timing."""

    request: Request
    definition: dict[str, Any] | None
    timing: tuple[ResumePolicy, dict[str, float], frozenset[str]] | None


@dataclass(slots=True)
class ConfigurationReload:
    """Authorize transfer for one explicit and awaited configuration reload."""

    entry_id: str
    revision: str
    previous: SmartLEDCoordinator
    active: bool = True
    snapshot: tuple[TransientRun, ...] = ()

    def take(self, entry_id: str, revision: str) -> tuple[TransientRun, ...]:
        if not self.active or self.entry_id != entry_id or self.revision != revision:
            return ()
        snapshot, self.snapshot = self.snapshot, ()
        return snapshot


configuration_reload: ContextVar[ConfigurationReload | None] = ContextVar(
    "smart_led_manager_configuration_reload", default=None
)
