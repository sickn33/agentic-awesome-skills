# godot-2d-movement

## Patterns

### 1. Platformer controller

```gdscript
extends CharacterBody2D

@export var speed := 200.0
@export var jump_velocity := -400.0

func _physics_process(delta: float) -> void:
    if not is_on_floor():
        velocity += get_gravity() * delta   # project gravity plus any Area2D override

    if Input.is_action_just_pressed("jump") and is_on_floor():
        velocity.y = jump_velocity

    var dir := Input.get_axis("move_left", "move_right")
    if dir != 0.0:
        velocity.x = dir * speed
    else:
        velocity.x = move_toward(velocity.x, 0.0, speed)   # stops within one tick

    move_and_slide()
```

For a tunable fall speed that ignores the project setting, replace `get_gravity()` with an
exported `Vector2(0, gravity)`. For weight, ramp with `move_toward(velocity.x, dir * speed,
accel * delta)`; the reference has the full version.

### 2. Top-down 8-direction movement

```gdscript
extends CharacterBody2D

@export var speed := 220.0

func _ready() -> void:
    motion_mode = CharacterBody2D.MOTION_MODE_FLOATING

func _physics_process(_delta: float) -> void:
    # get_vector applies the action deadzones and caps the length at 1.
    velocity = Input.get_vector("move_left", "move_right", "move_up", "move_down") * speed
    move_and_slide()
```

### 3. React to what the body touched

```gdscript
func _physics_process(delta: float) -> void:
    # ... set velocity ...
    move_and_slide()
    for i in get_slide_collision_count():
        var other := get_slide_collision(i).get_collider()
        if other and other.is_in_group("enemies"):
            take_damage(1)
```

## Gotchas

- **The character crawls** → `velocity` was multiplied by `delta`. `move_and_slide()` already
  scales by the physics step; only `move_and_collide()` takes a per-frame motion.
- **`is_on_floor()` is always false** → the body is in `MOTION_MODE_FLOATING`, `up_direction`
  is not `Vector2.UP`, there is no collision shape, the floor's layer is not in this body's
  mask, or `move_and_slide()` has not run yet this tick (it reports the last call).
- **It falls through the floor or teleports** → code moves it with `position +=` or
  `global_position =`, which skips collision. Move through `velocity` only; teleport only for
  respawns.
- **Motion jitters or depends on frame rate** → movement runs in `_process()`. Use
  `_physics_process()`; for smooth visuals at high refresh rates turn on
  `physics/common/physics_interpolation` rather than moving the body in `_process()`.
- **A moving platform slides out from under the character** → it is a `StaticBody2D`, which
  reports no velocity when moved. Make it an `AnimatableBody2D`.
- **Sliding down slopes while idle** → keep `floor_stop_on_slope` on (default) and raise
  `floor_snap_length` (default 1 px) so the body sticks when walking downhill. Slopes steeper
  than `floor_max_angle` (default 45°) count as walls.
- **3.x code will not parse** → `move_and_slide(velocity, Vector2.UP)` is gone; set
  `velocity` and `up_direction` as properties and call `move_and_slide()` with no arguments.
- **`The InputMap action "jump" doesn't exist` in the log, and the character ignores input** →
  the action is missing from `project.godot`. The bundled test adds blank actions it cannot
  find and prints a `note:` line, so it can pass while the game fails; read the notes and fix
  the Input Map.

## References

- Read `references/controller-recipes.md` for one-way platforms (including the 4.7
  `one_way_collision_direction`), moving platforms, `move_and_collide()` bounces, acceleration
  ramps and the main `CharacterBody2D` properties.
- `assets/test_character_controller.gd` is the headless behaviour test used in step 6.

## Related skills

- `platformer`: coyote time, jump buffering, variable jump and jump feel on top of Pattern 1.
- `godot-physics`: collision layers and masks, areas, raycasts, rigid bodies, 3D characters.
- `physics-tuning`: engine-neutral tunnelling and jitter diagnosis.
- `godot-animation`: driving sprites and state machines from `velocity` and floor state.
- `camera-systems`: a follow camera for this character.
- `godot-gdscript-headless-testing`: running the controller test in CI.

## Version notes

[Godot 4.8 migration](https://docs.godotengine.org/en/4.8/tutorials/migrating/upgrading_to_godot_4.8.html)

New projects ignore gamepad input when unfocused by default.
Check `input_devices/joypads/ignore_joypad_on_unfocused_application` and retry with the
game window focused before changing controller code.

Last verified: 2026-12-16 on Godot 4.8-stable: the controller patterns and
`assets/test_character_controller.gd` pass the repo's headless tests, its GDScript snippets
were compile-checked on a 4.8 headless binary, with errors only for names your project supplies, and the notes below
match the 4.8 class reference.

- `CollisionShape2D`/`CollisionPolygon2D.one_way_collision_direction` is new in 4.7 (default
  `Vector2(0, 1)`); earlier versions always block from the shape's local up side.
- `get_gravity()` on physics bodies exists since 4.3.
- Sources: [Godot releases](https://github.com/godotengine/godot/releases),
  [CharacterBody2D](https://docs.godotengine.org/en/stable/classes/class_characterbody2d.html),
  [Using CharacterBody2D](https://docs.godotengine.org/en/stable/tutorials/physics/using_character_body_2d.html).
