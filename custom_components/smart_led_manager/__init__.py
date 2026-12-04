"""Smart LED Manager integration."""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Mapping
from copy import deepcopy

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from .const import CONF_AREA_ID, CONF_ZONES, DOMAIN, PLATFORMS
from .coordinator import SmartLEDCoordinator, SmartLEDManagerConfigEntry
from .handoff import configuration_reload
from .modules.configuration import options_revision
from .registry import async_reconcile_registries
from .services import (
    async_setup_services,
    async_update_mode_schemas,
    async_update_notice_schema,
)
from .storage import SmartLEDStorage, StorageFormatError
from .visual_editor import (
    async_clear_visual_editor_state,
    async_finish_visual_editor_unload,
    async_register_visual_editor_panel,
    async_reload_visual_editor_entry,
    async_remove_visual_editor_panel,
    async_setup_visual_editor,
)

_LOGGER = logging.getLogger(__name__)
_DATA_DISPATCH_HISTORY = "dispatch_history"

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Set up integration-level actions."""
    domain_data = hass.data.setdefault(DOMAIN, {})
    domain_data.setdefault("entries", {})
    if not domain_data.get("services_registered"):
        async_setup_services(hass)
        async_update_mode_schemas(hass, None)
        domain_data["services_registered"] = True
    await async_setup_visual_editor(hass)
    return True


async def async_setup_entry(
    hass: HomeAssistant, entry: SmartLEDManagerConfigEntry
) -> bool:
    """Set up one config entry."""
    coordinator = SmartLEDCoordinator(hass, entry)
    domain_data = hass.data.setdefault(DOMAIN, {})
    history = domain_data.get(_DATA_DISPATCH_HISTORY, {}).pop(entry.entry_id, None)
    if history is not None:
        coordinator.controller.inherit_dispatch_history(
            history, coordinator.targets.authorized
        )
    reload = configuration_reload.get()
    snapshot = (
        reload.take(entry.entry_id, options_revision(entry.options)) if reload else ()
    )
    entries = domain_data.setdefault("entries", {})
    forwarding = False
    try:
        if snapshot:
            await coordinator.async_initialize(defer_dispatch=True)
        else:
            await coordinator.async_initialize()
        async_reconcile_registries(
            hass, entry, coordinator.modes, cleanup=coordinator.catalog_valid
        )
        entry.runtime_data = coordinator
        entries[entry.entry_id] = coordinator
        entry.async_on_unload(entry.add_update_listener(_async_update_listener))
        forwarding = True
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
        await async_register_visual_editor_panel(hass, entry)
        if snapshot:
            await coordinator.async_finish_configuration_reload(snapshot)
        async_update_notice_schema(hass, coordinator.notice_choices())
        async_update_mode_schemas(hass, coordinator.modes)
    except StorageFormatError as err:
        raise ConfigEntryError(
            "Smart LED Manager storage is incompatible. Restore the matching backup.",
            translation_domain=DOMAIN,
            translation_key="invalid_storage_format",
        ) from err
    except (Exception, asyncio.CancelledError):
        entries.pop(entry.entry_id, None)
        await coordinator.async_shutdown(save=False)
        if forwarding:
            try:
                if not await hass.config_entries.async_unload_platforms(
                    entry, PLATFORMS
                ):
                    _LOGGER.error(
                        "Smart LED Manager platforms could not be unloaded after setup failed"
                    )
            except Exception:
                _LOGGER.exception(
                    "Could not clean up Smart LED Manager platforms after setup failed"
                )
        async_finish_visual_editor_unload(hass, entry)
        raise
    return True


async def async_unload_entry(
    hass: HomeAssistant, entry: SmartLEDManagerConfigEntry
) -> bool:
    """Unload an entry and all of its tasks/listeners."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    reload = configuration_reload.get()
    if (
        reload is not None
        and reload.active
        and reload.entry_id == entry.entry_id
        and reload.previous is entry.runtime_data
        and reload.revision == options_revision(entry.options)
    ):
        await entry.runtime_data.async_shutdown(reload)
    else:
        await entry.runtime_data.async_shutdown()
    domain_data = hass.data[DOMAIN]
    domain_data.setdefault(_DATA_DISPATCH_HISTORY, {})[entry.entry_id] = (
        entry.runtime_data.controller.dispatch_history()
    )
    entries = domain_data["entries"]
    entries.pop(entry.entry_id, None)
    if not entries:
        async_update_notice_schema(hass, [])
        async_update_mode_schemas(hass, None)
    async_finish_visual_editor_unload(hass, entry)
    return True


async def async_remove_entry(
    hass: HomeAssistant, entry: SmartLEDManagerConfigEntry
) -> None:
    """Remove retained storage after the entry has unloaded."""
    hass.data.get(DOMAIN, {}).get(_DATA_DISPATCH_HISTORY, {}).pop(entry.entry_id, None)
    storage = SmartLEDStorage(hass, entry.entry_id)
    await storage.async_remove()
    async_clear_visual_editor_state(hass, entry.entry_id)
    async_remove_visual_editor_panel(hass)


async def async_migrate_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Add optional zone areas without changing stable zone or entity IDs."""
    if entry.version != 1:
        _LOGGER.error("Unsupported Smart LED Manager config version %s", entry.version)
        return False
    if entry.minor_version < 2:
        options = deepcopy(dict(entry.options))
        zones: list[object] = []
        for raw_zone in options.get(CONF_ZONES, []):
            if isinstance(raw_zone, Mapping):
                zone = dict(raw_zone)
                zone.setdefault(CONF_AREA_ID, None)
                zones.append(zone)
            else:
                zones.append(raw_zone)
        options[CONF_ZONES] = zones
        hass.config_entries.async_update_entry(
            entry,
            options=options,
            version=1,
            minor_version=2,
        )
    return True


async def _async_update_listener(
    hass: HomeAssistant, entry: SmartLEDManagerConfigEntry
) -> None:
    """Reload atomically after an options-flow change."""
    await async_reload_visual_editor_entry(hass, entry)
