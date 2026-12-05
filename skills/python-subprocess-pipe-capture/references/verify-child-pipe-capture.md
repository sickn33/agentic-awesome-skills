# Verify bounded subprocess output capture

A Python child emits one MiB on stdout and another on stderr. It writes a scratch marker before the burst. The parent checks whether the child can exit before either pipe is drained. A separate child flushes diagnostic prefixes and waits until its owner stops it.

Save the Python block to `verify_child_capture.py`. Run each mode in one fresh scratch directory with CPython. The script creates a separate readiness marker for each mode.

```text
python verify_child_capture.py wait-first
python verify_child_capture.py communicate
python verify_child_capture.py timeout
```

```python
import argparse
import json
import platform
import subprocess
import sys
from pathlib import Path
from threading import Event
from time import monotonic, sleep


SIZE = 1024 * 1024
DEADLINE = 10


def run_child(mode, ready):
    if mode == "timeout":
        sys.stdout.buffer.write(b"startup diagnostic\n")
        sys.stdout.buffer.flush()
        sys.stderr.buffer.write(b"pending diagnostic\n")
        sys.stderr.buffer.flush()
        ready.write_text("flushed", encoding="utf-8")
        Event().wait()
        return
    ready.write_text("writing", encoding="utf-8")
    sys.stdout.buffer.write(b"O" * SIZE)
    sys.stdout.buffer.flush()
    sys.stderr.buffer.write(b"E" * SIZE)
    sys.stderr.buffer.flush()


def wait_for_marker(path, process):
    deadline = monotonic() + DEADLINE
    while not path.exists():
        if process.poll() is not None or monotonic() >= deadline:
            raise RuntimeError("child did not reach the intended state")
        sleep(0.01)


def check_capture(mode):
    ready = Path(__file__).with_name(f"ready-{mode}.txt")
    if ready.exists():
        raise FileExistsError(f"use a fresh scratch directory: {ready}")
    args = [sys.executable, __file__, mode, "--child-ready", str(ready)]
    with subprocess.Popen(args, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                          stderr=subprocess.PIPE) as process:
        try:
            wait_for_marker(ready, process)
            if mode == "wait-first":
                try:
                    process.wait(timeout=0.25)
                except subprocess.TimeoutExpired:
                    assert process.poll() is None
                    print("wait timed out while the output pipes were unread")
                else:
                    raise AssertionError("the early wait unexpectedly completed")
            if mode == "timeout":
                try:
                    process.communicate(timeout=0.25)
                except subprocess.TimeoutExpired:
                    assert process.poll() is None
                    process.kill()
                    out, err = process.communicate(timeout=DEADLINE)
                    assert (out, err) == (b"startup diagnostic\n", b"pending diagnostic\n")
                    assert process.returncode not in (None, 0)
                    print(json.dumps({"stdout": out.decode(), "stderr": err.decode(),
                                      "child_reaped": True, "returncode": process.returncode}))
                    return 0
                raise AssertionError("the waiting child unexpectedly completed")
            out, err = process.communicate(timeout=DEADLINE)
            assert out == b"O" * SIZE and err == b"E" * SIZE
            assert process.returncode == 0
            print(json.dumps({"stdout_bytes": len(out), "stderr_bytes": len(err),
                              "child_reaped": True, "returncode": process.returncode}))
            return int(mode == "wait-first")
        finally:
            if process.poll() is None:
                process.kill()
                process.communicate(timeout=DEADLINE)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("wait-first", "communicate", "timeout"))
    parser.add_argument("--child-ready", type=Path)
    options = parser.parse_args()
    if options.child_ready is not None:
        run_child(options.mode, options.child_ready)
    else:
        print(f"Python {platform.python_version()}")
        raise SystemExit(check_capture(options.mode))
```

`wait-first` times out while the child is still alive, then a recovery drain captures exactly one MiB from each pipe and the child exits 0. The fixture exits 1 because it reproduced the ordering bug. `communicate` exits 0 with the same exact output without the early wait. `timeout` exits 0 after observing a live child at the deadline, stopping that child, and collecting each full diagnostic prefix once.

The demonstration owns one direct child per invocation. It does not exercise descendants inheriting pipe handles, unbounded streaming, or termination behavior under other operating systems.
