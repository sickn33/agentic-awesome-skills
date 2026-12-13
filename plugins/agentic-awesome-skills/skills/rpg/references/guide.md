# rpg

## Formulas that hold up

| Choice | Default | Why |
|--------|---------|-----|
| Damage vs defense | ratio: `dmg * K / (K + def)`, K = the defense that should halve damage | each defense point adds the same effective HP (1/K of HP), so defense never makes anyone immune; League of Legends uses K = 100 |
| Subtractive alternative | `max(1, atk - def)` | crisp at small numbers, but stacking defense quickly zeroes damage |
| Resist caps | percentage resists capped (Path of Exile: 75% by default) | stacked percentages reach 100% otherwise |
| Variance | ±10% | wider makes hits-to-kill unpredictable |
| Crit | 5% base chance, 1.5-2x damage | crit builds need room to grow |
| Type multipliers | 0.5 / 1 / 2 | clear tells; stack dual types multiplicatively (0.25-4) |
| XP curve | cubic total XP (Pokemon "Medium Fast": total XP to reach level n is n^3) or a minutes-based table | early levels fast, late ones long |
| Rarity weights | common 60, uncommon 25, rare 10, epic 4, legendary 1 | with a pity counter for the top tier if drops gate progress |
| Item level | the level of the monster or chest that dropped it | keeps loot useful while levelling |

Round once at the end of the damage formula. Sum percentage modifiers of the same kind
(+20% and +30% = +50%); multiply only across deliberately separate layers.

## Pattern 1: base stats plus a modifier stack

```python
# Pseudocode. Base attributes are the only stored truth; derived stats are recomputed.
def stat(actor, name):
    flat = sum(m.value for m in actor.mods if m.stat == name and m.kind == "flat")
    pct  = sum(m.value for m in actor.mods if m.stat == name and m.kind == "pct")
    more = product(1 + m.value for m in actor.mods if m.stat == name and m.kind == "more")
    return clamp((actor.base[name] + flat) * (1 + pct) * more, *LIMITS[name])

def equip(actor, item):
    for m in item.mods:
        actor.mods.append(Mod(m.stat, m.kind, m.value, source=item.instance_id))

def unequip(actor, item):
    actor.mods = [m for m in actor.mods if m.source != item.instance_id]   # exactly that item
```

When max HP changes, decide whether current HP keeps its value or its ratio, and apply the
same rule everywhere; otherwise swapping gear becomes a free heal.

## Gotchas

- **Stats wrong after a buff ends or gear comes off** → the buff edited base stats, or the
  modifier was removed by value instead of by source. Remove by source id (Pattern 1).
- **Unequip and re-equip heals to full** → current HP reset to the new max. Keep absolute HP
  (clamped) or the ratio, one rule for all cases.
- **Enemies become immune** → subtractive formula or uncapped percentage resists. Use the
  ratio formula or cap resists.
- **Late-game numbers explode** → exponential XP or damage growth with multiplicative
  modifiers stacking. Sum modifiers within a layer; check the per-level table.
- **Players out-level everything, or grind** → XP only from kills. Give quest XP sized to the
  minutes target so the critical path keeps the player near the content's level.
- **Progression feels pointless** → enemies scaled fully to the player's level. Scale within
  regional bands, or scale only part of the stats, so growth is visible.
- **Loot feels flat** → affix rolls with tiny ranges or too many affix types per item. Fewer,
  larger affixes per rarity tier read better.
- **Quest breaks on reload** → only "completed" is saved. Save quest state and objective
  counters (`save-systems`).
- **Displayed numbers disagree with combat** → UI rounds differently from the formula. Format
  from the same rounded value the combat code uses.

## References

- [`references/stats-combat-quests.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/genres/rpg/references/stats-combat-quests.md): read when writing the stat block and modifier layers,
  the two damage families in code, XP curve variants, turn-based versus ATB timelines, item and
  equipment data shapes, or the quest state model.

Related: `dialogue-systems` (conversations gated on quest state), `save-systems`,
`godot-resources` or `unity-scriptableobjects` (content as data), `game-ai` (enemy behaviour),
`roguelike` Pattern 1 (energy scheduler, the base of CTB and ATB turn order), `game-ui-ux`
(inventory and character screens).

## Version notes

Last verified: 2026-11-11.

- League of Legends armor multiplier 100 / (100 + armor) and linear effective HP:
  https://wiki.leagueoflegends.com/en-us/Armor.
- Pokemon experience groups (Medium Fast = n^3, 1,000,000 XP at level 100):
  https://bulbapedia.bulbagarden.net/wiki/Experience.
- Path of Exile default maximum resistance 75%: https://www.poewiki.net/wiki/Resistance.
- Pacing minutes, hits-to-kill bands and rarity weights are design starting points, not
  measured from a specific game.
