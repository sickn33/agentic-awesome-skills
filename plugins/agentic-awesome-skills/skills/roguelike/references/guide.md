# roguelike

## Design rules and numbers

| Decision | Start here | Why |
|----------|-----------|-----|
| Speeds | 50, 100, 200 (slow, normal, fast) | odd ratios such as 110 give an unexplained extra enemy move every tenth turn |
| Action cost | 100 energy for move, attack and item use | change cost per action (heavy attack 150) rather than adding speeds |
| FOV radius | 6-9 tiles; lit rooms fully visible | small radius adds tension and cuts tactics |
| Out-of-depth spawn | about 5% of spawns, up to 3 levels deeper | rare spikes stay memorable |
| Safe start | no monster within 6-8 tiles of the arrival point | the first turn must not decide the run |
| Meta-progression | new options (characters, items in the pool, starting choices) before flat stat boosts | flat boosts make early acts trivial and turn runs into a grind |
| After the first win | a stacking difficulty ladder (Slay the Spire's Ascension, Hades' Heat) | gives experts a reason to keep playing |
| Daily run | one seed per UTC day, one attempt, shared leaderboard | comparable runs need identical seeds |

## Pattern 1: energy scheduler

```python
# Pseudocode. Actors gain energy each time unit and act when they have enough.
TURN_COST = 100
def next_actor(actors):
    actors = list(actors)
    if not actors or any(a.speed not in (50, 100, 200) for a in actors):
        raise ValueError("Expected active actors with supported speeds")
    while True:
        for a in actors:                 # 1) serve anyone already ready, in a stable order
            if a.energy >= TURN_COST:
                a.energy -= TURN_COST    #    or the chosen action's cost
                return a
        for a in actors:                 # 2) nobody ready: advance time for everyone at once
            a.energy += a.speed          #    100 = normal, 200 = hasted, 50 = slowed
```

Grant energy in its own pass. Adding it inside the loop that returns the first ready actor
starves everyone after it: with two speed-100 actors the first acts every time.

## Gotchas

- **Same seed, different floor 3** → one RNG shared by generation and combat, so the number of
  attacks on floor 1 shifts later floors. Derive a sub-seed per floor and per purpose (refs §2).
- **Seeds differ between runs of the same build** → seeding from a language `hash()` of a
  string (Python randomises it per process) or iterating an unordered set while generating.
  Hash with a fixed algorithm and iterate in sorted order.
- **One monster never acts** → energy granted inside the "find who is ready" loop (Pattern 1).
- **Double moves or input races** → a real-time loop pretending to be turn-based. Resolve one
  discrete player action, then let the scheduler run until the player is ready again.
- **You see the monster, it does not see you** → classic or ray-cast FOV. Use symmetric
  shadowcasting (python-tcod: `compute_fov(..., algorithm=tcod.constants.FOV_SYMMETRIC_SHADOWCAST)`).
- **Stairs behind an unreachable wall, or the key locked behind its own door** → generator
  output accepted without checks (refs §1).
- **Deaths feel unfair** → damage the player could not see coming. Show enemy intent or
  telegraph big hits, and log every damage source in the message log.
- **Permadeath wipes unlocks** → run and profile in one save. Separate them (refs §6).
- **Save-scumming** → the run save survives a load. Delete or invalidate it on load if strict
  permadeath is the design; copying save files cannot be prevented, so do not try.
- **Identification knowledge carries between runs** → fixed appearance names. Shuffle them per
  run (refs §5).

## References

- [`references/run-seeds-fov.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/roguelike/references/run-seeds-fov.md): read when writing floor acceptance checks, sub-seed and
  daily-seed code, symmetric shadowcasting, spawn budgets, per-run identification, or the
  run and profile save split.

Related: `procedural-gen` (generators, noise, loot tables), `save-systems` (atomic writes,
versioning), `game-ai` (monster behaviour), `godot-tilemap` or `unity-tilemap-2d` (grid
rendering), `game-feel` (impact feedback).

## Version notes

Last verified: 2026-11-30.

- python-tcod 21.2.5 (PyPI, 2026-11-21): `tcod.constants.FOV_SYMMETRIC_SHADOWCAST = 13`, accepted by
  `tcod.map.compute_fov(..., algorithm=...)` (https://python-tcod.readthedocs.io/en/latest/tcod/map.html).
- Berlin Interpretation: https://www.roguebasin.com/index.php/Berlin_Interpretation (2008).
- Symmetric shadowcasting: Albert Ford, 2020, https://www.albertford.com/shadowcasting/.
