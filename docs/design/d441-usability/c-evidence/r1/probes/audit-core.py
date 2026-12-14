"""Index the exact upstream functions used to review configuration persistence."""
from __future__ import annotations

import ast
import json
import sys
from collections import defaultdict
from hashlib import sha256
from pathlib import Path

VERSIONS = {
    "2026.11.0": "74cf5a49c63ed8d4d87717844bf14f79c28c9cea",
    "2026.11.2": "ff5d56b825a0fb66b03d01bc297d49e206cdaba3",
    "2026.11.3": "92da9f154079459b9e547126f9bd9fce726de16a",
    "2026.12.0": "7574142344f54a1d052918c7ecb7c5172f2a7dcb",
    "2026.12.2": "9bb855bb1b7c3ac0427c71e3f6a77af9b6a27dcd",
}
SYMBOLS = {
    "config_entries.py": (
        "ConfigEntries.async_update_entry",
        "ConfigEntries._async_update_entry",
        "ConfigEntries._async_save_and_notify",
        "ConfigEntries._async_schedule_save",
        "ConfigEntries.async_initialize",
        "ConfigEntries.async_schedule_reload",
        "ConfigEntries.async_get_entry",
        "ConfigEntryStore.__init__",
        "OptionsFlowManager.async_finish_flow",
    ),
    "helpers/storage.py": (
        "Store.__init__",
        "Store.async_save",
        "Store.async_delay_save",
        "Store._async_load_data",
        "Store._async_ensure_final_write_listener",
        "Store._async_callback_final_write",
        "Store._async_handle_write_data",
        "Store._async_write_data",
    ),
    "util/file.py": ("write_utf8_file", "write_utf8_file_atomic"),
    "core.py": ("HomeAssistant.async_stop",),
    "helpers/data_entry_flow.py": ("FlowManagerResourceView.post",),
    "data_entry_flow.py": ("FlowManager._async_configure",),
    "components/config/config_entries.py": (),
}

def method(tree: ast.Module, name: str) -> ast.AST | None:
    namespace: list[ast.stmt] = tree.body
    for part in name.split("."):
        result = next((item for item in namespace if getattr(item, "name", "") == part), None)
        if result is None:
            return None
        namespace = getattr(result, "body", [])
    return result

def integrity(value: bytes) -> str:
    return sha256(value).hexdigest()

def inspect_files(root: Path) -> dict:
    tables = {}
    behavior = defaultdict(dict)
    for version, commit in VERSIONS.items():
        entry = tables[version] = {"tag_git_sha": commit, "files": {}}
        for filename, names in SYMBOLS.items():
            contents = (root / version / filename).read_bytes()
            source = contents.decode()
            parsed = ast.parse(source)
            file = {
                "sha256": integrity(contents),
                "url": f"https://github.com/home-assistant/core/blob/{commit}/homeassistant/{filename}",
                "symbols": {},
            }
            entry["files"][filename] = file
            for name in names:
                symbol = method(parsed, name)
                if symbol is None:
                    file["symbols"][name] = None
                    continue
                syntax = ast.dump(symbol, include_attributes=False)
                file["symbols"][name] = [symbol.lineno, symbol.end_lineno]
                behavior[name][version] = integrity(syntax.encode())
            if filename == "config_entries.py":
                definition = next(line for line in source.splitlines() if line.startswith("SAVE_DELAY ="))
                entry["save_delay_seconds"] = int(definition.split("=")[1])
            if filename == "helpers/storage.py":
                lines = source.splitlines()
                for marker in ("class Store", "def _write(", "write_method = (", "atomic_writes: bool =", "Error writing config for", "Another write already consumed"):
                    file.setdefault("markers", {})[marker] = next((i for i, line in enumerate(lines,1) if marker in line),None)
    return {
        "versions": tables,
        "matching_ast": {name: len(set(values.values())) == 1 and len(values) == len(VERSIONS) for name, values in behavior.items()},
    }

if __name__ == "__main__":
    output = inspect_files(Path(sys.argv[1]))
    print(json.dumps(output, indent=2, ensure_ascii=False))
