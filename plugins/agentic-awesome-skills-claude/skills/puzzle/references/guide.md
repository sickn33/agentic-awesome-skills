# puzzle

## Pattern 1: resolve to stability (match-3)

```python
def resolve(board, rng):
    events, chain = [], 0
    while True:
        matches = find_matches(board)              # runs of 3+, rows and columns
        if not matches:
            break
        chain += 1
        specials = specials_from(matches)          # decide BEFORE clearing (shape and swap cell)
        events.append(("clear", matches, chain))
        clear(board, matches); place(board, specials)
        events.append(("fall", apply_gravity(board)))
        events.append(("spawn", refill(board, rng)))   # seeded RNG, saved in undo snapshots
    if not has_valid_move(board):
        events.append(("shuffle", reshuffle_until_playable(board, rng)))
    return events
```

## Gotchas

- **Cascades miss matches** → resolution ran once. Loop until no matches (Pattern 1).
- **Special piece appears in the wrong cell** → specials decided after clearing. Decide from
  the match shape and the swapped cell first.
- **Undo rerolls the refill** → RNG state not in the snapshot; players learn to undo for better
  pieces. Snapshot board, score, counters and RNG state together.
- **Visuals desync from the board** → animation code reads a half-updated board. Animate the
  event list; lock or queue input until it finishes.
- **Soft-lock with no moves** → no deadlock check. Detect and reshuffle (keep piece counts, no
  free matches) or end the level.
- **Unsolvable generated level** → random scramble with no check. Generate backwards from the
  solved state with inverse moves (pull for Sokoban), or generate and solve, with the seed kept.
- **Two valid answers in a logic grid** → generator never checked uniqueness. Run the solver
  for a second solution and reject or add a clue.
- **Difficulty jumps** → levels ordered by designer guess. Order by solver effort and teach one
  mechanic at a time.
- **Box pushed into a dead corner with no hint** → no dead-square detection. Precompute dead
  squares and offer restart or flag them.

## References

- [`references/board-and-resolution.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/puzzle/references/board-and-resolution.md): read when writing match-3 gravity, refill and
  deadlock code, cascade scoring, Sokoban pushing, logic-grid validity checks, undo strategies,
  solvable generation and sliding-tile parity, or input locking during animation.

Related: `level-design` (teaching order), `procedural-gen` (seeded generators), `save-systems`
(progress, daily seeds), `game-feel` (match pops, chain feedback), `godot-tilemap` or
`unity-tilemap-2d` (board rendering).

## Version notes

Last verified: 2026-11-11.

- 2048 spawn odds: `Math.random() < 0.9 ? 2 : 4` in
  https://github.com/gabrielecirulli/2048/blob/master/js/game_manager.js.
- Simon Tatham's Mines "Ensure solubility" option, on by default:
  https://www.chiark.greenend.org.uk/~sgtatham/puzzles/doc/mines.html.
- Match-3 board size, colour count and hint delay are common practice, not measured.
