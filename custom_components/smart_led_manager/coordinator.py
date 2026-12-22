"""Home Assistant orchestration for Smart LED Manager."""

from __future__ import annotations

import asyncio
import logging
from collections import deque
from collections.abc import Callable
from dataclasses import replace
from datetime import timedelta
from typing import Any
from uuid import uuid4

from homeassistant.components.light import ATTR_BRIGHTNESS, ATTR_RGB_COLOR
from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.const import (
    STATE_OFF,
    STATE_UNAVAILABLE,
    STATE_UNKNOWN,
)
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_track_state_change_event

from .const import (
    CONF_LIGHTS,
    CONF_MANUAL_POLICY,
    CONF_MIN_COMMAND_INTERVAL,
    CONF_MODES,
    CONF_RELEASE_DETECTED_MANUAL_ON_MODE,
    CONF_RULES,
    CONF_TIE_BREAKER,
    CONF_ZONES,
    DEFAULT_MANUAL_POLICY,
    DEFAULT_MIN_COMMAND_INTERVAL,
    DEFAULT_RELEASE_DETECTED_MANUAL_ON_MODE,
    DEFAULT_TIE_BREAKER,
    DOMAIN,
    EVENT_MODE_CHANGED,
    EVENT_REQUEST_CHANGED,
    MAX_ACTIVITY_ITEMS,
    MODULE_MANUAL,
    MODULE_NOTIFICATION,
    RULE_TYPE_EVENT,
    RULE_TYPE_NOTICE,
    VERSION,
)
from .controllers.base import ApplyStatus, UnsupportedLightCommandError
from .controllers.rgb import RGBLightController
from .core.engine import PriorityEngine
from .core.priority import choose_winner
from .core.scheduler import AnimationScheduler, DeadlineScheduler
from .core.targets import TargetResolver
from .core.temporal import ResumePolicy
from .handoff import ConfigurationReload, TransientRun
from .models import (
    AnimationKind,
    AnimationSpec,
    DecisionChange,
    LightCommand,
    Request,
    TemporaryPolicy,
    TieBreaker,
    utc_now,
)
from .modules.configuration import options_revision, read_recovery
from .modules.modes import ModeManager, ModeValidationError
from .modules.rule_schema import RuleValidationError, normalize_rule, resume_policy
from .modules.rules import RuleManager
from .modules.targeting import (
    AdvancedTargetError,
    AdvancedTargetResolver,
    is_aggregate_light,
)
from .storage import SmartLEDStorage, StorageWriteError

_LOGGER = logging.getLogger(__name__)

_NOTICE_REQUEST_PREFIX = "smart_led_manager:notice:"

CoordinatorListener = Callable[[], None]


class ManualReleaseError(HomeAssistantError):
    """The requested manual release is no longer applicable."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


def _manual_ids(target: str) -> frozenset[str]:
    return frozenset({f"manual:{target}", f"manual:detected:{target}"})


class SmartLEDCoordinator:
    """Own the engine, physical controller, subscriptions, and persistence."""

    _resync_on_available = True
    _verification_enabled = False
    _watch_temporal = False
    _deferred_changes: dict[str, DecisionChange] | None = None

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.hass = hass
        self.entry = entry
        options = dict(entry.options)
        self.options_revision = options_revision(options)
        recovery = read_recovery(options)
        lights = options.get(CONF_LIGHTS, entry.data.get(CONF_LIGHTS, []))
        self.targets = TargetResolver(lights)
        self.engine = PriorityEngine(
            tie_breaker=TieBreaker(options.get(CONF_TIE_BREAKER, DEFAULT_TIE_BREAKER))
        )
        self.controller = RGBLightController(
            hass,
            may_send=self._is_current_target,
            minimum_interval=float(
                options.get(CONF_MIN_COMMAND_INTERVAL, DEFAULT_MIN_COMMAND_INTERVAL)
            ),
            max_recovery_attempts=recovery["attempts"],
            retry_base_delay=recovery["initial"],
            retry_max_delay=recovery["max"],
            confirmation_window=recovery["settle"] if recovery["verify"] else None,
        )
        self.animations = AnimationScheduler()
        self.expiry = DeadlineScheduler()
        self.storage = SmartLEDStorage(hass, entry.entry_id)
        catalog_error: str | None = None
        self.catalog_valid = True
        try:
            self.modes = ModeManager(
                self.engine,
                list(options.get(CONF_ZONES, [])),
                list(options.get(CONF_MODES, [])),
                self.targets.authorized,
            )
        except ModeValidationError as err:
            self.catalog_valid = False
            catalog_error = f"Invalid mode catalog ignored: {err.key}"
            _LOGGER.error("%s", catalog_error)
            self.modes = ModeManager(self.engine, [], [], self.targets.authorized)
        rules = list(options.get(CONF_RULES, []))
        zones = list(options.get(CONF_ZONES, []))
        self._notices = {
            rule["id"]: rule
            for rule in rules
            if rule.get("type") == RULE_TYPE_NOTICE and isinstance(rule.get("id"), str)
        }
        self._events = {
            rule["id"]: rule
            for rule in rules
            if rule.get("type") == RULE_TYPE_EVENT and isinstance(rule.get("id"), str)
        }
        self._notice_targets = AdvancedTargetResolver(
            hass, self.targets.authorized, zones, audit=False
        )
        self.rules = RuleManager(
            hass,
            rules,
            self.targets.authorized,
            self.async_submit,
            self.async_cancel,
            zones=zones,
            submit_timed=self._async_submit_timed,
            reconcile_timed=self._async_reconcile_timed_targets,
        )
        self.manual_policy = str(options.get(CONF_MANUAL_POLICY, DEFAULT_MANUAL_POLICY))
        self.release_detected_manual_on_mode = (
            options.get(
                CONF_RELEASE_DETECTED_MANUAL_ON_MODE,
                DEFAULT_RELEASE_DETECTED_MANUAL_ON_MODE,
            )
            is True
        )
        self.history: deque[dict[str, Any]] = deque(maxlen=MAX_ACTIVITY_ITEMS)
        self.last_error: str | None = catalog_error
        self._diagnostic_issue = {"kind": "invalid_catalog"} if catalog_error else None
        self.status = "idle"
        self.request_count = 0
        self._winners: dict[str, str] = {}
        self._listeners: set[CoordinatorListener] = set()
        self._unsub_lights: Callable[[], None] | None = None
        self._manual_activated: dict[str, Any] = {}
        self._manual_tasks: set[asyncio.Task[None]] = set()
        self._manual_mode_epochs: dict[str, int] = {}
        self._manual_runtime = uuid4().hex
        self._manual_revisions: dict[str, str] = {}
        self._manual_release_pending: set[str] = set()
        self._persisted_request_ids: set[str] = set()
        self._persistence_pending = False
        self._unrestored_mode_requests: list[dict[str, Any]] = []
        self._recovery_tasks: dict[str, asyncio.Task[None]] = {}
        self._availability_tasks: dict[str, asyncio.Task[None]] = {}
        self._availability_pending: set[str] = set()
        self._failed_send_recovery_delay = recovery["initial"]
        self._resync_on_available = recovery["resync"]
        self._verification_enabled = recovery["verify"]
        self._mutation_lock = asyncio.Lock()
        self._started = False

    async def async_initialize(self, *, defer_dispatch: bool = False) -> None:
        """Restore durable intent and start event-driven processing."""
        self._deferred_changes = {} if defer_dispatch else None
        stored = await self.storage.async_load()
        changes: tuple[DecisionChange, ...] = ()
        storage_changed = False
        if stored:
            authorized: list[Request] = []
            rejected = 0
            for item in stored:
                try:
                    request = Request.from_dict(item)
                    self.targets.resolve(request.targets)
                except (TypeError, ValueError, OverflowError) as err:
                    rejected += 1
                    if item.get(
                        "module"
                    ) == "mode" or ModeManager.is_internal_request_id(
                        str(item.get("request_id", ""))
                    ):
                        storage_changed = True
                    _LOGGER.warning(
                        "Ignoring unauthorized or invalid stored request %s: %s",
                        item.get("request_id", "<unknown>"),
                        err,
                    )
                    continue
                if not request.persistent or request.request_id.startswith(
                    _NOTICE_REQUEST_PREFIX
                ):
                    storage_changed = True
                    continue
                if not self.catalog_valid and ModeManager.is_internal_request(request):
                    # A rejected catalog is not evidence that its modes were
                    # deleted. Keep their selections dormant for catalog repair.
                    self._unrestored_mode_requests.append(item)
                    continue
                authorized.append(request)
            if rejected:
                self._set_issue(
                    "invalid_storage",
                    f"Ignored {rejected} invalid or unauthorized stored request(s)",
                )
            try:
                reconciled, modes_changed = self.modes.reconcile_requests(authorized)
                storage_changed = storage_changed or modes_changed
                changes = await self.engine.async_restore(
                    request.to_dict() for request in reconciled
                )
            except (TypeError, ValueError):
                storage_changed = True
                self._set_issue(
                    "invalid_storage", "Stored requests were invalid and were ignored"
                )
                _LOGGER.exception("Unable to restore Smart LED Manager requests")
        self._persisted_request_ids = {
            str(item["request_id"])
            for item in await self.engine.async_serialize(persistent_only=True)
        }
        if storage_changed:
            await self._async_save()

        self._unsub_lights = async_track_state_change_event(
            self.hass,
            sorted(self.targets.authorized),
            self._async_light_state_changed,
        )
        self._started = True
        await self._async_apply_changes(changes)
        await self.rules.async_setup()
        await self._async_refresh_metadata()
        await self._async_schedule_expiry()
        self._notify_listeners()

    async def async_submit(self, request: Request) -> None:
        """Authorize, submit, apply, persist, and reschedule a request."""
        if ModeManager.is_internal_request(request):
            raise ModeValidationError("managed_mode_request")
        if request.request_id.startswith(_NOTICE_REQUEST_PREFIX):
            raise ModeValidationError("managed_notice_request")
        resolved = self.targets.resolve(request.targets)
        if resolved != request.targets:
            request = replace(request, targets=resolved)
        async with self._mutation_lock:
            await self._async_submit_locked(request)

    async def _async_submit_timed(self, request: Request, policy: ResumePolicy) -> None:
        async with self._mutation_lock:
            if self._started:
                self.targets.resolve(request.targets)
                await self._async_submit_locked(request, policy=policy)

    async def _async_reconcile_timed_targets(
        self, request_id: str, targets: frozenset[str]
    ) -> None:
        async with self._mutation_lock:
            if not self._started or not self.engine.manages_timing(request_id):
                return
            for target in targets:
                await self.engine.async_set_available(
                    target, self._is_available(target)
                )
            changes = await self.engine.async_reconcile_timed_targets(
                request_id, self.targets.resolve(targets) if targets else targets
            )
            await self._async_apply_changes(changes)
            await self._async_after_mutation(save=False)

    def _is_available(self, target: str) -> bool:
        state = self.hass.states.get(target)
        return state is not None and state.state not in {
            STATE_UNAVAILABLE,
            STATE_UNKNOWN,
        }

    async def _async_submit_locked(
        self, request: Request, *, policy: ResumePolicy | None = None
    ) -> None:
        save = request.persistent or request.request_id in self._persisted_request_ids
        if policy is None:
            changes = await self.engine.async_submit(request)
        else:
            self._watch_temporal = True
            for target in request.targets:
                await self.engine.async_set_available(
                    target, self._is_available(target)
                )
            changes = await self.engine.async_submit(request, resume=policy)
        if len(request.targets) == 1:
            target = next(iter(request.targets))
            if request.request_id in _manual_ids(target):
                self._manual_revisions[target] = uuid4().hex
        await self._async_apply_changes(changes)
        await self._async_after_mutation(save=save)

    def notice_choices(self) -> list[dict[str, str]]:
        """Expose enabled saved notices by display name and stable identifier."""
        choices = [
            {"value": notice_id, "label": str(rule.get("name") or notice_id)}
            for notice_id, rule in self._notices.items()
            if rule.get("enabled", True) is not False
        ]
        return sorted(
            choices, key=lambda choice: (choice["label"].casefold(), choice["value"])
        )

    async def async_run_notice(self, notice_id: str) -> dict[str, Any]:
        """Renew one transient engine request from the current saved definition."""
        async with self._mutation_lock:
            if (
                not self._started
                or options_revision(self.entry.options) != self.options_revision
            ):
                raise ModeValidationError("notice_entry_not_ready")
            if (definition := self._notices.get(notice_id)) is None:
                raise ModeValidationError("notice_not_found")
            if definition.get("enabled", True) is False:
                raise ModeValidationError("notice_disabled")
            try:
                notice = normalize_rule(definition)
                policy = resume_policy(notice)
                targets = self._notice_targets.resolve_rule(notice).targets
            except (RuleValidationError, AdvancedTargetError) as err:
                raise ModeValidationError("notice_invalid") from err
            now = utc_now()
            request = Request(
                request_id=_NOTICE_REQUEST_PREFIX + notice_id,
                source="action:run_notice",
                name=notice["name"],
                module=MODULE_NOTIFICATION,
                targets=targets,
                priority=notice["priority"],
                command=LightCommand(
                    color=tuple(notice["rgb_color"]),
                    brightness=notice["brightness"],
                    transition=notice["transition"],
                    animation=AnimationSpec(
                        kind=AnimationKind.NONE
                        if notice["animation"] == "fixed"
                        else AnimationKind(notice["animation"]),
                        interval=notice["period"],
                    ),
                ),
                activated_at=now,
                updated_at=now,
                expires_at=now + timedelta(seconds=notice["duration"]),
                metadata={"notice_id": notice_id},
            )
            await self._async_submit_locked(request, policy=policy)
            return {"request_id": request.request_id, "targets": sorted(targets)}

    async def async_deactivate(self, request_id: str) -> None:
        """Deactivate a request without deleting its record."""
        if ModeManager.is_internal_request_id(request_id):
            raise ModeValidationError("managed_mode_request")
        async with self._mutation_lock:
            save = request_id in self._persisted_request_ids
            changes = await self.engine.async_deactivate(request_id)
            self._forget_manual_activation(request_id)
            await self._async_apply_changes(changes)
            await self._async_after_mutation(save=save)

    async def async_cancel(self, request_id: str) -> None:
        """Delete a request and expose the next valid winner."""
        if ModeManager.is_internal_request_id(request_id):
            raise ModeValidationError("managed_mode_request")
        async with self._mutation_lock:
            save = request_id in self._persisted_request_ids
            for request in await self.engine.async_requests():
                if request.request_id == request_id and self._transient_definition(
                    request
                ):
                    self._record_temporal_end(request, request.targets, "cancelled")
                    break
            changes = await self.engine.async_cancel(request_id)
            self._forget_manual_activation(request_id)
            await self._async_apply_changes(changes)
            await self._async_after_mutation(save=save)

    async def async_activate_mode(self, mode_id: str) -> None:
        """Select one configured mode through the protected mode manager."""
        mode = self.modes.mode(mode_id)
        await self.async_set_zone_mode(mode.zone_id, mode_id)

    async def async_deactivate_mode(self, mode_id: str) -> None:
        """Clear one configured mode if it is currently selected."""
        async with self._mutation_lock:
            if not self._started:
                raise ModeValidationError("mode_entry_not_ready")
            mutation = await self.modes.async_deactivate(mode_id)
            if not mutation.changed:
                if self._persistence_pending:
                    await self._async_after_mutation(save=True)
                return
            await self._async_apply_changes(mutation.changes)
            await self._async_after_mutation(save=True)
            self.hass.bus.async_fire(EVENT_MODE_CHANGED, {})

    async def async_set_zone_mode(self, zone_id: str, mode_id: str | None) -> None:
        """Atomically replace a zone's selected mode, or select no mode."""
        async with self._mutation_lock:
            if not self._started:
                raise ModeValidationError("mode_entry_not_ready")
            retired: dict[str, str] = {}
            if (
                mode_id is not None
                and self.manual_policy == "respect"
                and self.release_detected_manual_on_mode
            ):
                mode = self.modes.mode(mode_id)
                if mode.zone_id != zone_id:
                    raise ModeValidationError("mode_not_in_zone")
                targets = self.targets.resolve(mode.targets)
                retired = {
                    target: request.request_id
                    for request in await self.engine.async_requests()
                    for target in request.targets.intersection(targets)
                    if request.request_id == f"manual:detected:{target}"
                    and request.targets == {target}
                    and request.module == MODULE_MANUAL
                    and request.source == "physical_state_change"
                }
                # A state event already queued before this activation must not
                # recreate an earlier manual intent after the mutation lock opens.
                for target in targets:
                    self._manual_mode_epochs[target] = (
                        self._manual_mode_epochs.get(target, 0) + 1
                    )
            mutation = await self.modes.async_set_zone_mode(
                zone_id, mode_id, retire_request_ids=frozenset(retired.values())
            )
            if not mutation.changed:
                if self._persistence_pending:
                    await self._async_after_mutation(
                        save=True, confirm=bool(self._manual_release_pending)
                    )
                return
            if retired:
                for target in retired:
                    self._manual_activated.pop(target, None)
                    self._manual_revisions[target] = uuid4().hex
                self._manual_release_pending.update(retired)
                self._persistence_pending = True
            if retired:
                try:
                    await self._async_apply_changes(mutation.changes)
                finally:
                    await self._async_after_mutation(save=True, confirm=True)
            else:
                await self._async_apply_changes(mutation.changes)
                await self._async_after_mutation(save=True)
            self.hass.bus.async_fire(EVENT_MODE_CHANGED, {})

    async def async_clear_notifications(
        self, targets: frozenset[str] | None = None
    ) -> None:
        """Cancel notification requests, optionally intersecting targets."""
        async with self._mutation_lock:
            persistent_ids = self._persisted_request_ids.copy()
            save = False

            def _matches(request: Request) -> bool:
                nonlocal save
                matched = request.module == "notification" and (
                    targets is None or bool(request.targets.intersection(targets))
                )
                if matched and request.request_id in persistent_ids:
                    save = True
                if matched and self._transient_definition(request):
                    self._record_temporal_end(request, request.targets, "cancelled")
                return matched

            changes = await self.engine.async_cancel_matching(_matches)
            await self._async_apply_changes(changes)
            await self._async_after_mutation(save=save)

    async def async_set_manual_override(
        self,
        targets: frozenset[str],
        *,
        enabled: bool,
        command: LightCommand | None = None,
        priority: int = 60,
    ) -> None:
        """Create or remove stable manual requests for selected targets."""
        targets = self.targets.resolve(targets)
        for target in sorted(targets):
            request_id = f"manual:{target}"
            if not enabled:
                await self.async_release_manual(target)
                continue
            state = self.hass.states.get(target)
            effective = command or _command_from_state(state)
            now = utc_now()
            await self.async_submit(
                Request(
                    request_id=request_id,
                    source="manual_action",
                    name=f"Manual override {target}",
                    module=MODULE_MANUAL,
                    targets=frozenset({target}),
                    priority=priority,
                    command=effective,
                    activated_at=now,
                    updated_at=now,
                    persistent=True,
                )
            )

    def _manual_revision(self, target: str) -> str:
        return self._manual_revisions.get(target, f"{self._manual_runtime}:{target}")

    @property
    def persistence_pending(self) -> bool:
        """Whether Store still needs to confirm a runtime change."""
        return self._persistence_pending

    async def async_release_manual(
        self,
        target: str,
        *,
        expected_revision: str | None = None,
        repair_only: bool = False,
    ) -> dict[str, Any]:
        """Retire a light's two manual requests and confirm any required write."""
        async with self._mutation_lock:
            if (
                not self._started
                or self.hass.is_stopping
                or self.entry.state is not ConfigEntryState.LOADED
                or self.hass.config_entries.async_get_entry(self.entry.entry_id)
                is not self.entry
                or getattr(self.entry, "runtime_data", None) is not self
                or self.hass.data[DOMAIN]["entries"].get(self.entry.entry_id) is not self
            ):
                raise ManualReleaseError(
                    "entry_not_loaded", "Smart LED Manager config entry is not loaded"
                )
            if options_revision(self.entry.options) != self.options_revision:
                raise ManualReleaseError(
                    "conflict", "The lighting configuration changed"
                )
            if target not in self.targets.authorized or (
                expected_revision is not None and is_aggregate_light(self.hass, target)
            ):
                raise ManualReleaseError(
                    "invalid_manual_target", "This light is not available for release"
                )
            revision = self._manual_revision(target)
            if expected_revision is not None and revision != expected_revision:
                raise ManualReleaseError(
                    "manual_changed", "The manual control changed; refresh diagnostics"
                )

            ids = _manual_ids(target)
            pending = self._persistence_pending and (
                target in self._manual_release_pending
                or not ids.isdisjoint(self._persisted_request_ids)
            )
            removed: list[str] = []
            save = pending

            def matches(request: Request) -> bool:
                nonlocal save
                if request.request_id not in ids or request.targets != {target}:
                    return False
                removed.append(request.request_id)
                save |= (
                    request.persistent
                    or request.request_id in self._persisted_request_ids
                )
                return True

            changes = () if repair_only else await self.engine.async_cancel_matching(matches)
            if removed:
                self._manual_activated.pop(target, None)
            if not removed and not save:
                return {
                    "status": "no_change",
                    "entity_id": target,
                    "manual_revision": revision,
                    "removed": [],
                    "persistence": "not_required",
                }
            if save:
                self._manual_release_pending.add(target)
                self._persistence_pending = True
            try:
                await self._async_apply_changes(changes)
            finally:
                await self._async_after_mutation(save=save, confirm=save)
            return {
                "status": "confirmed",
                "entity_id": target,
                "manual_revision": revision,
                "removed": sorted(removed),
                "persistence": "confirmed" if save else "not_required",
            }

    @callback
    def async_add_listener(self, listener: CoordinatorListener) -> Callable[[], None]:
        """Register an entity/runtime listener."""
        self._listeners.add(listener)

        @callback
        def _remove() -> None:
            self._listeners.discard(listener)

        return _remove

    async def async_diagnostics(self) -> dict[str, Any]:
        """Read a coherent snapshot of decisions, budgets and delivery."""
        async with self._mutation_lock:
            return await self._async_diagnostics_locked()

    async def _async_diagnostics_locked(self) -> dict[str, Any]:
        """Return bounded, non-secret runtime diagnostics."""
        requests = await self.engine.async_requests()
        now = utc_now()
        active = [request for request in requests if request.is_valid(now)]
        targets = sorted(self.targets.authorized)
        policy = self.engine.tie_breaker
        winners = {
            target: winner.request_id
            for target in targets
            if (winner := choose_winner(active, target, policy, now=now)) is not None
        }
        timing = await self.engine.async_timing_snapshot()
        if timing:
            winners = {
                target: winner.request_id
                for target in targets
                if (winner := await self.engine.async_winner(target, now=now))
                is not None
            }
        decisions = {}
        temporary = []
        manual_targets = set()
        for request in active:
            eligible = self.targets.authorized.intersection(request.targets)
            clock = timing.get(request.request_id)
            if clock:
                eligible = eligible.intersection(
                    target for target, remaining in clock[1].items() if remaining > 0
                )
            winning = {
                target
                for target in eligible
                if winners.get(target) == request.request_id
            }
            decisions[request.request_id] = {
                "winning_targets": sorted(winning),
                "masked_targets": sorted(eligible.difference(winning)),
            }
            if len(request.targets) == 1:
                target = next(iter(request.targets))
                if request.request_id in _manual_ids(target):
                    manual_targets.add(target)
            if self._transient_definition(request):
                temporary.extend(
                    self._temporal_diagnostics(request, clock, winning, now)
                )
        return {
            "version": VERSION,
            "captured_at": now.isoformat(),
            "status": self.status,
            "managed_targets": targets,
            "tie_breaker": policy.value,
            "minimum_command_interval": self.controller.minimum_interval,
            "manual_policy": self.manual_policy,
            CONF_RELEASE_DETECTED_MANUAL_ON_MODE: self.release_detected_manual_on_mode,
            "request_count": len(requests),
            "requests": [request.to_dict() for request in requests],
            "request_decisions": decisions,
            "mode_catalog": self.modes.snapshot(winners),
            "winners": winners,
            "temporary": temporary,
            "animation_targets": sorted(self.animations.active_targets),
            "pending_controller_targets": sorted(self.controller.pending_targets),
            "retained_controller_targets": sorted(self.controller.retained_targets),
            "manual_release": {
                target: {
                    "revision": self._manual_revision(target),
                    "persistence_pending": target in self._manual_release_pending,
                    "applicable": self._started
                    and getattr(self.entry, "state", None) is ConfigEntryState.LOADED
                    and target in manual_targets
                    and not is_aggregate_light(self.hass, target),
                }
                for target in targets
            },
            "persistence_pending": self._persistence_pending,
            "recovery_targets": sorted(
                target
                for target, task in self._recovery_tasks.items()
                if not task.done()
            ),
            "delivery": {
                target: report
                for target, report in self.controller.delivery_diagnostics().items()
                if target in self.targets.authorized
            },
            "unavailable_managed_targets": [
                target
                for target in targets
                if (state := self.hass.states.get(target)) is None
                or state.state in {STATE_UNKNOWN, STATE_UNAVAILABLE}
            ],
            "last_error": self._diagnostic_issue if self.last_error else None,
            "history": list(self.history),
        }

    def _temporal_diagnostics(
        self, request, clock, winning, now
    ) -> list[dict[str, Any]]:
        delay = max(0, (request.expires_at - now).total_seconds())
        if clock:
            policy, balances, finished = clock
            affected = (balances.keys() | finished) & self.targets.authorized
        else:
            policy, balances = None, {}
            affected = request.targets & self.targets.authorized
        rows = []
        for target in sorted(affected):
            remaining = balances.get(target, 0) if clock else delay
            state = "active" if target in winning else "paused" if policy else "masked"
            if not self._is_available(target):
                state = "unavailable"
            if remaining <= 0:
                state = "finished"
            rows.append(
                {
                    "request_id": request.request_id,
                    "target": target,
                    "state": state,
                    "remaining": round(remaining, 3),
                    "deadline": request.expires_at.isoformat(),
                }
            )
        return rows

    def _record_temporal_end(self, request: Request, targets, reason: str) -> None:
        now = utc_now().isoformat()
        for target in sorted(self.targets.authorized.intersection(targets)):
            self.history.append(
                {
                    "timestamp": now,
                    "target": target,
                    "temporal_state": reason,
                    "request_id": request.request_id,
                    "name": request.name,
                }
            )

    def mode_snapshot(self) -> dict[str, Any]:
        """Read the selected modes and their effective targets."""
        return self.modes.snapshot(self._winners)

    async def async_shutdown(
        self, reload: ConfigurationReload | None = None, *, save: bool = True
    ) -> None:
        """Release every listener and task without blind physical restoration."""
        self._started = False
        if self._unsub_lights is not None:
            self._unsub_lights()
            self._unsub_lights = None
        # A mutation may be waiting for a shielded light call. Stop transport
        # before acquiring the mutation lock so that call can release it.
        await self.controller.async_shutdown()
        await self.expiry.async_shutdown()
        await self.rules.async_shutdown()
        if self._manual_tasks:
            # Do not cancel a Store write that may already be in its executor.
            # Waiting detections will observe the stopped state under the lock.
            await asyncio.gather(*self._manual_tasks, return_exceptions=True)
        availability_tasks = tuple(getattr(self, "_availability_tasks", {}).values())
        for task in availability_tasks:
            task.cancel()
        if availability_tasks:
            await asyncio.gather(*availability_tasks, return_exceptions=True)
        async with self._mutation_lock:
            await self._async_cancel_recoveries()
            await self.animations.async_shutdown()
            if reload is not None and reload.active:
                # An intermediate setup may be superseded before it consumes
                # the snapshot. Only live requests can supersede one of its IDs.
                live_ids = {item.request_id for item in await self.engine.async_requests()}
                reload.snapshot = (
                    *(item for item in reload.snapshot if item.request.request_id not in live_ids),
                    *await self._async_snapshot_transient_runs(),
                )
            if save and not self._persistence_pending:
                try:
                    await self._async_save()
                except StorageWriteError:
                    _LOGGER.error(
                        "Could not confirm the final Smart LED Manager Store write"
                    )
        self.status = "stopped"
        self._notify_listeners()

    def _transient_definition(self, request: Request) -> dict[str, Any] | None:
        if request.persistent or request.expires_at is None:
            return None
        if request.request_id.startswith(_NOTICE_REQUEST_PREFIX):
            return self._notices.get(
                request.request_id.removeprefix(_NOTICE_REQUEST_PREFIX)
            )
        if request.request_id.startswith("rule:") and request.source.startswith(
            "event:"
        ):
            return self._events.get(request.request_id.removeprefix("rule:"))
        return None

    @staticmethod
    def _is_ad_hoc_notice(request: Request) -> bool:
        return (
            request.source == "action:notify"
            and request.module == MODULE_NOTIFICATION
            and not request.persistent
            and request.expires_at is not None
            and request.temporary_policy is TemporaryPolicy.REAL_TIME
        )

    async def _async_snapshot_transient_runs(self) -> tuple[TransientRun, ...]:
        timing = await self.engine.async_timing_snapshot()
        result = []
        for request in await self.engine.async_requests():
            definition = self._transient_definition(request)
            if (definition or self._is_ad_hoc_notice(request)) and request.is_valid(utc_now()):
                result.append(
                    TransientRun(request, definition, timing.get(request.request_id))
                )
        return tuple(result)

    async def async_finish_configuration_reload(
        self, reload: ConfigurationReload
    ) -> bool:
        """Validate and apply the final winners after platforms have loaded."""
        async with self._mutation_lock:
            if self.options_revision != options_revision(self.entry.options):
                return False
            # Bind to the actual configuration being applied, including options
            # accepted during setup before a coordinator consumed the snapshot.
            reload.revision = self.options_revision
            for item in reload.take(self.entry.entry_id, self.options_revision):
                try:
                    await self._async_restore_transient_run(item)
                except (RuleValidationError, AdvancedTargetError, ValueError):
                    _LOGGER.warning(
                        "Discarding incompatible temporary execution during reload"
                    )
            await self._async_apply_changes(await self.engine.async_expire())
            deferred, self._deferred_changes = self._deferred_changes, None
            if deferred:
                await self._async_apply_changes(tuple(deferred.values()))
            await self._async_after_mutation(save=False)
            return True

    async def _async_restore_transient_run(self, item: TransientRun) -> None:
        request = item.request
        if not request.is_valid(utc_now()):
            return
        new = None
        if item.definition is None:
            if not self._is_ad_hoc_notice(request) or item.timing is not None:
                return
            eligible = self.targets.authorized
        else:
            current = self._transient_definition(request)
            if not current or current.get("enabled", True) is False:
                return
            old = normalize_rule(item.definition)
            new = normalize_rule(current)
            selection = {"targets", "target_selection", "name"}
            if {key: value for key, value in old.items() if key not in selection} != {
                key: value for key, value in new.items() if key not in selection
            }:
                return
            eligible = self._notice_targets.resolve_rule(new).targets
        targets = frozenset(
            target for target in request.targets & eligible
            if self.controller.can_project_command(target, request.command)
        )
        if not targets or any(
            active.request_id == request.request_id
            for active in await self.engine.async_requests()
        ):
            return
        restored = replace(request, targets=targets, name=new["name"] if new else request.name)
        if item.timing is not None:
            self._watch_temporal = True
            for target in targets:
                await self.engine.async_set_available(
                    target, self._is_available(target)
                )
        changes = await self.engine.async_restore_run(restored, item.timing)
        if new is not None and new["type"] == RULE_TYPE_EVENT:
            self.rules.remember_event(new["id"], restored)
        await self._async_apply_changes(changes)

    async def async_remove_storage(self) -> None:
        """Delete retained data when Home Assistant removes the entry."""
        await self.storage.async_remove()

    async def _async_after_mutation(self, *, save: bool, confirm: bool = False) -> None:
        await self._async_refresh_metadata()
        try:
            if save:
                if confirm:
                    await self._async_save(require_confirmation=True)
                else:
                    await self._async_save()
        finally:
            await self._async_schedule_expiry()
            self._notify_listeners()

    async def _async_refresh_metadata(self) -> None:
        requests = await self.engine.async_requests()
        self.request_count = len(requests)
        self.status = "active" if self._winners else "idle"

    async def _async_save(self, *, require_confirmation: bool = False) -> None:
        serialized = await self.engine.async_serialize(persistent_only=True)
        try:
            if require_confirmation and self.hass.is_stopping:
                raise StorageWriteError()
            await self.storage.async_save(
                [*serialized, *self._unrestored_mode_requests]
            )
            if require_confirmation and self.hass.is_stopping:
                raise StorageWriteError()
        except StorageWriteError as err:
            self._persistence_pending = True
            self._set_issue("storage_write_failed", str(err))
            self.status = "error"
            raise
        self._persistence_pending = False
        self._manual_release_pending.clear()
        if self._diagnostic_issue == {"kind": "storage_write_failed"}:
            self._diagnostic_issue = None
            self.last_error = None
        self._persisted_request_ids = {str(item["request_id"]) for item in serialized}

    async def _async_schedule_expiry(self) -> None:
        deadline = await self.engine.async_next_expiry()
        if self._started:
            self.expiry.schedule(deadline, self._async_expire)

    async def _async_expire(self) -> None:
        async with self._mutation_lock:
            changes = await self._async_expire_runs()
            requests = await self.engine.async_requests()
            request_ids = {request.request_id for request in requests}
            for target in tuple(self._manual_activated):
                if f"manual:detected:{target}" not in request_ids:
                    self._manual_activated.pop(target, None)
            persistent_ids = {
                request.request_id
                for request in requests
                if request.persistent and request.active
            }
            await self._async_apply_changes(changes)
            await self._async_after_mutation(
                save=persistent_ids != self._persisted_request_ids
            )

    async def _async_expire_runs(self) -> tuple[DecisionChange, ...]:
        now = utc_now()
        timing = await self.engine.async_timing_snapshot()
        for request in await self.engine.async_requests():
            if not self._transient_definition(request):
                continue
            clock = timing.get(request.request_id)
            if request.expires_at is not None and request.expires_at <= now:
                self._record_temporal_end(
                    request, clock[1] if clock else request.targets, "expired"
                )
            elif clock:
                self._record_temporal_end(
                    request,
                    (target for target, left in clock[1].items() if left <= 0),
                    "finished",
                )
        return await self.engine.async_expire()

    async def _async_apply_changes(self, changes: tuple[DecisionChange, ...]) -> None:
        if not changes:
            return
        if self._deferred_changes is not None:
            self._deferred_changes.update((change.target, change) for change in changes)
            return
        await asyncio.gather(*(self._async_apply_change(change) for change in changes))

    async def _async_apply_change(self, change: DecisionChange) -> None:
        await self._async_cancel_recovery(change.target)
        await self.animations.async_cancel(change.target)
        await self.controller.async_cancel(change.target)
        current = change.current
        if current is None:
            self._winners.pop(change.target, None)
            status = "released"
        else:
            self._winners[change.target] = current.request_id

            async def _apply_frame(command: LightCommand) -> None:
                try:
                    timing = {}
                    if (
                        current.temporary_policy is TemporaryPolicy.RESUME
                        and self.engine.manages_timing(current.request_id)
                    ):
                        timing["current_deadline"] = (
                            lambda: self.engine.delivery_deadline(
                                current, change.target
                            )
                        )
                    result = await self.controller.async_apply(
                        change.target,
                        command,
                        allow_turn_on=current.allow_turn_on,
                        expires_at=current.expires_at,
                        **timing,
                        **(
                            {"animated": True}
                            if current.command.animation.kind is not AnimationKind.NONE
                            else {}
                        ),
                    )
                except (HomeAssistantError, TimeoutError) as err:
                    self.controller.invalidate_applied_state(change.target)
                    self._set_issue(
                        "send_failed",
                        f"{change.target}: send failed: {type(err).__name__}: {err}",
                        change.target,
                    )
                    self.status = "error"
                    _LOGGER.warning(
                        "Unable to apply current intent to %s: %s; "
                        "intent retained and recovery scheduled",
                        change.target,
                        err,
                    )
                    self._schedule_recovery(
                        change.target,
                        "send_failure",
                        delay=self._failed_send_recovery_delay,
                    )
                    return
                except (UnsupportedLightCommandError, ValueError) as err:
                    self._set_issue(
                        "unsupported_command", f"{change.target}: {err}", change.target
                    )
                    self.status = "error"
                    _LOGGER.error("Unable to apply %s: %s", change.target, err)
                    return
                if result.verify_pending:
                    self._schedule_recovery(change.target, "verify")
                if result.status is ApplyStatus.OFFLINE:
                    if result.detail is not None:
                        self._set_issue(
                            "target_unavailable",
                            f"{change.target}: {result.detail}",
                            change.target,
                        )
                        self.status = "error"
                        _LOGGER.warning(
                            "Unable to apply current intent to %s: %s; intent retained",
                            change.target,
                            result.detail,
                        )
                        if not result.retry_exhausted:
                            self._schedule_recovery(
                                change.target,
                                "send_failure",
                                delay=self._failed_send_recovery_delay,
                            )
                    else:
                        _LOGGER.info(
                            "Managed light %s is unavailable; intent retained",
                            change.target,
                        )

            await self.animations.async_apply(change.target, current, _apply_frame)
            status = current.request_id

        event = {
            "timestamp": utc_now().isoformat(),
            "target": change.target,
            "previous": change.previous.request_id if change.previous else None,
            "current": current.request_id if current else None,
            "reason": change.reason,
            "result": status,
        }
        self.history.append(
            {**event, "name": current.name, "source": current.source}
            if current
            else event
        )
        self.hass.bus.async_fire(EVENT_REQUEST_CHANGED, event)

    @callback
    def _async_light_state_changed(self, event: Event) -> None:
        if not self._started:
            return
        target = event.data.get("entity_id")
        old_state = event.data.get("old_state")
        new_state = event.data.get("new_state")
        if target not in self.targets.authorized:
            return
        was_available = old_state is not None and old_state.state not in {
            STATE_UNAVAILABLE,
            STATE_UNKNOWN,
        }
        watched = self._watch_temporal and self.engine.watches_availability(target)
        if new_state is None or new_state.state in {STATE_UNAVAILABLE, STATE_UNKNOWN}:
            self.controller.mark_unavailable(target)
            if watched and was_available:
                self._schedule_temporal_availability(target)
            return
        if not was_available:
            if watched:
                self._schedule_temporal_availability(target)
            else:
                self._resync_target(target)
            return
        if (
            old_state.state == new_state.state
            and old_state.attributes == new_state.attributes
        ):
            return
        if self.controller.is_own_context(event.context):
            return
        if self.manual_policy == "service_only":
            if self._verification_enabled and self.controller.is_confirming(target):
                return
            self.controller.invalidate_applied_state(target)
            self._schedule_recovery(target, "reassert")
            return
        task = self.hass.async_create_task(
            self._async_detect_manual(
                target, new_state, mode_epoch=self._manual_mode_epochs.get(target, 0)
            ),
            f"smart_led_manager_manual_{target}",
        )
        self._manual_tasks.add(task)
        task.add_done_callback(self._manual_tasks.discard)

    def _resync_target(self, target: str) -> None:
        if self._resync_on_available:
            self.controller.invalidate_applied_state(target)
            self._schedule_recovery(target, "resync")

    def _schedule_temporal_availability(self, target: str) -> None:
        self._availability_pending.add(target)
        existing = self._availability_tasks.get(target)
        if existing is None or existing.done():
            task = self.hass.async_create_task(
                self._async_temporal_availability(target),
                f"smart_led_manager_availability_{target}",
            )
            if not task.done():
                self._availability_tasks[target] = task

    async def _async_temporal_availability(self, target: str) -> None:
        try:
            while target in self._availability_pending and self._started:
                async with self._mutation_lock:
                    self._availability_pending.discard(target)
                    if not self._started:
                        return
                    available = self._is_available(target)
                    await self.engine.async_set_available(target, available)
                    changes = await self._async_expire_runs()
                    await self._async_apply_changes(changes)
                    await self._async_after_mutation(
                        save=bool(changes and self._persisted_request_ids)
                    )
                    if available and not any(
                        change.target == target for change in changes
                    ):
                        self._resync_target(target)
        finally:
            self._availability_tasks.pop(target, None)

    @callback
    def _schedule_recovery(
        self, target: str, operation: str, *, delay: float = 0.0
    ) -> None:
        """Own one safe recovery task per target."""
        if not self._started:
            return
        existing = self._recovery_tasks.get(target)
        if existing is not None and not existing.done():
            if operation != "resync":
                return
            existing.cancel()
        else:
            existing = None
        task = self.hass.async_create_task(
            self._async_retry_target(target, operation, delay=delay, after=existing),
            f"smart_led_manager_{operation}_{target}",
        )
        self._recovery_tasks[target] = task
        _LOGGER.info(
            "Scheduled %s recovery for %s in %.2f seconds",
            operation,
            target,
            delay,
        )
        task.add_done_callback(
            lambda completed, target=target: self._discard_recovery_task(
                target, completed
            )
        )

    def _is_current_target(self, target: str) -> bool:
        current = self._winners.get(target)
        entry = getattr(self, "entry", None)
        if entry is not None and target not in entry.options.get(
            CONF_LIGHTS, entry.data.get(CONF_LIGHTS, ())
        ):
            return False
        return (
            target in self.targets.authorized
            and (not self._watch_temporal or self.engine.is_winner(target, current))
            and self.rules.allows_target(current, target)
        )

    async def _async_retry_target(
        self,
        target: str,
        operation: str,
        *,
        delay: float = 0.0,
        after: asyncio.Task[None] | None = None,
    ) -> None:
        """Retry retained intent and contain every recovery-task failure."""
        try:
            if after is not None:
                await asyncio.gather(after, return_exceptions=True)
            if delay > 0:
                await asyncio.sleep(delay)
            result = await self.controller.async_retry(
                target,
                reconnect=operation == "resync",
                reassert=operation == "reassert",
            )
        except asyncio.CancelledError:
            raise
        except Exception as err:
            self._record_recovery_error(
                target,
                operation,
                f"{type(err).__name__}: {err}",
            )
            _LOGGER.exception(
                "Unexpected %s recovery failure for %s", operation, target
            )
            return

        if result is None or result.status in {
            ApplyStatus.SUPERSEDED,
            ApplyStatus.RETAINED,
            ApplyStatus.BLOCKED,
        }:
            return
        if result.status is ApplyStatus.OFFLINE:
            if result.detail is None:
                _LOGGER.info(
                    "Managed light %s became unavailable during %s; "
                    "current intent remains retained",
                    target,
                    operation,
                )
                return
            self._record_recovery_error(target, operation, result.detail)
            _LOGGER.warning(
                "%s recovery for %s exhausted its bounded attempts: %s",
                operation.capitalize(),
                target,
                result.detail,
            )
            return

        error_prefixes = (
            f"{target}: recovery failed",
            f"{target}: send failed",
        )
        if self.last_error is not None and self.last_error.startswith(error_prefixes):
            self.last_error = None
            self._diagnostic_issue = None
            self.status = "active" if self._winners else "idle"
            self._notify_listeners()
        _LOGGER.info(
            "%s recovery for %s completed with %s",
            operation.capitalize(),
            target,
            result.status,
        )

    def _record_recovery_error(self, target: str, operation: str, detail: str) -> None:
        """Expose a contained recovery failure through runtime diagnostics."""
        self._set_issue(
            "recovery_failed",
            f"{target}: recovery failed during {operation}: {detail}",
            target,
        )
        self.status = "error"
        self._notify_listeners()

    def _set_issue(self, kind: str, detail: str, target: str | None = None) -> None:
        """Keep exception details local and expose only a safe diagnostic code."""
        self.last_error = detail
        self._diagnostic_issue = {"kind": kind}
        if target is not None:
            self._diagnostic_issue["target"] = target

    async def _async_cancel_recovery(self, target: str) -> None:
        """Cancel and await one target's recovery task."""
        task = self._recovery_tasks.pop(target, None)
        if task is None:
            return
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)

    async def _async_cancel_recoveries(self) -> None:
        """Cancel and await all recovery tasks during unload."""
        tasks = tuple(self._recovery_tasks.values())
        self._recovery_tasks.clear()
        for task in tasks:
            task.cancel()
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)

    def _discard_recovery_task(
        self, target: str, completed: asyncio.Task[None]
    ) -> None:
        """Release task ownership and retrieve defensive-boundary failures."""
        if self._recovery_tasks.get(target) is completed:
            self._recovery_tasks.pop(target, None)
        if not completed.cancelled() and (error := completed.exception()) is not None:
            _LOGGER.error(
                "Recovery task for %s failed unexpectedly: %s",
                target,
                error,
                exc_info=error,
            )

    async def _async_detect_manual(
        self, target: str, state, *, mode_epoch: int | None = None
    ) -> None:
        async with self._mutation_lock:
            if not self._started or (
                mode_epoch is not None
                and mode_epoch != self._manual_mode_epochs.get(target, 0)
            ):
                return
            now = utc_now()
            activated = self._manual_activated.setdefault(target, now)
            expires = (
                now + timedelta(minutes=15)
                if self.manual_policy == "temporary"
                else None
            )
            try:
                await self._async_submit_locked(
                    Request(
                        request_id=f"manual:detected:{target}",
                        source="physical_state_change",
                        name=f"Detected manual control {target}",
                        module=MODULE_MANUAL,
                        targets=frozenset({target}),
                        priority=60,
                        command=_command_from_state(state),
                        activated_at=activated,
                        updated_at=now,
                        expires_at=expires,
                        persistent=self.manual_policy == "respect",
                        metadata={"attribution": "state_context"},
                    )
                )
            except StorageWriteError:
                _LOGGER.error("Could not persist the manual change for %s", target)

    @callback
    def _notify_listeners(self) -> None:
        for listener in tuple(self._listeners):
            listener()

    def _forget_manual_activation(self, request_id: str) -> None:
        """Forget tie age after a detected manual request ends."""
        prefix = "manual:detected:"
        if request_id.startswith(prefix):
            self._manual_activated.pop(request_id.removeprefix(prefix), None)


type SmartLEDManagerConfigEntry = ConfigEntry[SmartLEDCoordinator]


def _command_from_state(state) -> LightCommand:
    if state is None or state.state == STATE_OFF:
        return LightCommand(turn_on=False)
    rgb = state.attributes.get(ATTR_RGB_COLOR)
    color = (
        tuple(int(channel) for channel in rgb)
        if isinstance(rgb, (list, tuple)) and len(rgb) == 3
        else None
    )
    brightness = state.attributes.get(ATTR_BRIGHTNESS)
    return LightCommand(
        turn_on=True,
        color=color,
        brightness=int(brightness) if isinstance(brightness, (int, float)) else None,
        animation=AnimationSpec(),
    )
