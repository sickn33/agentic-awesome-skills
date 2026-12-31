---
name: "game-feel"
description: "Adds engine-neutral juice to a working mechanic: trauma-based screen shake, hit-stop, eased tweens, squash and stretch, and knockback."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/disciplines/game-feel/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Game feel (juice)

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/disciplines/game-feel/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/disciplines/game-feel). Match the project’s engine version. Test the smallest playable case before integrating.

Make a working action feel as good as it plays. A footfall sound, a moment of stillness
or a small puff of dust can tell the player exactly when they landed. Keep visual changes
off collision bodies. Hit-stop changes simulation time, so test input and timers too.

## When to use

- A hit, jump, landing, dash, pickup, death or button press works but feels weak.
- Adding or tuning shake, hit-stop, easing, squash and stretch, flash, knockback, number pops.
- Deciding how much juice is enough, and adding reduce-shake and reduce-flash options.

**Not this skill:** jump controller math (`platformer`), generic input buffering and rebinding
(`input-systems`), camera follow, deadzones and look-ahead (`camera-systems`, which exposes the
offset this skill writes), mixing and ducking (`audio-design`), shader dissolves
(`shader-programming`), tween and particle node APIs (`godot-animation`, `unity-animation`).

## Workflow

1. **Find the event.** Try the interaction with effects off. Does the input register
   on time? Can the player tell whether it worked? Hook a real state change such as `hit`,
   `landed` or `picked_up`. If the mechanic emits none, add a signal or C# event first
   instead of polling. If prediction or rollback replays it, suppress duplicate cues.
2. **Give each event a tier** (table below) and fire that tier's bundle from one
   `feedback(tier, pos)` call, so the whole game stays proportional. Start with 2-3
   channels and add one at a time until the event reads. A tiny change in pose can do more
   for a jump than a camera shake. Save hit-stop and strong shake for the medium and large tiers.
3. **Ease everything that moves.** Overshoot (`back`) for pops, ease-out for settling,
   ease-in only for anticipation. Keep direct control responsive. During a freeze, shake
   decay and UI tweens run on real time. The frozen pose does not.
4. **Ship accessibility toggles**: shake strength 0-100 %, reduce flashing and reduce camera
   motion ([recipes](references/feedback-recipes.md)). With all three reduced, and with
   sound muted, the outcome must still read.
5. **Verify headless, then by eye.** Fire the event twice 30 ms apart. Assert that time
   scale is back to its pre-hit value (1.0 in normal play) once the longer stop ends,
   trauma reaches 0 within `1 / decay` real seconds even at time scale 0, and every scale
   tween ends at its rest value. Change scenes mid-effect and check the same values. Then
   ask the user to play and report whether the hit reads, whether anything feels nauseating
   and whether a late input during the freeze registers when play resumes.

## Tiers

| Tier | Trauma | Hit-stop | Particles | Extra | Example events |
|------|:------:|:--------:|:---------:|-------|----------------|
| small | 0.10-0.20 | none | 0-4 | tick SFX | footstep, coin, UI hover |
| medium | 0.30-0.50 | 0.04-0.06 s | 6-12 | flash | normal hit, landing, pickup |
| large | 0.70-1.00 | 0.10-0.15 s | 20-40 | flash, zoom, number | crit, boss hit, death, explosion |

## Patterns

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.
