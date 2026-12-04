"""Verify that an asset URL identifies an immutable set of files."""

from urllib.parse import urljoin

import pytest
from aiohttp import web

from custom_components.smart_led_manager.frontend_assets import FrontendAssets


def test_indirect_change_versions_the_entire_asset_graph(tmp_path) -> None:
    nested = tmp_path / "controls"
    nested.mkdir()
    (tmp_path / "visual-editor-panel.mjs").write_text('import "./views.mjs";')
    (tmp_path / "views.mjs").write_text('import "./controls/options.mjs";')
    leaf = nested / "options.mjs"
    leaf.write_bytes(b"export const option = 'old';")
    original = FrontendAssets(tmp_path)
    assert FrontendAssets(tmp_path).module_url == original.module_url

    leaf.write_bytes(b"export const option = 'new';")
    updated = FrontendAssets(tmp_path)
    for dependency in ("views.mjs", "controls/options.mjs"):
        assert urljoin(original.module_url, dependency) != urljoin(updated.module_url, dependency)

    old_revision = original.module_url.split("/")[-2]
    current_revision = updated.module_url.split("/")[-2]
    previous_body = original.get(None, old_revision, "controls/options.mjs")
    assert previous_body.body == b"export const option = 'old';"
    response = updated.get(None, current_revision, "controls/options.mjs")
    assert response.body == b"export const option = 'new';"
    assert response.content_type == "text/javascript"
    assert "immutable" in response.headers["Cache-Control"]

    for revision, name in ((old_revision, "views.mjs"), (current_revision, "../manifest.json")):
        with pytest.raises(web.HTTPNotFound) as rejected:
            updated.get(None, revision, name)
        assert rejected.value.headers["Cache-Control"] == "no-store"

    (nested / "theme.css").write_bytes(b".notice { color: green; }")
    assert FrontendAssets(tmp_path).module_url != updated.module_url


def test_frontend_snapshot_requires_the_entry_module(tmp_path) -> None:
    with pytest.raises(FileNotFoundError, match=r"visual-editor-panel\.mjs"):
        FrontendAssets(tmp_path)
