---
name: "godot-2d-movement"
description: "Godot 4.8 CharacterBody2D movement in GDScript: platformer run and jump, top-down 8-direction motion, slopes and one-way platforms, with landing checks."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-2d-movement/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Godot 2D Movement (4.x)

## When to Use

Godot 4.8 CharacterBody2D movement in GDScript: platformer run and jump, top-down 8-direction motion, slopes and one-way platforms, with landing checks. Use when a 2D controller will not move, falls through the floor or is_on_floor() is always false. Not for coyote time and jump feel (`platformer`), RigidBody2D, raycasts or 3D (`godot-physics`) or tile levels (`godot-tilemap`).

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-2d-movement/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-2d-movement). Match the project’s engine version. Test the smallest playable case before integrating.

Write `CharacterBody2D` controllers that land, run, jump and slide the way the engine expects,
then prove it with a headless test. Targets **Godot 4.8**; check `config/features` in
`project.godot` and keep an older project on its own version.

## Workflow

1. **Read the scene first.** Open the player `.tscn`: the root should be a `CharacterBody2D`
   with a `CollisionShape2D`/`CollisionPolygon2D` child, and the action names the script uses
   must exist under `[input]` in `project.godot`.
2. **Pick the motion mode.** Platformers keep the default `MOTION_MODE_GROUNDED`; top-down
   games set `MOTION_MODE_FLOATING`, which has no floor or ceiling: every collision counts as
   a wall (`is_on_wall()`, `get_wall_normal()`), and slides keep a constant speed.
3. **Set `velocity`, then call `move_and_slide()` once per `_physics_process()`.** It takes no
   arguments, applies the physics delta itself, and writes back the velocity after collisions.
4. **Read results after the call:** `is_on_floor()`, `is_on_wall()`, `get_wall_normal()`,
   `get_slide_collision(i)`. They describe the last `move_and_slide()`, not the current frame.
5. **Hand off feel.** Coyote time, jump buffering, variable jump height and apex tuning belong
   to `platformer`; this skill supplies the Godot hooks they read (`is_on_floor()`, `velocity`).
6. **Verify in a trusted local project** with the existing test scene or a disposable copy.
   - Confirm each action has a real input binding. Use a flat static floor and spawn the player above it.
   - Record the first grounded tick, press jump once and check for negative vertical velocity, loss of floor contact and a second landing within the test timeout. Hold right, release and check that motion stops within the configured braking interval.
   - In floating mode check each axis separately, diagonal speed and release without drift. Skip floor checks.
   - Use a reviewed project test harness for headless checks if available. Otherwise play the scene locally. Report untested behavior and leave subjective feel to playtesting.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.
