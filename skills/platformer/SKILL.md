---
name: "platformer"
description: "Designs 2D platformers in any engine: jump feel (coyote time, jump buffering, variable height, fall gravity, corner correction), wall jumps, hazards, checkpoints and one-way platforms."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/genres/platformer/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/LICENSE"
---

# Platformer

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/genres/platformer/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/genres/platformer). Match the project’s engine version. Test the smallest playable case before integrating.

Owns how the jump feels and how levels are built around it. Numbers are engine-neutral, in
tiles and seconds, so they survive a change of tile size or engine. The engine's movement skill
supplies the body API (`godot-2d-movement`, `unity-physics`, `phaser-arcade-physics`).

## When to use

- Building a side-view game whose core verb is jumping between surfaces.
- Fixing feel: "floaty", "heavy", "the jump didn't register", "I fell off and couldn't jump",
  "I bonk on corners", short hops that are too tall or too short.

**When not to use:** top-down movement without gravity (engine movement skill), 3D traversal
(`fps-shooter` or the engine 3D skill), grid or turn-based movement (`roguelike`, `puzzle`).

## Workflow

1. **Read the controller first.** Find where velocity is integrated and at what rate: Godot
   `_physics_process` (60 Hz default), Unity `FixedUpdate` (0.02 s = 50 Hz default), Phaser
   Arcade (`fixedStep` on by default). Note the tile size, the y direction and the current
   constants. Ask which game the feel should resemble if the user has not said; "Mario-like"
   (momentum, heavy fall) and "Celeste-like" (instant, precise) need different targets.
2. **Pick targets** from the table below, in tiles and seconds.
3. **Derive the constants.** With positive height H and time to apex T, start with constant rise gravity `2H/T²` and launch speed `2H/T`. At 3.5 tiles and 0.35 s that gives 57.14 tiles/s² and 20 tiles/s upward. Multiply by pixels per tile for pixel units. Start fall gravity at 1.8 times rise gravity. Measure the baseline at the project tick with apex hang disabled.
4. **Test one assist at a time** (Pattern 1). Buffer a jump pressed just before landing,
   add coyote time for a late takeoff, or try corner correction for a clipped ceiling.
   Replay the same input on the fixed tick before adding another assist.
5. **Size the level to the measured reach.** Critical-path platforms sit at least half a
   tile below the reached apex and gaps at least one tile shorter than measured horizontal reach. Optional routes may use the full reach.
6. **Check it.** In a local test scene record time and position just before takeoff and after every physics step until landing. Measure the maximum vertical displacement above takeoff and elapsed time to its first occurrence. Flag deviations over 5% from either target and retest after tuning.
   Then script these edge cases as tests and report what each one did: press 1 tick before
   landing, press before landing and release on the landing tick (must match an earlier release),
   press N ticks after walking off a ledge (N = coyote ticks, then N + 1), tap versus hold, and
   jump into a ceiling corner 2 px off the edge.

Introduce a dash over a shallow dip with a route back up. Then combine the dash with
a jump across a wider gap. Measure the reach from rest and with a run-up. Miss the
dash deliberately and verify that the player can recover without restarting.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Feel targets · Pattern 1: the feel core · Engine pointers
