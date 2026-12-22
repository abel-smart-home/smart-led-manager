"""Shared JSON normalization and optimistic configuration revisions."""

from __future__ import annotations

import hashlib
import json
import math
from collections.abc import Mapping
from typing import Any

from ..const import (
    CONF_MANUAL_POLICY,
    CONF_MIN_COMMAND_INTERVAL,
    CONF_RELEASE_DETECTED_MANUAL_ON_MODE,
    CONF_SHOW_SIDEBAR,
    CONF_TIE_BREAKER,
    DEFAULT_MANUAL_POLICY,
    DEFAULT_MIN_COMMAND_INTERVAL,
    DEFAULT_RELEASE_DETECTED_MANUAL_ON_MODE,
    DEFAULT_SHOW_SIDEBAR,
    DEFAULT_TIE_BREAKER,
)
from ..models import TieBreaker

ENGINE_DEFAULTS = {
    CONF_TIE_BREAKER: DEFAULT_TIE_BREAKER,
    CONF_MANUAL_POLICY: DEFAULT_MANUAL_POLICY,
    CONF_MIN_COMMAND_INTERVAL: DEFAULT_MIN_COMMAND_INTERVAL,
    CONF_RELEASE_DETECTED_MANUAL_ON_MODE: DEFAULT_RELEASE_DETECTED_MANUAL_ON_MODE,
}
PREFERENCE_DEFAULTS = {CONF_SHOW_SIDEBAR: DEFAULT_SHOW_SIDEBAR, **ENGINE_DEFAULTS}
CONF_RECOVERY = "recovery"
RECOVERY_PROFILES = {
    "basic": (3, 10, 60),
    "balanced": (8, 5, 60),
    "persistent": (12, 10, 120),
}
RECOVERY_DEFAULTS = {
    "profile": "balanced",
    "attempts": 8,
    "initial": 5,
    "max": 60,
    "resync": True,
    "verify": False,
    "settle": 5,
}
MANUAL_POLICIES = ("service_only", "respect", "temporary")
MIN_COMMAND_INTERVAL = 0.1
MAX_COMMAND_INTERVAL = 10
COMMAND_INTERVAL_STEP = 0.05


class PreferenceError(ValueError):
    """An invalid configuration preference from either editor."""


def read_preferences(options: Mapping[str, Any]) -> dict[str, Any]:
    """Read persisted values and use defaults for absent keys only."""
    return {
        key: options.get(key, default) for key, default in PREFERENCE_DEFAULTS.items()
    }


def read_recovery(options: Mapping[str, Any]) -> dict[str, Any]:
    """Use the historical defaults if an entry has no valid saved policy."""
    raw = options.get(CONF_RECOVERY)
    if isinstance(raw, Mapping):
        try:
            return validate_preferences(CONF_RECOVERY, raw)[CONF_RECOVERY]
        except PreferenceError:
            pass
    return dict(RECOVERY_DEFAULTS)


def validate_preferences(kind: str, values: Mapping[str, Any]) -> dict[str, Any]:
    """Validate one form without allowing it to update any other options."""
    if kind == "general":
        visible = values.get(CONF_SHOW_SIDEBAR)
        if type(visible) is not bool:
            raise PreferenceError("invalid_sidebar_preference")
        return {CONF_SHOW_SIDEBAR: visible}
    if kind == CONF_RECOVERY:
        profile = values.get("profile")
        if not isinstance(profile, str) or profile not in (
            *RECOVERY_PROFILES,
            "custom",
        ):
            raise PreferenceError("invalid_recovery_profile")
        if profile == "custom":
            attempts = _recovery_integer(values, "attempts", 0, 12)
            initial = _recovery_integer(values, "initial", 2, 30)
            maximum = _recovery_integer(values, "max", initial, 120)
        else:
            attempts, initial, maximum = RECOVERY_PROFILES[profile]
        resync, verify = values.get("resync"), values.get("verify")
        if type(resync) is not bool or type(verify) is not bool:
            raise PreferenceError("invalid_recovery_profile")
        return {
            CONF_RECOVERY: {
                "profile": profile,
                "attempts": attempts,
                "initial": initial,
                "max": maximum,
                "resync": resync,
                "verify": verify,
                "settle": _recovery_integer(values, "settle", 2, 20),
            }
        }
    tie = values.get(CONF_TIE_BREAKER)
    manual = values.get(CONF_MANUAL_POLICY)
    if tie not in tuple(TieBreaker) or manual not in MANUAL_POLICIES:
        raise PreferenceError("invalid_engine_preference")
    release_on_mode = {}
    if CONF_RELEASE_DETECTED_MANUAL_ON_MODE in values:
        release = values[CONF_RELEASE_DETECTED_MANUAL_ON_MODE]
        if type(release) is not bool:
            raise PreferenceError("invalid_engine_preference")
        release_on_mode[CONF_RELEASE_DETECTED_MANUAL_ON_MODE] = release
    interval = values.get(CONF_MIN_COMMAND_INTERVAL)
    if (
        type(interval) not in (int, float)
        or not MIN_COMMAND_INTERVAL <= interval <= MAX_COMMAND_INTERVAL
        or not math.isclose(
            interval * 20, round(interval * 20), rel_tol=0, abs_tol=1e-9
        )
    ):
        raise PreferenceError("invalid_command_interval")
    return {
        CONF_TIE_BREAKER: tie,
        CONF_MANUAL_POLICY: manual,
        CONF_MIN_COMMAND_INTERVAL: round(interval, 2),
        **release_on_mode,
    }


def _recovery_integer(
    values: Mapping[str, Any], key: str, minimum: int, maximum: int
) -> int:
    value = values.get(key)
    if type(value) not in (int, float) or not minimum <= value <= maximum or value % 1:
        raise PreferenceError("invalid_recovery_window")
    return int(value)


def mutable_json(value: object) -> Any:
    """Return a mutable JSON-compatible copy, including mapping proxies."""

    if isinstance(value, Mapping):
        return {key: mutable_json(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [mutable_json(item) for item in value]
    return value


def options_revision(options: object) -> str:
    """Return a deterministic optimistic-concurrency token."""

    encoded = json.dumps(
        mutable_json(options),
        ensure_ascii=False,
        separators=(",", ":"),
        sort_keys=True,
    ).encode()
    return hashlib.sha256(encoded).hexdigest()
