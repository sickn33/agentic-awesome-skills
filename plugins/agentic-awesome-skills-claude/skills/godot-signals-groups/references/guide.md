# godot-signals-groups

### 1. Emit upward, connect from the parent

```gdscript
# coin.gd (reusable pickup; knows nothing about the player or HUD)
extends Area2D
signal collected(value: int)

func _ready() -> void:
    body_entered.connect(_on_body_entered)

func _on_body_entered(body: Node2D) -> void:
    if body.is_in_group("player") and not is_queued_for_deletion():
        collected.emit(10)
        queue_free()
```

```gdscript
# level.gd (the parent wires coins to game state)
func _ready() -> void:
    for coin in get_tree().get_nodes_in_group("coins"):
        coin.collected.connect(_on_coin_collected)

func _on_coin_collected(value: int) -> void:
    GameState.add_score(value)
```

### 2. One-shot and bound arguments

```gdscript
func _ready() -> void:
    $Door.opened.connect(_on_door_opened, CONNECT_ONE_SHOT)   # auto-disconnects
    # bind() appends its arguments after the signal's own arguments.
    $RedButton.pressed.connect(_on_button.bind("red"))

func _on_button(color: String) -> void:
    print("Pressed the %s button" % color)
```

### 3. Groups: broadcast to many nodes

```gdscript
func pause_all_enemies() -> void:
    get_tree().call_group("enemies", "set_paused", true)   # skips nodes without the method
```

### 4. Headless check for exactly one signal connection

```gdscript
# res://tests/test_signals.gd
extends SceneTree

func _initialize() -> void:
    var level: Node = load("res://level.tscn").instantiate()
    root.add_child(level)                          # parent _ready() connects the coins
    await process_frame
    var coin: Node = get_first_node_in_group("coins")
    var failed := 0
    if coin == null or coin.get_signal_connection_list("collected").size() != 1:
        failed += 1
        push_error("coin.collected should have exactly one connection")
    print("Results: %d failed" % failed)
    quit(1 if failed > 0 else 0)
```

Run it with `godot --headless --path . --script res://tests/test_signals.gd` and read the
exit code. To check the handler's effect, emit the signal in the test and assert on the
state it should change.

## Gotchas

- **3.x connect signature is gone.** `connect("died", self, "_on_died")` →
  `died.connect(_on_died)`. `Object.connect("died", Callable(self, "_on_died"))` still
  works; the method-name string form does not. Prefer `died.emit()` over
  `emit_signal("died")`: a misspelled signal name is then a parse error, not a runtime one.
- **Connecting the same method twice** prints "Signal '...' is already connected to given
  callable" and keeps one connection. A new lambda each time is a *different* Callable, so
  it stacks silently and the handler fires once per connect. Keep the lambda in a variable,
  or guard with `if not sig.is_connected(cb):`.
- **A lambda outlives the nodes it captures.** Godot removes a connection when the emitter
  or the Callable's owner is freed, but a lambda belongs to the script that created it; one
  that captures a node freed later keeps firing and errors. Connect listener methods, or
  disconnect stored lambdas yourself.
- **Argument mismatch fails at emit time.** `emit()` does not validate arguments against
  the `signal` declaration; a handler with a different count logs "Error calling from
  signal ... Method expected N argument(s)". Declare typed params and emit exactly those.
- **Groups are global to the SceneTree**, not per scene. Two levels using the same group
  name share membership; namespace names if that matters.
- **`call_group` silently ignores nodes lacking the method**, so a typo fails quietly.
  Prefer a typed signal when the contract matters.
- **A `[connection]` to a method that doesn't exist fails silently**: the scene loads, the
  connection is made and emitting prints no error, so neither a path check nor a smoke run
  sees it. Check each `method=` against a `func` in the `to` node's script, or assert in a
  headless test that no node in the instanced scene has a dead incoming connection: for
  each `n` in `[scene] + scene.find_children("*", "", true, false)`, count every `c` in
  `n.get_incoming_connections()` where `not c.callable.is_valid()`.
- **Handlers that change the tree during physics** ("flushing queries" errors) → connect
  with `CONNECT_DEFERRED` or `call_deferred` the change.

## References

- Read `references/signal-patterns.md` when you need every connection flag, `unbind()`,
  awaiting a signal with a timeout, safe disconnection and lambda lifetime, the full
  groups API, an autoload event bus, or a signals-vs-direct-calls decision.

## Related skills

- `godot-gdscript` for signal and `await` syntax.
- `godot-nodes-scenes` for autoloads used as global event buses.
- `godot-gdscript-headless-testing` to keep Pattern 4 in CI.
- `game-ai` for state machines that drive and consume these events.

## Version notes

Last verified: 2026-12-16 against Godot 4.8-stable: its GDScript snippets were compile-checked on a 4.8 headless binary,
with errors only for names your project supplies, the timeout helper included, and the
messages below match the 4.8 source.

- Variadic rest parameters (`..._args`), used by the reference's timeout helper, exist
  since GDScript 4.5.
- The "already connected" and "Method expected N argument(s)" messages match 4.8's
  `object.cpp` and `variant.cpp`.

Sources: [object.cpp @ 4.8-stable](https://github.com/godotengine/godot/blob/4.8-stable/core/object/object.cpp),
[variant.cpp @ 4.8-stable](https://github.com/godotengine/godot/blob/4.8-stable/core/variant/variant.cpp),
[Signal @ 4.8-stable](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/Signal.xml),
[Using signals](https://docs.godotengine.org/en/stable/getting_started/step_by_step/signals.html).
