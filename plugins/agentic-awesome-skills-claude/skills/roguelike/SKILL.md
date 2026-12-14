---
name: "roguelike"
description: "Designs run-based roguelikes and roguelites in any engine: run structure, permadeath, meta-progression, seeded and daily runs, turn order and symmetric field of view."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/roguelike/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Roguelike

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/roguelike/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/roguelike). Match the project’s engine version. Test the smallest playable case before integrating.

Owns the run: what a run contains, what survives death, how turns and seeds work, and what a
generated floor must guarantee. The generators come from `procedural-gen`; this skill decides
what they must produce and checks it.

## When to use

- A game where each run starts fresh, death ends it, and content is regenerated: a
  traditional turn-based grid roguelike or a real-time roguelite.
- Deciding permadeath versus meta-progression, run length and act structure, seeds and daily
  runs, turn scheduling, or FOV.

**When not to use:** the algorithm that carves rooms or caves, noise, WFC or loot-table rolling
(`procedural-gen`); deckbuilders such as Slay the Spire or Balatro, even roguelike ones
(`card-game`); persistent-character RPGs (`rpg`). For a real-time roguelite also load the
action genre skill (`platformer`, `fps-shooter`) for moment-to-moment control.

## Workflow

1. **Settle the type with the user.** Traditional (turn-based, grid, strict permadeath, runs
   of hours, knowledge is the progression) or roguelite (real-time or turn-based, runs of
   20-60 minutes, some power or options persist). The Berlin Interpretation (RogueBasin, 2008)
   lists the traditional traits; use it as a vocabulary, not a checklist.
2. **Lay out the run.** 3-4 acts or biomes, each ending in a boss or gate, with a choice
   between paths or rewards at least every few minutes. Plan a first death around 5-15
   minutes in for a new player, and make the death screen show the seed, depth, cause and
   what was unlocked.
3. **Split state** into run state (wiped on death) and profile state (kept). Decide strict
   permadeath (delete the run save on load) or checkpointed runs, and write the rule down.
4. **Seed everything** from one run seed with per-floor, per-purpose sub-seeds (refs §2).
5. **Turn order** (turn-based games): energy scheduler (Pattern 1) with a few discrete speeds.
6. **Generate floors with `procedural-gen`,** then gate each floor with the acceptance checks
   (refs §1) and the spawn budget (refs §4).
7. **Check it.** Write and run these as tests in the project's runner and report the numbers:
   - same seed twice gives the same hash for floors 1 to N, even after playing floor 1
     differently between the two runs;
   - 500+ seeds per depth pass the acceptance checks, with the reject rate printed;
   - FOV symmetry on random maps (refs §3);
   - speeds 50/100/200 over 1,000 time units give turns in a 1:2:4 ratio;
   - dying deletes or invalidates the run save and leaves the profile file unchanged.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Design rules and numbers · Pattern 1: energy scheduler · Gotchas
