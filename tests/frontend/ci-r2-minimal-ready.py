"""Compare the minimal panel with a verified component readiness condition."""

from pathlib import Path

folder = Path("tests/frontend/ci-r2")
source = (folder / "minimal.mjs").read_text(encoding="utf-8")
condition = '          try { return (await api("/api/config")).version === "2026.12.2"; }'
assert source.count(condition) == 1
source = source.replace(condition, '''          try {
            const config = await api("/api/config");
            return config.version === "2026.12.2" && config.components.includes("panel_custom");
          }''')
anchor = '        }, "Core after transition", 150);'
assert source.count(anchor) == 1
source = source.replace(anchor, '''        }, "Core and panel_custom after transition", 150);
        trace.note("ci-r2.minimal-panel-custom-loaded", { version }, true);''')
(folder / "minimal-ready.generated.mjs").write_bytes(source.encode())
