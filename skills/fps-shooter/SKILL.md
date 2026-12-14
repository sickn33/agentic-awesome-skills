---
name: "fps-shooter"
description: "Designs first-person shooter combat in any engine: hitscan vs projectiles, time-to-kill, damage falloff, recoil patterns, ADS sensitivity and lag-compensated hits."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/fps-shooter/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# FPS shooter

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/fps-shooter/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/fps-shooter). Match the project’s engine version. Test the smallest playable case before integrating.

Owns how shooting works and feels: the shot model, the damage and TTK numbers, recoil and
spread, fire timing, aim scaling and how enemies fight back. The engine skills supply the
controller body, raycasts and networking.

## When to use

- First-person games whose core verb is aim and shoot; also third-person shooters for the
  shot model and numbers.
- Tuning TTK, recoil, spread, falloff, fire rate or aim feel, or fixing shots that miss.

**When not to use:** camera follow, orbit and look smoothing (`camera-systems`); juice
(`game-feel`); the raycast API (`godot-physics`, `unity-physics`, `unreal-cpp-gameplay`);
replication and prediction (engine multiplayer skill, `roblox-networking` on Roblox).

## Workflow

1. **Name the reference shooter** and its TTK band: fast (tactical; body kills in about
   0.3 s, one-shot headshots on rifles), mid (military; about 0.2-0.5 s), slow (arena and hero
   shooters; about 0.8 s and up, so tracking and movement matter).
2. **Write every weapon as data** (damage by range band, head and limb multipliers, fire
   rate, magazine, reload, spread, recoil pattern) and generate a TTK table per weapon against
   each target HP (Pattern 2). Tune the table, not individual numbers.
3. **Shot model:** hitscan from the camera for bullets; projectiles for rockets, grenades and
   anything the target should dodge. Third person: ray from the camera to find the aim point,
   then from the muzzle to that point so cover in front of the gun still blocks.
4. **Fire timing on a scheduled clock** (Pattern 1), not "if enough time passed".
5. **Aim scaling:** expose FOV and sensitivity; scale sensitivity when zoomed (below).
6. **Enemies (PvE):** a reaction delay before the first shot, telegraphed attacks and
   deliberate early misses (refs §7).
7. **Check it.** Write and run tests and report the numbers:
   - the TTK table for every weapon and HP value, flagging weapons outside the chosen band;
   - fire 10 s of full-auto at a simulated 30, 60 and 144 FPS; the round counts must match
     `fire_rate * 10` within 1;
   - a shot fired from inside the player's own collider at a wall 1 m away hits the wall;
   - a shot through a trigger volume (pickup, zone) still hits the target behind it;
   - ADS sensitivity: a mouse movement that turns X degrees at hip turns X * ratio when zoomed.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Numbers that matter · Pattern 1: fire rate that survives low FPS · Pattern 2: TTK table
