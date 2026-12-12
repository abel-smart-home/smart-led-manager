"""Serve one content-addressed snapshot of the local frontend."""

from hashlib import sha256
from mimetypes import guess_file_type
from pathlib import Path

from aiohttp import web
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import callback

from .const import DOMAIN

FRONTEND_URL = f"/api/{DOMAIN}/frontend"
_ENTRY_MODULE = "visual-editor-panel.mjs"


class FrontendAssets(HomeAssistantView):
    """Serve the same bytes for a revision for the lifetime of Core."""

    name = f"api:{DOMAIN}:frontend"
    url = f"{FRONTEND_URL}/{{revision}}/{{asset:.+}}"
    # ES module imports cannot attach HA credentials. Only shipped assets are public.
    requires_auth = False

    def __init__(self, directory: Path) -> None:
        assets: dict[str, tuple[bytes, str]] = {}
        digest = sha256()
        for path in sorted(directory.rglob("*"), key=Path.as_posix):
            if not path.is_file():
                continue
            name = path.relative_to(directory).as_posix()
            body = path.read_bytes()
            mime = (
                "text/javascript"
                if path.suffix in {".js", ".mjs"}
                else guess_file_type(path)[0] or "application/octet-stream"
            )
            assets[name] = (body, mime)
            digest.update(name.encode() + b"\0" + sha256(body).digest())
        if _ENTRY_MODULE not in assets:
            raise FileNotFoundError(directory / _ENTRY_MODULE)
        self._assets = assets
        self._revision = digest.hexdigest()
        self.module_url = f"{FRONTEND_URL}/{self._revision}/{_ENTRY_MODULE}"

    @callback
    def get(self, request: web.Request, revision: str, asset: str) -> web.Response:
        """Return only files belonging to the registered revision."""
        if revision != self._revision or (resource := self._assets.get(asset)) is None:
            raise web.HTTPNotFound(headers={"Cache-Control": "no-store"})
        body, content_type = resource
        return web.Response(
            body=body,
            content_type=content_type,
            headers={"Cache-Control": "public, max-age=31536000, immutable"},
        )
