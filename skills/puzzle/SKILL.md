---
name: "puzzle"
description: "Designs grid and logic puzzle games in any engine: match-3 cascades, Sokoban pushing, unique-solution grids (nonogram, Sudoku), exact undo and solver-checked levels."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/puzzle/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Puzzle

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/puzzle/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/puzzle). Match the project’s engine version. Test the smallest playable case before integrating.

Owns discrete board puzzles: the rules engine, resolution order, undo, solvability and level
difficulty. The board model is the only truth; the view replays the list of changes each move
produced.

## When to use

- The player changes a discrete board with moves and the board resolves by rules: matching,
  pushing, sliding, merging, or pure logic deduction.
- Writing a solver or generator, ordering levels by difficulty, fixing undo or soft-locks.

**When not to use:** physics-driven puzzles and puzzle platformers (`platformer`,
`physics-tuning`); turn-based dungeon runs (`roguelike`); card zones (`card-game`).

## Workflow

1. **Model the board as plain data** (grid of cell values plus counters and RNG state) with a
   pure `apply(state, move) -> (state, events)` function. The view animates `events`.
2. **Write the rule resolver** for the family (below) and loop until stable where rules cascade.
3. **Undo from day one:** push a snapshot (or invertible command) before every move, including
   score, move counters and RNG state. Add restart, which thinky puzzles need as much as undo.
4. **Write a solver early** (BFS or A* over states for push and slide puzzles, a line or
   constraint solver for logic grids, move-existence for match-3). It validates every level,
   measures difficulty and powers hints.
5. **Order levels by measured difficulty,** introducing one mechanic at a time: a level that
   teaches it alone, a level that tests it, then one that combines it with a known mechanic.
6. **Check it.** Run these in the project's test runner and report the numbers:
   - the solver solves every shipped level; print minimum moves and states explored per level
     and flag levels whose order disagrees with difficulty;
   - logic grids: the solver finds exactly one solution without guessing;
   - undo: hash the full state, make a random move, undo, and compare hashes (1,000 times);
   - match-3: 10,000 random boards after generation have no ready-made match and at least one
     valid move;
   - input during a resolving cascade is ignored or queued, never applied mid-resolution.

## Rule families and numbers

| Family | Rules that matter | Starting numbers |
|--------|------------------|------------------|
| Match-3 | 4 in a line makes a line-clear piece, an L or T of 5 makes an area bomb, 5 in a line makes a colour bomb (Candy Crush naming) | 8x8 or 9x9 board, 5-6 colours (fewer colours, more cascades), hint after about 5 s idle |
| Push (Sokoban) | push one box, never pull; dead squares (non-goal corners, wall edges with no goal) | difficulty from minimum pushes and states explored, not board size |
| Slide (15-puzzle) | half of random arrangements are unsolvable | check inversion parity (refs §7) |
| Merge (2048) | slide, merge equal neighbours once per move, then spawn | the original spawns a 2 with 90% chance and a 4 with 10% |
| Logic grids | exactly one solution, reachable by deduction alone | grade difficulty by the hardest deduction rule the solver needed |
| Rule-changing (Baba Is You style) | rules are board objects; re-derive the rule set after every move, before win checks | test every rule word against every object type |

No-guess generation is standard for logic puzzles: Simon Tatham's Mines, for example,
ensures by default that the whole grid can be deduced from the first opening.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Pattern 1: resolve to stability (match-3) · Gotchas · References
