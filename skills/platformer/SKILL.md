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

The Python tools below live in the pinned upstream repository. Review them before use. If they are unavailable, report the checks left open.

1. **Read the controller first.** Find where velocity is integrated and at what rate: Godot
   `_physics_process` (60 Hz default), Unity `FixedUpdate` (0.02 s = 50 Hz default), Phaser
   Arcade (`fixedStep` on by default). Note the tile size, the y direction and the current
   constants. Ask which game the feel should resemble if the user has not said; "Mario-like"
   (momentum, heavy fall) and "Celeste-like" (instant, precise) need different targets.
2. **Pick targets** from the table below, in tiles and seconds.
3. **Derive the constants** with the calculator (path relative to the upstream skill folder):
   `python3 scripts/jump_tuner.py --height 3.5 --apex-time 0.35 --tile 16 --tick 60
   --run-speed 8`. It prints rise and fall gravity and launch velocity, simulates the jump at
   the project's tick, and warns about apex error from the integrator, grace windows that lose
   a tick, tap-hop ratio and tunnelling. Add `--json` for machine-readable output.
4. **Test one assist at a time** (Pattern 1). Buffer a jump pressed just before landing,
   add coyote time for a late takeoff, or try corner correction for a clipped ceiling.
   Replay the same input on the fixed tick before adding another assist.
5. **Size the level to the measured reach.** Critical-path platforms sit at least half a
   tile below the reached apex and gaps at least one tile shorter than the gap reach the tool
   prints. Optional routes may use the full reach.
6. **Check it.** Add a debug switch that writes `t,y` for every physics tick of one jump
   (start on the tick the jump fires) to a CSV, run the scene (headless where the engine
   allows: `godot --headless`), then run `python3 scripts/jump_tuner.py <same targets> --log
   jump.csv`. Exit 1 means the measured apex height or time to apex is off by more than 5%.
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
