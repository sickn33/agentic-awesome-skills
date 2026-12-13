---
name: "visual-novel"
description: "Builds visual novels and choice-driven stories in Ren'Py or any engine: routes and endings, save-anywhere, backlog, skip-read-only and typewriter text."
risk: "critical"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/visual-novel/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Visual novel

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/visual-novel/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/visual-novel). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Match the project’s engine version. Test the smallest playable case before integrating.

Owns the shape of a branching story and the reading conveniences players expect. The script
runtime (Ren'Py, Ink, Yarn Spinner) does the stepping; this skill decides routes, flags,
saves and the reader-facing systems, and checks them.

## When to use

- The game is mostly reading text with character art, backgrounds and choices.
- Planning routes and endings, affection systems, save behaviour, backlog, skip and auto, or
  checking that every ending can be reached.

**When not to use:** NPC conversations inside another genre (`dialogue-systems`, with `rpg`
for quests); Ink or Yarn integration code (`dialogue-systems`); the text box and choice menu
widgets (`godot-ui-control`, `game-ui-ux`).

## Workflow

1. **Find the engine.** In Ren'Py (`game/*.rpy`), the engine already has save-anywhere,
   rollback, history, skip, auto-forward and text speed: restyle its screens and preferences,
   and spend the effort on routes and flags. Elsewhere, build those systems from refs §4-5.
2. **Draw the route map** before writing: common route, the lock-in point (often about a
   third of the way through), each route's endings, and a true ending gated on finishing
   others if wanted. Write the flags and the thresholds each ending needs next to it.
3. **Size the script.** Readers average roughly 200-250 words per minute, so 1,000 words is
   about 4-5 minutes; a 2-hour VN is about 25,000-30,000 words. Give a meaningful choice or
   reaction every 5-15 minutes of reading, and make at least one later line visibly react to
   each important choice.
4. **Track state** as booleans for one-off decisions and counters for affection. For each
   route, add up the maximum affection the choices can give and set the ending threshold
   below it, with some slack for missed choices.
5. **Saves resume the exact line** with all flags, and seen-text data lives in a persistent
   store shared by all saves (refs §4).
6. **Check it.** Run what applies and report the output:
   - Ren'Py: `./renpy.sh <project> lint --error-code` (exit 1 on lint errors), and
     `./renpy.sh <project> test` for scripted test cases (8.6.2 and later quit when they finish,
     exit 1 on a failure; older versions wait for input unless a `teardown` runs `exit`);
   - Ink: `inklecate -o story.json story.ink` (exit 1 on compile errors; for word counts run
     `inklecate -s story.ink` separately: it writes no JSON and exits 0 even on a broken story),
     then a breadth-first walk with inkjs: `Continue()` while `canContinue`, save
     `state.ToJson()` at each choice, `LoadJson()` and `ChooseChoiceIndex(i)` for each branch,
     and collect `currentTags` at each end. Tag ending lines (for example `# ending:
     alice_good`) and assert every planned ending appears. Cap the depth and dedupe states
     for big scripts;
   - any engine: save at a choice, quit, load, and confirm the same line and choices appear;
     enable skip on a fresh profile and confirm it stops at the first unseen line.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Reader systems · Pattern 1: typewriter reveal that does not jump · Gotchas
