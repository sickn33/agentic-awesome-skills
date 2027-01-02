# godot-gdscript-headless-testing

### 1. Minimal SceneTree test runner with a real exit code

```gdscript
# res://tests/test_runner.gd
# godot --headless --path . --script res://tests/test_runner.gd
extends SceneTree

var passed := 0
var failed := 0

func _initialize() -> void:
    for t: String in ["test_add", "test_load"]:
        if call(t) != true:                       # a runtime error returns false (or null), not true
            failed += 1
            push_error("FAIL %s: did not finish (runtime error?)" % t)
    print("Results: %d passed, %d failed" % [passed, failed])
    quit(1 if failed > 0 else 0)

func assert_eq(actual, expected, label: String) -> void:
    if actual == expected:
        passed += 1
    else:
        failed += 1
        push_error("FAIL %s: expected %s, got %s" % [label, expected, actual])

func test_add() -> bool:
    assert_eq(2 + 2, 4, "add")
    return true

func test_load() -> bool:
    assert_eq(load("res://icon.svg") != null, true, "icon loads")
    return true
```

Tests return `true` on their last line so a test that dies halfway is still counted:
a runtime error such as calling a method on `null` aborts only that function, which hands
its caller the default value (`false` for a `-> bool` test, `null` if untyped). For tests
that `await`, use `await call(t)` in the loop.

### 2. Tests that need a frame, a timer or a signal

```gdscript
extends SceneTree

var failed := 0

func _initialize() -> void:
    await run_tests()
    print("Results: %d failed" % failed)
    quit(1 if failed > 0 else 0)

func run_tests() -> void:
    await process_frame                 # root joins the tree on the first frame
    var timer := Timer.new()
    timer.one_shot = true
    root.add_child(timer)
    timer.start(0.1)
    await timer.timeout
    if not timer.is_stopped():
        failed += 1
        push_error("FAIL timer_fires_once")
    timer.queue_free()
```

`_initialize()` may `await`. Before the first `process_frame`, `root` is not inside the tree,
so a `Timer` started there errors ("not inside the tree") and its `timeout` never fires.

### 3. CI step (GitHub Actions)

```yaml
- name: Import and test in Godot
  shell: bash
  timeout-minutes: 5
  run: |
    set -euo pipefail
    godot --headless --path . --import 2>&1 | tee import.log
    godot --headless --path . --script res://tests/test_runner.gd 2>&1 | tee test.log
    if grep -E '^[[:space:]]*(SCRIPT ERROR:|ERROR:|Parse Error:)' import.log test.log; then
      exit 1
    fi
    grep -Eq '^Results: [1-9][0-9]* passed, 0 failed' test.log
```

`pipefail` keeps the exit code visible through `tee`. The diagnostic scan catches errors
that Godot logs while returning zero. The final line checks the first example's completion
marker and rejects a run with no assertions. Use your own runner's equivalent. A timeout
keeps a stalled `await` from blocking the job.

## Gotchas

- **The job hangs until the CI timeout** → a failed bare `assert()` stopped `_initialize()`
  before `quit()` (prints `SCRIPT ERROR: Assertion failed`); or an `await` waits on a signal
  that never fires. Use the counter helper, and race long awaits against a timer.
- **An `await` never returns and nothing errors** → the object that emits the signal, or the
  node running the coroutine, was freed while waiting; Godot drops the coroutine silently.
  Await `SceneTreeTimer`s (`create_timer()`), which the tree owns, for delays.
- **Exit code 0 although checks failed** → the runner never calls `quit(1)`, or a test died
  on a runtime error and was never counted (see Pattern 1's `call(t) != true` loop).
- **Exit code 0 although the log shows `SCRIPT ERROR`** → expected: errors never change the
  exit code. Scan logs of smoke runs with `grep`, as in the workflow.
- **`--check-only` fails with `Identifier not found: SomeAutoload`** → `--check-only` parses a
  single script without registering autoloads. Load scripts from a runner instead
  (`godot-gdscript` ships a compile check that does).
- **The log grep flags `ERROR: N resources still in use at exit`** → a resource the test
  created or loaded is still referenced at shutdown. Free what the test created (or
  `queue_free()` and wait a frame before `quit()`). Unfreed plain objects print
  `WARNING: … ObjectDB instances were leaked at exit`, which the grep does not match. Neither
  is a test failure, so filter the line if you must.
- **`Identifier "X" not declared` or "No loader found" only in CI** → the import step is
  missing.
- **Nothing happens or the editor opens** → `--headless` is missing or the `--script` path is
  wrong; `res://` paths resolve against `--path`.
- **`The InputMap action "x" doesn't exist` in a test** → the action is not in
  `project.godot`; tests that press inputs can add missing actions with
  `InputMap.add_action()`, but the game needs the real Input Map entry.
- **Output missing or out of order in PowerShell or some CI shells** → redirect stdout and
  stderr to files and read them after the process exits, as in Pattern 3.

## Related skills

- `godot-gdscript`: language rules, plus a compile check for every script in the project.
- `godot-2d-movement`, `godot-animation`: ready-made headless tests for controllers and
  animation states that plug into this runner.
- `godot-export`: exporting builds in CI, a different `--headless` use.

## Version notes

Last verified: 2026-12-16 with a Godot 4.8-stable headless binary: every behaviour above was
reproduced, Patterns 1 and 2 run as published, and the flags used are in the 4.8 `--help`.

- Sources: [Godot releases](https://github.com/godotengine/godot/releases),
  [Command line tutorial](https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html),
  [main.cpp @ 4.8-stable](https://github.com/godotengine/godot/blob/4.8-stable/main/main.cpp).
