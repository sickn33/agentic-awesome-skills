---
name: "rpg"
description: "Designs RPG progression and combat numbers in any engine: stats with a modifier stack, XP curves, damage formulas, items and equipment (slots, rarity, affixes) and quests."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/rpg/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# RPG

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/rpg/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/rpg). Match the project’s engine version. Test the smallest playable case before integrating.

Owns the numbers that make a character grow: stats, levels, damage, items and quests. Design by
target outcomes (minutes per level, hits to kill), then derive formulas and tables from them,
and check the tables with a script before anyone plays.

Works with any engine, including custom ones: bind the data shapes below to the project's
content format and save interface after reading its existing items and stats.

## When to use

- Character progression, combat math, item and equipment systems, loot rarity, quest tracking.
- Symptoms: buff or gear removal leaves the wrong stats, defense stacking makes enemies
  immune, damage numbers explode late, players out-level content, loot is all "+1%".

**When not to use:** gathering, crafting recipes, stack limits, weight and spoilage
(`survival-crafting`); conversation trees and barks (`dialogue-systems`); save file format and
migration (`save-systems`); permadeath runs (`roguelike`).

## Workflow

1. **Read what exists:** stat names, item data, enemy tables, the content format (resources,
   ScriptableObjects, JSON). Keep the project's names.
2. **Set pacing targets** and get the user to confirm them: level cap, total hours to cap,
   and minutes per level at a few points. Starting point: about 3-5 minutes per level for the
   first five levels, rising to 30-60 minutes near the cap.
3. **Derive the XP table** from those minutes: `xp_to_next(L) = expected_xp_per_minute(L) *
   minutes_for_level(L)`, where XP per minute comes from the enemies and quests at that
   level. A bare formula such as `100 * L^2` is a fine first fill, but tune against minutes.
4. **Pick one damage family** (below) and set hit targets at equal level: a normal enemy dies
   in 2-4 player hits, the player survives 5-8 normal hits, a boss takes 25-60 hits.
5. **Build stats as base plus a modifier stack** (Pattern 1); items push modifiers.
6. **Define item rarity and affixes** with item level tied to the source's level.
7. **Check it.** Write a balance script or test that prints one row per level (player HP,
   damage, hits to kill a same-level enemy, hits to survive, minutes to next level) and fails
   when a row leaves the targets. Add a test that equips and unequips every item and asserts
   derived stats return exactly to their old values. Run both and report the table's outliers.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Formulas that hold up · Pattern 1: base stats plus a modifier stack · Gotchas
