# godot-nodes-scenes

## Patterns

### 1. Instance a scene at runtime

```gdscript
extends Node2D

const BULLET := preload("res://bullet.tscn")   # preload: loaded at compile time

func shoot(at: Vector2, dir: Vector2) -> void:
    var bullet := BULLET.instantiate()         # create an instance of the scene
    # at is world-space; this Node2D will be the parent (same canvas, not top-level).
    bullet.position = to_local(at)             # correct even with a transformed spawner
    bullet.direction = dir                      # set exported/public state
    add_child(bullet)                           # _ready() sees the configured initial state
```

### 2. Safe node access: $, get_node_or_null, and unique names

```gdscript
@onready var label: Label = $UI/Label            # $ is sugar for get_node("UI/Label")
@onready var health_bar: ProgressBar = %HealthBar # independent of its path in this scene

func update() -> void:
    var optional := get_node_or_null("Maybe/Missing")  # returns null instead of erroring
    if optional:
        optional.queue_free()
```

### 3. An autoload singleton (global game state)

```gdscript
# res://autoload/game_state.gd, registered under [autoload] as GameState.
extends Node

signal score_changed(value: int)
var score := 0

func add_score(points: int) -> void:
    score += points
    score_changed.emit(score)         # any scene can: GameState.score_changed.connect(...)
```

### 4. Change the running scene

```gdscript
func go_to_level_2() -> void:
    get_tree().change_scene_to_file("res://levels/level_2.tscn")   # deferred, see Gotchas
    # Or with a preloaded PackedScene: get_tree().change_scene_to_packed(LEVEL_2)
```

## Gotchas

- **`$Path` / `get_node()` return `null` or error** when the path is wrong or the node
  isn't in the tree yet. Use `@onready`, check the path against the `.tscn` (`parent=`
  attributes spell it out), or `get_node_or_null()` for optional nodes. `print_tree_pretty()`
  dumps the live tree when the file and runtime disagree.
- **Moving a node breaks `$Path`.** `%Name` survives moves within the same scene/owner,
  but renaming the node still breaks `%Name` references.
- **`free()` mid-frame can crash** code still using the node. Prefer `queue_free()` (end of
  frame) and check `is_instance_valid(node)`.
- **`add_child()` can run the child's `_ready()` before returning.** Supply initial state
  first, without touching its `@onready` vars. A parentless `global_position` assignment
  acts as local position; use the future parent's `to_local()` for world input.
- **Autoload order matters**: autoloads are added to the root in list order, then the main
  scene, and all of them enter the tree together; only `_ready()` then runs in that order.
  In an autoload's `_ready()`, later autoloads and the main scene are already in the tree
  (`get_tree().current_scene` is set) but have not run `_ready()`, so their `@onready` vars
  are not assigned yet. Defer work that needs them (`call_deferred()` or
  `await get_tree().process_frame`).
- **`instance()` was renamed** to `instantiate()` in Godot 4. `preload` needs a constant
  path; `load` takes a variable one.
- **`change_scene_to_file()` is deferred, and the old scene leaves the tree at once.** The
  outgoing scene is removed immediately (its `get_tree()` returns `null`, and
  `get_tree().current_scene` is `null`), then freed at the end of the frame while the new
  scene is added. Code after the call must not touch `get_tree()` from the old scene. Act
  on the new scene from its own `_ready()`, or from an autoload with
  `await get_tree().scene_changed`. `change_scene_to_node(node)` swaps in a node you have
  already instanced and configured.
- **Files moved outside the editor break references.** Move the `.uid` sidecar (scripts,
  shaders) and `.import` file with their source, then run the checker; Godot finds a
  resource by uid first, so a stale `path=` alone is only a warning.

## References

- Read [`references/tree-and-instancing.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-nodes-scenes/references/tree-and-instancing.md) when saving a scene built in code (`owner`),
  using scene inheritance, choosing between groups, unique names and autoloads, or
  deferring tree changes during physics callbacks.
- [`scripts/check_godot_project.py`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-nodes-scenes/scripts/check_godot_project.py): run it (step 7) after any file move, rename or new
  scene; `--help` lists every check and the exit codes.

## Related skills

- `godot-gdscript` for language, lifecycle and `@onready`.
- `godot-signals-groups` to decouple instanced scenes from their spawner.
- `godot-resources` to share data between instances without duplicating it.
- `godot-gdscript-headless-testing` to turn the smoke run into a CI test.
- `save-systems` to persist scene/game state across runs.

## Version notes

Last verified: 2026-11-30 against Godot 4.7.2-stable (released 2026-08-18), the current
stable release.

- `SceneTree.scene_changed` exists since 4.5; `change_scene_to_node()` since 4.6.
- `.uid` sidecar files for scripts and shaders since 4.4.
- `--scene`, `--fixed-fps`, `--quit-after` and `--import` are listed in the 4.7.2 CLI.

Sources: [Godot releases](https://github.com/godotengine/godot/releases),
[main.cpp @ 4.7.2-stable](https://github.com/godotengine/godot/blob/4.7.2-stable/main/main.cpp),
[SceneTree class reference @ 4.7.2-stable](https://github.com/godotengine/godot/blob/4.7.2-stable/doc/classes/SceneTree.xml),
[Singletons (Autoload)](https://docs.godotengine.org/en/stable/tutorials/scripting/singletons_autoload.html).
