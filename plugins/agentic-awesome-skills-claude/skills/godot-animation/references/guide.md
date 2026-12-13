# godot-animation

## Patterns

### 1. Play a clip and continue when it ends

```gdscript
@onready var anim: AnimationPlayer = $AnimationPlayer

func attack() -> void:
    anim.play("attack")                 # must not loop, or the signal never comes
    await anim.animation_finished
    anim.play("idle")
```

### 2. State machine: travel between states

```gdscript
@onready var tree: AnimationTree = $AnimationTree
@onready var playback: AnimationNodeStateMachinePlayback = tree.get("parameters/playback")

func _physics_process(_delta: float) -> void:
    var moving := velocity.length() > 5.0
    playback.travel(&"run" if moving else &"idle")   # follows the graph's transitions
```

`travel()` walks the shortest path of enabled transitions; `start(&"state")` jumps there at
once. Calling `travel()` every tick with the state it is already in does not restart it.

### 3. Blend space: blend run direction by a 2D parameter

```gdscript
# tree.tree_root is an AnimationNodeBlendSpace2D with idle/run points placed in it.
func update_locomotion(input_dir: Vector2) -> void:
    tree.set("parameters/blend_position", input_dir)
# If the blend space is instead a child named "Move" in a blend tree/state machine,
# its parameter is "parameters/Move/blend_position".
```

### 4. Tween: pop a UI element in

```gdscript
func pop_in(node: Control) -> void:
    node.pivot_offset_ratio = Vector2(0.5, 0.5)       # scale from the centre, even after resizes
    node.scale = Vector2.ZERO
    node.modulate.a = 0.0
    var tw := create_tween().set_parallel(true)
    tw.tween_property(node, "scale", Vector2.ONE, 0.2) \
        .set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
    tw.tween_property(node, "modulate:a", 1.0, 0.2)   # sub-property via ":"
```

## Gotchas

- **Nothing animates and `travel()` does nothing** → `AnimationTree.active` is false or
  `anim_player` is empty or points at the wrong node.
- **`await anim.animation_finished` never returns** → the clip loops; looping clips do not
  emit it. Await a non-looping clip, or use a Call Method key at the end of the loop.
- **`play("run")` does not restart the clip** → playing the clip that is already playing
  continues from the current position. Call `stop()` first or `seek(0.0, true)` to restart.
- **The tree and code fight** → while an `AnimationTree` is active, `AnimationPlayer.play()`
  on the same clips is overridden. Change states through the tree.
- **Wrong parameter path** → root parameters start at `parameters/`
  (`parameters/playback`, `parameters/blend_position`); a named child adds its name
  (`parameters/Move/blend_position`). The tree's Inspector lists them under Parameters.
- **`Tween (bound to ...): started with no Tweeners`** → `create_tween()` was called and
  nothing was added that frame, often in a branch that returns early. Create the tween right
  before adding steps.
- **`Infinite loop detected` and the tween dies** → `set_loops()` (0 = forever) on a tween
  whose steps take no time, such as only `tween_callback()`. Add a `tween_interval()`.
- **A tween stalls** → `node.create_tween()` pauses while that node is outside the tree and
  dies when it is freed; `get_tree().create_tween()` is unbound. Tweens are one-shot: create
  a new one for each animation and `kill()` the old one so two do not fight.
- **Scale or rotation tween on a `Container` child snaps back** → containers reset child
  transforms. In 4.7+ set `offset_transform_enabled = true` and tween
  `offset_transform_scale`/`_rotation`/`_position`, which are visual only.
- **Tweening `modulate` overwrites the other channels** → tween `"modulate:a"` instead.
- **3.x code** → there is no `Tween` node and no `yield`; use `create_tween()` and
  `await anim.animation_finished`.

## References

- Read [`references/animation-tree-and-tween.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-animation/references/animation-tree-and-tween.md) for transitions and advance conditions, root
  motion, one-shot and blend-tree nodes, Call Method tracks, `SpriteFrames`, and the full
  Tween API including the 4.7 `tween_await()`.
- [`assets/test_animation_states.gd`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-animation/assets/test_animation_states.gd) is the headless test used in step 5.

## Related skills

- `godot-2d-movement`: the velocity and floor state that choose animations.
- `game-feel`: which easing, squash and timing to use.
- `godot-ui-control`: the UI that tweens animate.
- `godot-3d-essentials`: 3D character scenes driven by AnimationTree.
- `godot-gdscript-headless-testing`: running the animation test in CI.

## Version notes

Last verified: 2026-11-30 against the Godot 4.7.2 class reference and a 4.7.2 headless run.

- Godot 4.7.2 (August 2026) is the current stable release; 4.8 is at release candidate
  (RC 1, 2026-11-27).
- New in 4.7: `Tween.tween_await()` with `AwaitTweener.set_timeout()`, and the Control
  `offset_transform_*` properties.
- `Control.pivot_offset_ratio` (Pattern 4) exists since 4.6; before that, set
  `pivot_offset = size / 2` after layout.
- Sources: [Godot releases](https://github.com/godotengine/godot/releases),
  [Godot 4.7 release page](https://godotengine.org/releases/4.7),
  [AnimationTree](https://docs.godotengine.org/en/stable/classes/class_animationtree.html),
  [Tween](https://docs.godotengine.org/en/stable/classes/class_tween.html).
