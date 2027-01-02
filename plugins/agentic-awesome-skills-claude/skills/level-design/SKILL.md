---
name: "level-design"
description: "Engine-neutral level design with Godot checks: player metrics from the real controller, key and ability gating with a soft-lock check, and pacing."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/disciplines/level-design/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Level design

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/disciplines/level-design/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/disciplines/level-design). Match the project’s engine version. Test the smallest playable case before integrating.

A level is a sequence of intended experiences delivered through space. The order that works:
measure the character, block out with primitives, check reachability and pacing, get playtest
reports, then dress. This skill is engine-neutral with Godot 4.7 checks. Painting the grid is
`godot-tilemap` or `unity-tilemap-2d`; generating layouts is `procedural-gen`.

## When to use

- Planning a level's structure: critical path, optional branches, gating order, encounters, and
  where a mechanic is taught versus tested.
- Building a blockout and checking that every required jump and gate is possible.
- Reviewing a level that confuses, bores or soft-locks players.

**Not this skill:** layout generators and dungeon algorithms (`procedural-gen`), jump and
movement tuning (`platformer`, the engine movement skill), enemy behaviour in the space
(`game-ai`), camera framing (`camera-systems`).

## Core workflow

1. **Measure the metrics from the game, not from memory.** Read the movement constants from the
   player script, then run the jump measurement (Pattern 1) to get the real apex, reach and
   airtime. Size every gap, ledge and corridor in those units.
2. **Block out the whole level** with untextured primitives at true scale: Godot `CSGBox3D` and
   friends with `use_collision` on, Unity ProBuilder (`com.unity.probuilder`), Unreal Modeling
   Mode, or a plain grey tileset in 2D. CSG is for prototyping only; bake it with
   `bake_static_mesh()` and `bake_collision_shape()` before shipping. Bake from
   a `call_deferred()`: in the frame CSG is added or edited, the mesh is still `null` or stale.
3. **Write the room graph** (rooms, exits, what each exit needs, what each room grants) and the
   beat list next to the level. Both are small data files the checks below read.
4. **Lay the critical path, then the golden path** (the route most players will take), then
   optional branches that rejoin it.
5. **Pace and teach.** Intensity rises in a sawtooth with a rest before each spike. Each
   mechanic appears first where failure is cheap, then under pressure.
6. **Gate with intent** using keys, abilities and one-way drops. Guide with light, leading
   lines and landmarks rather than walls.
7. **Run the checks** (see "Check it"), play the route and fix the blockout.
8. **Dress last**, and re-run the checks after any geometry change.

## Patterns

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.
