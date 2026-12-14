# tower-defense

## Economy rules

| Lever | Start here | Why |
|-------|-----------|-----|
| Wave 1 | beatable with starting gold at pressure about 0.5-0.7 | the first wave teaches, it does not test |
| Kill bounty | most income early; wave-clear bonus grows later | late income should reward survival, not farming |
| Leaks | cost lives and the bounty | otherwise leaking can be optimal |
| Sell refund | 50-80% of money spent | repositioning possible, never free |
| Interest | optional, capped | rewards saving but snowballs |
| Upgrades | competitive gold-per-DPS with new towers, with diminishing tiers | "tall" and "wide" both viable |
| Early call | gold bonus scaled by time skipped | speeds the game for experts |
| Targeting | per tower: first (default), last, strongest, weakest, closest | changes play more than raw stats |

## Pattern 1: wave data

```python
# A wave is data: groups spawn in order, each with its own spacing.
WAVES = [
    {"groups": [{"type": "grunt", "count": 10, "spacing": 0.6},
                {"type": "runner", "count": 6, "spacing": 0.3}], "clear_bonus": 30},
    {"groups": [{"type": "armored", "count": 4, "spacing": 1.2}], "clear_bonus": 35,
     "preview": "armored"},                     # shown one wave ahead in the UI
]
```

Telegraph every new enemy type a wave ahead, and introduce it alone before mixing it with
others, so the counter feels learnable rather than random.

## Gotchas

- **Late game impossible or trivial** → HP growth and income growth set separately. Tune them
  together with the curve check; geometric HP needs geometric income or upgrade efficiency.
- **One tower wins everything** → no enemy counters it. Add the counter type (step 2) and
  diminishing upgrade returns.
- **Enemies stuck, or the goal unreachable** → a maze placement severed the path. Validate with
  one search from the goal before committing (refs §1).
- **Fast enemies slow down at corners or overshoot** → movement stops at each waypoint. Carry
  the leftover distance (refs §1).
- **Towers ignore the enemy about to leak** → "closest" used as the default. Default to
  "first" by path progress.
- **Wave timers drift on slow machines** → spawn spacing counted in frames. Use the game clock;
  fast-forward multiplies the clock, not the frame rate.
- **Specials feel unfair** → no preview. Show the next wave's composition.
- **Monotonic ramp exhausts players** → every wave harder than the last. Spike, breather,
  spike.

## References

- [`references/balancing.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/tower-defense/references/balancing.md): read when choosing path representations and writing waypoint or
  maze validation code, targeting mode code, DPS and "can this lane hold" math, HP scaling,
  economy details, lives and wave pacing.
- `scripts/td_curve_check.py --help`: spec format and the pressure model's limits.

Related: `game-ai` (A*, flow fields), `level-design` (map layouts), `godot-tilemap` or
`unity-tilemap-2d` (grid maps), `godot-resources` or `unity-scriptableobjects` (tower and
wave data), `game-ui-ux` (build menu, wave preview, HUD), `game-feel` and `audio-design`.

## Version notes

Last verified: 2026-11-30.

- Godot 4.7 `Path2D` and `PathFollow2D` (`progress`, `progress_ratio`, `loop`) and
  `AStarGrid2D.set_point_solid()` (no `update()` needed afterwards) used in the reference were
  checked against the 4.7.2 class reference (doc/classes/*.xml); `PathFollow2D.loop` defaults
  to true, so set it to false for leak detection.
- Curve figures (1.15 holds, 1.25 walls) come from running the bundled checker on its `--help`
  example (the same spec the tests use), not from a shipped game.
