# Interrupt a JSON state update on both sides of publication

Save as `verify_interrupted_write.py` in a writable scratch directory. It uses a fresh folder and a child interpreter for each invocation. The child's explicit exit is the interruption signal.

```python
import argparse
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

OLD = {"revision": 1, "items": ["last good"]}
NEW = {"revision": 2, "items": ["replacement", "complete"]}
INTERRUPTED = 77
MODES = ("direct", "before-replace", "after-replace", "complete")


def write_state(mode):
    target = Path("state.json")
    payload = json.dumps(NEW).encode("utf-8")
    if mode == "direct":
        with target.open("wb") as stream:
            stream.write(payload[: len(payload) // 2])
            stream.flush()
            os.fsync(stream.fileno())
            os._exit(INTERRUPTED)

    fd, staging = tempfile.mkstemp(dir=target.parent, suffix=".stage")
    with os.fdopen(fd, "wb") as stream:
        stream.write(payload)
        stream.flush()
        os.fsync(stream.fileno())
    if mode == "before-replace":
        os._exit(INTERRUPTED)
    os.replace(staging, target)
    if mode == "after-replace":
        os._exit(INTERRUPTED)


parser = argparse.ArgumentParser()
parser.add_argument("mode", choices=MODES)
parser.add_argument("--fixture-child", action="store_true")
args = parser.parse_args()
if args.fixture_child:
    write_state(args.mode)
    raise SystemExit(0)

scratch = Path(tempfile.mkdtemp(prefix="interrupted-write-", dir=".")).resolve()
target = scratch / "state.json"
target.write_text(json.dumps(OLD), encoding="utf-8")
child = subprocess.run(
    [sys.executable, str(Path(__file__).resolve()), args.mode, "--fixture-child"],
    cwd=scratch,
    check=False,
)
observed = None
parse_error = None
try:
    observed = json.loads(target.read_text(encoding="utf-8"))
except json.JSONDecodeError as error:
    parse_error = type(error).__name__

staging_files = len(list(scratch.glob("*.stage")))
print(json.dumps({
    "mode": args.mode,
    "child_exit": child.returncode,
    "observed": observed,
    "parse_error": parse_error,
    "staging_files": staging_files,
}))
expected_exit = 0 if args.mode == "complete" else INTERRUPTED
expected_state = OLD if args.mode in ("direct", "before-replace") else NEW
assert child.returncode == expected_exit
assert observed == expected_state, "The destination does not contain the expected complete record"
assert staging_files == (1 if args.mode == "before-replace" else 0)
```

```powershell
python verify_interrupted_write.py direct
python verify_interrupted_write.py before-replace
python verify_interrupted_write.py after-replace
python verify_interrupted_write.py complete
```

- `direct` exits 1 because the interrupted child left invalid JSON at the original path.
- `before-replace` exits 0 with revision 1 and one unpublished staging file.
- `after-replace` exits 0 with the complete revision 2 after the child stops.
- `complete` exits 0 with revision 2 and a successful child exit.
