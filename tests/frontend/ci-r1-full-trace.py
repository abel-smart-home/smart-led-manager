"""Generate a copy of the complete test with extra CDP observations and the original assertions."""
from pathlib import Path

root = Path("tests/frontend")
source = (root / "ha-upgrade.mjs").read_text(encoding="utf-8")


def insert(anchor, extra):
    global source
    assert source.count(anchor) == 1, anchor
    source = source.replace(anchor, anchor + extra)


insert('import { withCiTrace } from "./ha-ci-trace.mjs";', '\nimport { observer } from "./ci-r1-observe.mjs";')
insert('async function runUpgrade(trace) {', '\n  const monitor = observer(trace);')
insert('  onEvent({ method, params }) {', '\n    monitor.event({ method, params });')
insert('}, async ({ api, run, send, entryId, panelUrl }) => {',
       '\n  await monitor.inspect({run, send, trace}, "initial document");')
insert('    assert.deepEqual([...responses.keys()].sort(), Object.keys(modules).map((name) => prefix + name).sort());',
       '\n    await monitor.checkpoint(run, "graph before exception assertion");')
(root / "ci-r1-full.generated.mjs").write_bytes(source.encode())
