# ldraw-pivots-and-connections

## Check connections

```sh
ldraw-xray connections 8071.mpd --section '8071 - front-axle.ldr'
```

`connections` reports contacts between parts, connected groups and overlap candidates.

- **Several groups** can mean a loose part, or a joint the detector doesn't know: Technic pin/axle mating isn't paired yet.
- **Overlap candidates** come from axis-aligned bounding boxes, which overestimate rotated parts; check them in an image.
- Connector coverage improves with the LDCad shadow library (`--shadow` or `LDRAW_SHADOW`), but pyldraw3 1.7.0 still misses some joints.

## Connection and motion layers (recipes)

These layers go into a recipe panel's `layers` list ([recipes-and-python](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/recipes-and-python/SKILL.md)):

| Layer | Options and defaults | Shows |
|---|---|---|
| `pose` | `select` required; `point: [0,0,0]`, `direction: [0,0,1]`, `angle: 0` (degrees); `scope: "section"` | the selection rotated about the axis |
| `axis` | `point: [0,0,0]`, `direction: [0,0,1]`; `length`, `radius` sized automatically | the synthetic neon-green rod |
| `contacts` | `radius: 2.5` | connector markers: green = confirmed, olive = heuristic |
| `collisions` | `min_depth: 2` LDraw units | overlap candidates recoloured raspberry |
| `components` | — | recolours connected groups other than the largest |

```json
{
  "source": "model.mpd",
  "section": "wing.ldr",
  "panels": [
    {"label": "Contacts behind the shell", "view": "home",
     "layers": [{"layer": "xray", "select": "colour:15"}, {"layer": "contacts"}]},
    {"label": "Loose groups", "view": "home", "layers": [{"layer": "components"}]},
    {"label": "Flap at 30 degrees", "camera": {"fixed": "home"},
     "layers": [{"layer": "axis", "point": [0, 0, 0], "direction": [1, 0, 0]},
                {"layer": "pose", "select": "ref:flap.ldr", "point": [0, 0, 0], "direction": [1, 0, 0], "angle": 30}]}
  ]
}
```

- Connection overlays require an **isolated section** (no `parent`) and inspect the **original** geometry: they ignore poses.
- Most contact markers sit between parts: apply `xray` before `contacts` to make them visible.
- Use `"camera": {"fixed": "home"}` for pose sweeps: fixed cameras frame the unposed block's bounding sphere and are shared for the same parent and view, keeping poses at one scale.

## Limits

Images and reports do not establish fit, clearance, travel or stability. Several groups, missing contacts or an overlap candidate are reasons to look closer, not verdicts. Unknown parts may be skipped for bounds; image notes identify them.

## Source docs

Verbatim copies, for details not covered above:

- [README.md](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/pivots-and-connections/references/README.md)
- [AGENTS.md](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/pivots-and-connections/references/AGENTS.md)
- [docs/reference.md](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/pivots-and-connections/references/docs-reference.md)
