---
name: "survival-crafting"
description: "Designs survival-crafting loops in any engine: gathering, recipes and tech trees, carry weight, spoilage, hunger and temperature, and base building."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/survival-crafting/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Survival crafting

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/survival-crafting/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/survival-crafting). Match the project’s engine version. Test the smallest playable case before integrating.

Owns the gather, craft, build and survive loop and the pressure systems around it: needs,
scarcity, logistics and escalating threats. Each tier of tools must open the next tier of
resources; when that ladder breaks, the game turns into chores.

## When to use

- The player gathers resources, crafts tools and structures, manages needs and builds a base
  against rising threats: survival sandbox, crafting game, colony or base builder.
- Tuning needs, recipes, carry limits, spoilage, building rules or raid pacing.

**When not to use:** weapon and armour stat systems, rarity and affixes (`rpg`); world and
biome generation (`procedural-gen`); save file format and migration (`save-systems`).

## Workflow

1. **Choose the needs model with the user** (it sets the tone):
   - *Attrition:* an empty bar causes damage. Minecraft: 20 hunger points; at 0 the player loses
     1 HP every 4 s, stopping at 10 HP on Easy and 1 HP on Normal, and it can kill on Hard.
   - *Buff:* food raises maximums instead. Valheim: up to 3 different foods at once, each
     adding max health and stamina for about 10-50 minutes; nobody starves. Better for
     co-op and building-focused games.
2. **Set the clock.** Pick day length (Minecraft: 20 minutes, 10 of them full day) and size
   needs to it: a full hunger bar lasts about 1-2 days of normal activity, thirst drains about
   1.5-2x faster than hunger, warnings appear at 25-30%, and activity (sprint, cold, carrying
   weight) speeds the drain.
3. **Draw the progression ladder** as a graph: resource tier → tool → new node type → station
   → next resource tier. Each step needs one new trip outward from the base.
4. **Define recipes as data** with a station and tech requirement (Pattern 1), and choose how
   they are discovered: show a recipe once the player has picked up one of its ingredients, so
   the menu teaches the next goal without a wiki.
5. **Set logistics limits:** slots with stack sizes (Minecraft stacks most items to 64), or
   weight (Valheim starts at 300). Storage and crafting from nearby chests relieve them at base.
6. **Pace threats by progress** (bosses killed, tech tier, base size), not by wall-clock time
   alone, and telegraph big raids at least a day ahead.
7. **Check it.** Write and run these as tests and report the results:
   - every craftable item is reachable from the starting resources through the recipe and tech
     graph, and no recipe needs its own output (or a later tier) to be made;
   - crafting with a full inventory either fits the output or changes nothing;
   - simulated needs: minutes from full to warning and to empty at idle and at sprint, printed
     against the day length;
   - spoilage moves food through each freshness tier at the expected time;
   - save, change one chunk and a container, reload: the change and the contents survive.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Spoilage · Pattern 1: atomic crafting · Gotchas
