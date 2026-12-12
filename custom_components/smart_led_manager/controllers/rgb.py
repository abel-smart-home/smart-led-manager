"""Capability-aware, rate-limited Home Assistant light controller."""

from __future__ import annotations

import asyncio
import logging
import math
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from datetime import datetime, timedelta
from time import monotonic

from homeassistant.components.light import (
    ATTR_BRIGHTNESS,
    ATTR_COLOR_MODE,
    ATTR_EFFECT,
    ATTR_EFFECT_LIST,
    ATTR_RGB_COLOR,
    ATTR_SUPPORTED_COLOR_MODES,
    ATTR_TRANSITION,
    ColorMode,
    LightEntityFeature,
)
from homeassistant.const import (
    ATTR_ENTITY_ID,
    ATTR_SUPPORTED_FEATURES,
    STATE_OFF,
    STATE_ON,
    STATE_UNAVAILABLE,
    STATE_UNKNOWN,
)
from homeassistant.core import Context, HomeAssistant, State, callback
from homeassistant.exceptions import (
    HomeAssistantError,
    ServiceValidationError,
    Unauthorized,
)
from homeassistant.helpers.event import (
    async_track_state_change_event,
    async_track_state_report_event,
)

from ..models import LightCommand, utc_now
from ..modules.targeting import is_aggregate_light
from .base import ApplyResult, ApplyStatus, UnsupportedLightCommandError

_LOGGER = logging.getLogger(__name__)
_SERVICE_TIMEOUT = 10.0

_COLOR_MODES = {
    ColorMode.HS,
    ColorMode.RGB,
    ColorMode.RGBW,
    ColorMode.RGBWW,
    ColorMode.XY,
}


@dataclass(frozen=True, slots=True)
class DispatchHistory:
    """Rate limits and uncertain deliveries, without retained commands or tasks."""

    last_sent: Mapping[str, float]
    last_issued_at: Mapping[str, datetime]
    last_global_sent: float
    contexts: Mapping[str, float]
    force_send: frozenset[str]


@dataclass(frozen=True, slots=True)
class _Desired:
    command: LightCommand
    allow_turn_on: bool
    expires_at: datetime | None
    animated: bool
    current_deadline: Callable[[], datetime | None] | None = None

    def expired(self) -> bool:
        deadline = self.current_deadline() if self.current_deadline else self.expires_at
        return deadline is not None and deadline <= utc_now()


@dataclass(frozen=True, slots=True)
class _Confirmation:
    not_before: datetime
    deadline: datetime
    turn_on: bool
    projection: Mapping[str, object]
    direct_rgb: bool

    def compare(
        self, state: State | None, *, deadline: datetime | None = None
    ) -> bool | None:
        """Compare a fresh HA report with the command sent to HA."""
        if (
            state is None
            or not self.not_before < state.last_reported <= (deadline or self.deadline)
            or state.state not in (STATE_ON, STATE_OFF)
        ):
            return None
        if (state.state == STATE_ON) != self.turn_on:
            return False
        if not self.turn_on:
            return True
        checks: list[bool | None] = []
        for key, tolerance in (
            (ATTR_BRIGHTNESS, 3),
            (ATTR_RGB_COLOR, 5),
            (ATTR_EFFECT, 0),
        ):
            if key not in self.projection:
                continue
            expected = self.projection[key]
            actual = state.attributes.get(key)
            if key == ATTR_RGB_COLOR:
                # HA may convert an RGB service argument to HS, XY, RGBW or
                # RGBWW. The derived RGB attribute cannot confirm that order.
                if (
                    not self.direct_rgb
                    or state.attributes.get(ATTR_COLOR_MODE) != ColorMode.RGB
                    or not isinstance(actual, (tuple, list))
                    or len(actual) != 3
                    or any(
                        type(channel) not in (int, float) or not math.isfinite(channel)
                        for channel in actual
                    )
                ):
                    checks.append(None)
                    continue
                checks.append(
                    all(
                        abs(a - b) <= tolerance
                        for a, b in zip(actual, expected, strict=True)
                    )
                )
            elif key == ATTR_BRIGHTNESS:
                if type(actual) not in (int, float) or not math.isfinite(actual):
                    checks.append(None)
                else:
                    checks.append(abs(actual - expected) <= tolerance)
            else:
                checks.append(None if actual is None else actual == expected)
        if False in checks:
            return False
        return None if None in checks else True


class RGBLightController:
    """Project logical commands onto existing Home Assistant lights.

    A target owns one worker. New desired states replace its pending state, so a
    backlog cannot replay obsolete animation frames after a higher priority wins.
    """

    def __init__(
        self,
        hass: HomeAssistant,
        *,
        minimum_interval: float = 0.75,
        global_minimum_interval: float = 0.05,
        max_parallel_commands: int = 4,
        max_recovery_attempts: int = 8,
        retry_base_delay: float = 5.0,
        retry_max_delay: float = 60.0,
        confirmation_window: int | None = None,
        may_send: Callable[[str], bool] | None = None,
    ) -> None:
        self._hass = hass
        self._may_send = may_send
        self._minimum_interval = max(0.1, float(minimum_interval))
        self._global_minimum_interval = max(0.0, float(global_minimum_interval))
        self._parallel = asyncio.Semaphore(max_parallel_commands)
        self._global_lock = asyncio.Lock()
        self._max_recovery_attempts = max(0, int(max_recovery_attempts))
        self._retry_base_delay = max(0.0, float(retry_base_delay))
        self._retry_max_delay = max(self._retry_base_delay, float(retry_max_delay))
        self._desired: dict[str, _Desired] = {}
        self._workers: dict[str, asyncio.Task[ApplyResult]] = {}
        self._retrying: set[str] = set()
        self._initial_attempt: set[str] = set()
        self._held: set[str] = set()
        self._offline: set[str] = set()
        self._stalled: set[str] = set()
        self._confirmation_window = confirmation_window
        self._confirmations: dict[str, _Confirmation] = {}
        self._delivery: dict[str, dict[str, object]] = {}
        self._last_sent: dict[str, float] = {}
        self._last_issued_at: dict[str, datetime] = {}
        self._last_global_sent = 0.0
        self._last_signature: dict[str, tuple[object, ...]] = {}
        self._force_send: set[str] = set()
        self._contexts: dict[str, float] = {}
        self._stopping = False

    @property
    def minimum_interval(self) -> float:
        """Return the per-target rate limit in seconds."""
        return self._minimum_interval

    @property
    def pending_targets(self) -> frozenset[str]:
        """Return targets with a live worker, including waits before dispatch."""
        return frozenset(
            target for target, task in self._workers.items() if not task.done()
        )

    @property
    def retained_targets(self) -> frozenset[str]:
        """Return last desired states retained for resync, even after a send."""
        return frozenset(self._desired)

    def delivery_diagnostics(self) -> dict[str, dict[str, object]]:
        """Return safe delivery results, without payloads or service errors."""
        return {target: dict(row) for target, row in self._delivery.items()}

    def is_confirming(self, target: str) -> bool:
        """Keep unattributed reports in the confirmation path during fixed sends."""
        desired = self._desired.get(target)
        worker = self._workers.get(target)
        return (
            self._confirmation_window is not None
            and desired is not None
            and not desired.animated
            and (
                target in self._confirmations
                or (worker is not None and not worker.done())
            )
        )

    def mark_unavailable(self, target: str) -> None:
        """Forget any outstanding confirmation when a device disappears."""
        self._offline.add(target)
        self._held.add(target)
        self._confirmations.pop(target, None)
        self._delivery[target] = {"state": "unavailable"}

    def update_minimum_interval(self, value: float) -> None:
        """Change the interval for future commands."""
        self._minimum_interval = max(0.1, float(value))

    def can_project_command(self, target: str, command: LightCommand) -> bool:
        """Check online capabilities without issuing an order during handoff."""
        state = self._hass.states.get(target)
        if state is None or state.state in {STATE_UNAVAILABLE, STATE_UNKNOWN}:
            return True  # Ordinary recovery revalidates when the device reports back.
        try:
            self._build_service_call(
                target, state,
                _Desired(command, allow_turn_on=True, expires_at=None, animated=False),
            )
        except UnsupportedLightCommandError:
            return False
        return True

    def dispatch_history(self) -> DispatchHistory:
        """Copy the transport state that a reloaded controller can safely reuse."""
        return DispatchHistory(
            self._last_sent.copy(),
            self._last_issued_at.copy(),
            self._last_global_sent,
            self._contexts.copy(),
            frozenset(self._force_send),
        )

    def inherit_dispatch_history(
        self, previous: DispatchHistory, authorized: frozenset[str]
    ) -> None:
        """Keep rate limits and recheck ambiguous sends across reloads."""
        self._last_sent.update(
            (target, timestamp)
            for target, timestamp in previous.last_sent.items()
            if target in authorized
        )
        self._last_issued_at.update(
            (target, timestamp)
            for target, timestamp in previous.last_issued_at.items()
            if target in authorized
        )
        self._last_global_sent = previous.last_global_sent
        self._contexts.update(previous.contexts)
        self._force_send.update(previous.force_send & authorized)

    async def async_apply(
        self,
        target: str,
        command: LightCommand,
        *,
        allow_turn_on: bool = True,
        expires_at: datetime | None = None,
        animated: bool = False,
        current_deadline: Callable[[], datetime | None] | None = None,
    ) -> ApplyResult:
        """Set the latest desired command and wait for its target worker."""
        if self._stopping:
            return ApplyResult(target, ApplyStatus.SUPERSEDED, "controller stopping")
        desired = _Desired(
            command, allow_turn_on, expires_at, animated, current_deadline
        )
        self._desired[target] = desired
        if animated and (target in self._held or target in self._stalled):
            return ApplyResult(target, ApplyStatus.RETAINED)

        return await self._async_wait_for_worker(target, desired)

    async def async_retry(
        self, target: str, *, reconnect: bool = False, reassert: bool = False
    ) -> ApplyResult | None:
        """Retry the retained current intent without creating a new generation."""
        desired = self._desired.get(target)
        if desired is None:
            return None
        if reconnect:
            worker = self._workers.get(target)
            if worker is not None and not worker.done():
                worker.cancel()
                await asyncio.gather(worker, return_exceptions=True)
                desired = self._desired.get(target)
                if desired is None:
                    return None
            self._offline.discard(target)
            self._stalled.discard(target)
            self._confirmations.pop(target, None)
            self._initial_attempt.add(target)
        elif target in self._stalled:
            return ApplyResult(target, ApplyStatus.RETAINED)
        elif reassert and target not in self._held and target not in self._offline:
            self._initial_attempt.add(target)
        self._retrying.add(target)
        return await self._async_wait_for_worker(target, desired, recovery=True)

    async def _async_wait_for_worker(
        self, target: str, desired: _Desired, *, recovery: bool = False
    ) -> ApplyResult:
        """Start or share the one worker that owns a target's latest intent."""

        worker = self._workers.get(target)
        if worker is None or worker.done():
            worker = asyncio.create_task(
                self._async_worker(target), name=f"smart_led_manager_command_{target}"
            )
            self._workers[target] = worker
            worker.add_done_callback(
                lambda completed, target=target: self._discard_worker(target, completed)
            )

        try:
            result = await asyncio.shield(worker)
        except asyncio.CancelledError:
            # Reconnection can replace the worker even when the intent stays
            # the same. Only propagate cancellation of the calling task.
            if worker.cancelled() and not asyncio.current_task().cancelling():
                return ApplyResult(target, ApplyStatus.SUPERSEDED)
            raise
        current = self._desired.get(target)
        if current is not desired and not (
            recovery and desired.animated and current and current.animated
        ):
            return ApplyResult(target, ApplyStatus.SUPERSEDED)
        return result

    async def async_cancel(self, target: str) -> None:
        """Cancel pending work and discard retained intent for one target.

        Animation callbacks await workers through ``asyncio.shield`` so that a
        caller cancellation cannot accidentally corrupt shared work. A priority
        decision change is different: the old work is now stale and must be
        cancelled explicitly before the new winner is scheduled.
        """
        self._desired.pop(target, None)
        self._retrying.discard(target)
        self._initial_attempt.discard(target)
        self._held.discard(target)
        self._offline.discard(target)
        self._stalled.discard(target)
        self._confirmations.pop(target, None)
        self._delivery.pop(target, None)
        worker = self._workers.pop(target, None)
        if worker is None:
            return
        worker.cancel()
        await asyncio.gather(worker, return_exceptions=True)

    def invalidate_applied_state(self, target: str) -> None:
        """Force the next desired state to be compared and sent again."""
        self._last_signature.pop(target, None)
        self._force_send.add(target)

    def is_own_context(self, context: Context | None) -> bool:
        """Return whether a state change belongs to a recent controller call."""
        cutoff = monotonic() - max(10.0, self._minimum_interval * 4)
        self._contexts = {
            context_id: timestamp
            for context_id, timestamp in self._contexts.items()
            if timestamp >= cutoff
        }
        if context is None:
            return False
        return context.id in self._contexts or context.parent_id in self._contexts

    async def async_shutdown(self) -> None:
        """Cancel pending rate-limit work and release controller state."""
        self._stopping = True
        tasks = tuple(self._workers.values())
        self._workers.clear()
        self._desired.clear()
        self._retrying.clear()
        self._held.clear()
        self._offline.clear()
        self._stalled.clear()
        self._initial_attempt.clear()
        self._confirmations.clear()
        self._delivery.clear()
        for task in tasks:
            task.cancel()
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)

    async def _async_worker(self, target: str) -> ApplyResult:
        try:
            return await self._async_worker_loop(target)
        finally:
            self._retrying.discard(target)
            self._initial_attempt.discard(target)

    async def _async_worker_loop(self, target: str) -> ApplyResult:
        tracked: _Desired | None = None
        attempts = 0
        while (desired := self._desired.get(target)) is not None:
            if desired is not tracked and not (
                tracked and tracked.animated and desired.animated
            ):
                attempts = 0
            tracked = desired
            recovering = target in self._retrying
            if (
                recovering
                and (expected := self._confirmations.pop(target, None)) is not None
            ):
                matched = await self._async_confirm(target, desired, expected)
                if not self._current(target, desired):
                    continue
                if target in self._offline:
                    return ApplyResult(target, ApplyStatus.OFFLINE)
                if matched is not False:
                    self._delivery[target] = {
                        "state": "matched" if matched else "unconfirmed"
                    }
                    return ApplyResult(target, ApplyStatus.APPLIED)
                if attempts >= self._max_recovery_attempts:
                    return self._exhausted(
                        target, "fresh report differs from the order"
                    )
                await self._async_backoff(target, attempts)
                if not self._current(target, desired):
                    continue
                if target in self._offline:
                    return ApplyResult(target, ApplyStatus.OFFLINE)
                latest = expected.compare(
                    self._hass.states.get(target), deadline=utc_now()
                )
                if latest is not False:
                    self._delivery[target] = {
                        "state": "matched" if latest else "unconfirmed"
                    }
                    return ApplyResult(target, ApplyStatus.APPLIED)
                self.invalidate_applied_state(target)

            if not self._current(target, desired):
                if self._desired.get(target) is not desired:
                    continue
                self._desired.pop(target, None)
                return ApplyResult(target, ApplyStatus.SUPERSEDED)

            initial = target in self._initial_attempt or not recovering
            if not initial and attempts >= self._max_recovery_attempts:
                return self._exhausted(target, "retry budget exhausted")
            try:
                result = await self._async_dispatch(target, desired)
            except (Unauthorized, ServiceValidationError, PermissionError):
                self._stalled.add(target)
                self._delivery[target] = {"state": "blocked"}
                return ApplyResult(target, ApplyStatus.BLOCKED)
            except (HomeAssistantError, TimeoutError) as error:
                self.invalidate_applied_state(target)
                current = self._desired.get(target)
                if not self._current(target, desired) and not (
                    desired.animated
                    and current
                    and current.animated
                    and not current.expired()
                ):
                    continue
                self._held.add(target)
                self._initial_attempt.discard(target)
                attempts += int(not initial)
                detail = f"{type(error).__name__}: {error}"
                if (
                    self._max_recovery_attempts == 0
                    or attempts >= self._max_recovery_attempts
                ):
                    count = attempts or 1
                    label = "attempt" if count == 1 else "attempts"
                    return self._exhausted(
                        target, f"send failed after {count} {label}: {detail}"
                    )
                if not recovering:
                    self._delivery[target] = {
                        "state": "retrying",
                        "attempts": 0,
                        "next_at": (
                            utc_now() + timedelta(seconds=self._retry_base_delay)
                        ).isoformat(),
                    }
                    return ApplyResult(
                        target,
                        ApplyStatus.OFFLINE,
                        f"send failed after 1 attempt: {detail}",
                    )
                await self._async_backoff(target, attempts)
                continue

            current = self._desired.get(target)
            if current is not desired and not (
                result.status is ApplyStatus.APPLIED
                and desired.animated
                and current
                and current.animated
            ):
                continue
            if result.status is not ApplyStatus.APPLIED:
                return result
            self._initial_attempt.discard(target)
            self._held.discard(target)
            attempts += int(not initial)
            if not recovering or not result.verify_pending:
                return result

        return ApplyResult(target, ApplyStatus.SUPERSEDED)

    def _current(self, target: str, desired: _Desired) -> bool:
        return self._desired.get(target) is desired and not desired.expired()

    def _exhausted(self, target: str, detail: str) -> ApplyResult:
        self._stalled.add(target)
        self._delivery[target] = {
            "state": "exhausted",
            "attempts": self._max_recovery_attempts,
        }
        return ApplyResult(target, ApplyStatus.OFFLINE, detail, retry_exhausted=True)

    async def _async_backoff(self, target: str, attempts: int) -> None:
        delay = min(
            self._retry_base_delay * 2 ** max(0, attempts - 1), self._retry_max_delay
        )
        self._delivery[target] = {
            "state": "retrying",
            "attempts": attempts,
            "next_at": (utc_now() + timedelta(seconds=delay)).isoformat(),
        }
        await asyncio.sleep(delay)

    async def _async_dispatch(self, target: str, desired: _Desired) -> ApplyResult:
        elapsed = monotonic() - self._last_sent.get(target, 0.0)
        if (delay := self._minimum_interval - elapsed) > 0:
            await asyncio.sleep(delay)

        async with self._parallel:
            async with self._global_lock:
                remaining = self._global_minimum_interval - (
                    monotonic() - self._last_global_sent
                )
                if remaining > 0:
                    await asyncio.sleep(remaining)
                if not self._current(target, desired):
                    if self._desired.get(target) is desired:
                        self._desired.pop(target, None)
                    return ApplyResult(target, ApplyStatus.SUPERSEDED)
                if is_aggregate_light(self._hass, target) or (
                    self._may_send is not None and not self._may_send(target)
                ):
                    self._desired.pop(target, None)
                    self._delivery[target] = {"state": "blocked"}
                    return ApplyResult(target, ApplyStatus.SUPERSEDED)
                state = self._hass.states.get(target)
                if (
                    target in self._offline
                    or state is None
                    or state.state in {STATE_UNAVAILABLE, STATE_UNKNOWN}
                ):
                    self._delivery[target] = {"state": "unavailable"}
                    if desired.animated:
                        self._held.add(target)
                    return ApplyResult(target, ApplyStatus.OFFLINE)
                if (
                    desired.command.turn_on
                    and state.state == STATE_OFF
                    and not desired.allow_turn_on
                ):
                    self._delivery[target] = {"state": "blocked"}
                    return ApplyResult(target, ApplyStatus.TURN_ON_BLOCKED)
                try:
                    service, data, signature = self._build_service_call(
                        target, state, desired
                    )
                except UnsupportedLightCommandError:
                    self._stalled.add(target)
                    self._delivery[target] = {"state": "blocked"}
                    raise
                if target not in self._force_send:
                    if self._last_signature.get(target) == signature:
                        return ApplyResult(target, ApplyStatus.DEDUPLICATED)
                    issued = self._last_issued_at.get(target)
                    if (
                        issued is None or state.last_reported >= issued
                    ) and _state_matches(state, desired.command):
                        self._last_signature[target] = signature
                        return ApplyResult(target, ApplyStatus.ALREADY_MATCHED)
                context = Context()
                started = utc_now()
                self._last_issued_at[target] = started
                self._last_global_sent = monotonic()
                self._last_sent[target] = self._last_global_sent
                self._contexts[context.id] = self._last_global_sent
                confirmation = self._confirmation(state, desired, started, data)
            # The global reservation spaces dispatches; HA I/O and report waits
            # never own the global rate-limit lock.
            try:
                async with asyncio.timeout(_SERVICE_TIMEOUT):
                    await self._hass.services.async_call(
                        "light", service, data, blocking=True, context=context
                    )
            except asyncio.CancelledError as error:
                # HA may already have handed off this order. Until the next
                # successful send, neither the cache nor a stale report can
                # prove that the new winner is physically applied.
                self.invalidate_applied_state(target)
                if asyncio.current_task().cancelling():
                    _LOGGER.debug(
                        "Cancelled in-flight %s for %s; next winner will reassert",
                        service,
                        target,
                    )
                    raise
                raise HomeAssistantError("Light service cancelled its call") from error

        self._last_signature[target] = signature
        self._force_send.discard(target)
        if self._desired.get(target) is desired and target not in self._offline:
            if confirmation is not None:
                self._confirmations[target] = confirmation
            self._delivery[target] = {"state": "awaiting" if confirmation else "sent"}
        return ApplyResult(
            target, ApplyStatus.APPLIED, verify_pending=confirmation is not None
        )

    def _confirmation(
        self,
        state: State,
        desired: _Desired,
        started: datetime,
        data: dict[str, object],
    ) -> _Confirmation | None:
        if self._confirmation_window is None or desired.animated:
            return None
        transition_end = started + timedelta(
            seconds=float(data.get(ATTR_TRANSITION, 0))
        )
        return _Confirmation(
            max(transition_end, state.last_reported),
            transition_end + timedelta(seconds=self._confirmation_window),
            desired.command.turn_on,
            data,
            ColorMode.RGB in _supported_color_modes(state),
        )

    async def _async_confirm(
        self, target: str, desired: _Desired, expected: _Confirmation
    ) -> bool | None:
        """Wait for changed or unchanged reports, with one deadline and no polling."""
        reports = asyncio.Event()

        @callback
        def wake(_event) -> None:
            reports.set()

        remove_change = async_track_state_change_event(self._hass, target, wake)
        remove_report = async_track_state_report_event(self._hass, target, wake)
        try:
            while self._current(target, desired) and target not in self._offline:
                reports.clear()
                match = expected.compare(self._hass.states.get(target))
                if match is True:
                    return True
                remaining = (expected.deadline - utc_now()).total_seconds()
                if remaining <= 0:
                    return match
                try:
                    async with asyncio.timeout(remaining):
                        await reports.wait()
                except TimeoutError:
                    return expected.compare(self._hass.states.get(target))
            return None
        finally:
            remove_report()
            remove_change()

    def _build_service_call(
        self, target: str, state: State, desired: _Desired
    ) -> tuple[str, dict[str, object], tuple[object, ...]]:
        command = desired.command
        if not command.turn_on:
            data: dict[str, object] = {ATTR_ENTITY_ID: target}
            if _supports(state, LightEntityFeature.TRANSITION) and command.transition:
                data[ATTR_TRANSITION] = command.transition
            return "turn_off", data, (False, data.get(ATTR_TRANSITION))

        data = {ATTR_ENTITY_ID: target}
        if command.color is not None:
            supported_modes = _supported_color_modes(state)
            if not supported_modes.intersection(_COLOR_MODES):
                raise UnsupportedLightCommandError(
                    f"{target} cannot represent an RGB color; modes={sorted(supported_modes)}"
                )
            data[ATTR_RGB_COLOR] = command.color
        if command.brightness is not None:
            data[ATTR_BRIGHTNESS] = command.brightness
        if command.transition is not None and _supports(
            state, LightEntityFeature.TRANSITION
        ):
            data[ATTR_TRANSITION] = command.transition
        if command.effect is not None:
            effects = state.attributes.get(ATTR_EFFECT_LIST, [])
            if (
                not _supports(state, LightEntityFeature.EFFECT)
                or command.effect not in effects
            ):
                raise UnsupportedLightCommandError(
                    f"{target} does not expose native effect {command.effect!r}"
                )
            data[ATTR_EFFECT] = command.effect

        signature = (
            True,
            data.get(ATTR_RGB_COLOR),
            data.get(ATTR_BRIGHTNESS),
            data.get(ATTR_TRANSITION),
            data.get(ATTR_EFFECT),
        )
        return "turn_on", data, signature

    def _discard_worker(
        self, target: str, completed: asyncio.Task[ApplyResult]
    ) -> None:
        if self._workers.get(target) is completed:
            self._workers.pop(target, None)
        if not completed.cancelled() and (error := completed.exception()) is not None:
            _LOGGER.debug("Light command for %s failed: %s", target, error)


def _supported_color_modes(state: State) -> set[str | ColorMode]:
    modes = state.attributes.get(ATTR_SUPPORTED_COLOR_MODES, [])
    if not isinstance(modes, (list, set, tuple)):
        return set()
    return set(modes)


def _supports(state: State, feature: LightEntityFeature) -> bool:
    features = int(state.attributes.get(ATTR_SUPPORTED_FEATURES, 0))
    return bool(features & feature)


def _state_matches(state: State, command: LightCommand) -> bool:
    """Compare stable attributes and avoid needless traffic."""
    if not command.turn_on:
        return state.state == STATE_OFF
    if state.state != STATE_ON:
        return False
    attributes: Mapping[str, object] = state.attributes
    if (
        command.brightness is not None
        and attributes.get(ATTR_BRIGHTNESS) != command.brightness
    ):
        return False
    if command.effect is not None and attributes.get(ATTR_EFFECT) != command.effect:
        return False
    if command.color is not None:
        actual = attributes.get(ATTR_RGB_COLOR)
        if not isinstance(actual, (list, tuple)) or len(actual) != 3:
            return False
        if any(
            abs(int(actual[index]) - command.color[index]) > 2 for index in range(3)
        ):
            return False
    return True
