---
name: "card-game"
description: "Designs card games and deckbuilders in any engine: cards as data with one effect interpreter, deck zones, a trigger stack and seeded shuffles."
risk: "critical"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/card-game/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Card game

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/card-game/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/card-game). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Match the project’s engine version. Test the smallest playable case before integrating.

Owns the rules engine of a card game: zones, draw, costs, effect resolution, rewards and
balance math, including the run structure of a roguelike deckbuilder. Engine skills supply the
data assets and UI.

## When to use

- The core objects are cards moving between zones: deckbuilder, roguelike deckbuilder,
  TCG/CCG, solitaire, poker-hand scorer, card battler.
- Designing costs, draw, rewards, triggers, enemy intents or a scoring formula, or fixing
  cards that duplicate, vanish or resolve in the wrong order.

**When not to use:** grid dungeon runs (`roguelike`); board games with matching or pushing
rules (`puzzle`); an RPG with a small card minigame (start in `rpg`).

## Workflow

1. **Name the reference game and fix the frame.** Write the numbers down before any card:
   deck size, hand size, draw per turn, resource per turn, what happens to the hand at end of
   turn, copy limits. Reference frames are in the table below.
2. **Model zones and cards as data.** Every card instance has a unique id and lives in exactly
   one zone. Card text maps to a list of ops for one interpreter (Pattern 1).
3. **Pick the resolution model:** a stack (last in resolves first, for response-heavy TCGs) or
   a queue (first in first, simpler for PvE deckbuilders). Write the order for simultaneous
   triggers (active player first, then by timestamp).
4. **Write a power budget** for one resource and price every card against it (below).
5. **Build the reward loop** (deckbuilders): after each fight offer 3 cards, pick 1 or skip,
   with rarity weighted by act; give removal at shops or events.
6. **Check it.** Write and run these as tests and report the results:
   - 10,000 random legal turns with a bot: after every action each card id appears in exactly
     one zone and the total count never changes;
   - shuffle uniformity: shuffle a 4-card deck 24,000 times; each of the 24 orders should
     land near 1,000 (a chi-square statistic above about 41.6 at 23 degrees of freedom means
     bias, p < 0.01);
   - same seed and same inputs replay to the same final state hash;
   - a trigger loop (A draws when B is drawn, B when A) stops at the depth cap with a log line;
   - a greedy bot plays the starter deck for 1,000 turns; print damage and block per turn and
     size the first enemies from it (about 3-4 turns of starter damage is a common start).

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Reference frames · Power budget and deck math · Pattern 1: zones, draw and play
