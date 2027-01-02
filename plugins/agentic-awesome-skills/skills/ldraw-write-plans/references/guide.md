# ldraw-write-plans

## The shape of a plan

```json
{
  "version": 1,
  "author": "Your name",
  "sections": [{
    "name": "model.ldr",
    "description": "A red brick with a sideways tile",
    "steps": [
      [{"id": "base", "ref": "3001.dat", "colour": 4, "at": [0, 0, 0]}],
      [{"id": "top", "ref": "3022.dat", "colour": 1, "on": "base"}],
      [{"id": "lamp", "ref": "87087.dat", "colour": 15, "on": {"to": "top"}}],
      [{"id": "lens", "ref": "3070b.dat", "colour": 14, "on": {"to": "lamp", "face": "-Z"}}]
    ]
  }]
}
```

- A plan has `version: 1`, an accurate `author` and ordered `sections`. The first section is the scene main (the model root): keep it short; it places modules.
- Each section has a unique flat `.ldr` name, a `description` and `steps` (arrays of placements). It may declare `anchors` and its own author/license.
- A placement has a section-local unique `id`, a real `ref`, a `colour` and **exactly one** position mode; add `purpose` when it explains something useful. A later placement may refer to an earlier one by `id`.
- Refs: numeric filenames (`3003.dat`), module names (`pillar.ldr`) or category symbols (`@arches.Arch1X6X2WithThickTopAndReinforcedUnderside`). Colours: codes or symbols such as `@colours.Tan`.
- Unknown keys, malformed vectors, mixed position modes, duplicate IDs, unresolved references, invalid colours and nonfinite numbers fail explicitly.
- For the Nova delivery profile, confirm the owner authorizes these terms before applying them. Otherwise keep a private draft. Preserve human credits, list contributing agents and their known versions, add `"license": "CC-BY-NC"`, and prefix the root section's `description` with `[AI-GENERATED] ` exactly once. Keep `name` and submodel references unchanged. Keywords and the licence comment line are added at MPD finalization ([review-and-deliver](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/review-and-deliver/SKILL.md)).

## Choose a placement

| Position mode | Use it for | Example |
|---|---|---|
| `at` | explicit coordinates in the section, in LDU | `"at": [0, -24, 40]` |
| `on` (ID) | a curated upright brick or plate stacked on another | `"on": "base"` |
| `on` (object) | any part seated by a socket on a stud of another, on any face | `"on": {"to": "core", "face": "-Z", "stud": 0}` |
| `on` (Technic) | a pin or axle in a hole, or a holed part on a pin or axle | `"on": {"to": "beam", "hole": "hole-1", "pin": "grip-0", "side": "+X"}` |
| `join` | a Technic part or section laid on another by matching holes, pins inserted | `"join": {"to": "rail", "holes": {"hole-0": "hole-0", "hole-1": "hole-1"}, "side": "+X"}` |
| `under` | hanging any part by a stud in a socket of the part above | `"under": {"to": "deck", "socket": 0}` |
| `attach` | aligning authored module anchors | `"attach": {"to": "lower", "anchor": "seat", "using": "base"}` |
| `snap` | searching actual connector evidence on a part/submodel | `"snap": {"to": "base", "near": [0, -8, 0]}` |

Coordinates are LDU: negative Y is up, stud pitch 20, brick body 24, plate body 8.

### Stack upright: `on` (ID)

- Works only for the curated upright studded bricks/plates listed by `./ldraw-agent profiles`; only `yaw` applies.
- The upper part's underside meets the lower part's top body plane: `y_upper = y_lower - height_of_upper_body`. A plate on a brick at Y=0 goes to Y=-8; a brick on that plate to Y=-32. Do not subtract the lower part's height or add 4 LDU for the stud.
- `offset_studs: [x, z]` shifts in the **support's** local axes, × 20 LDU; half studs are 0.5 (10 LDU). To seat a 1×1 on one corner stud of a 2×2, use `[0.5, 0.5]`. The centre between the four studs needs a suitable jumper.
- Not available for unknown profiles, tiles, slopes, rotated sideways parts or submodel references: use the connector form.

### Seat by connector: `on` (object)

| Field | Meaning |
|---|---|
| `to` | an earlier placement in this section, or a path such as `module/part` |
| `face`, `stud` | the support's stud: face in the support's own frame (default `-Y`, the top) and its index on that face, in the order `part` lists them (default 0) |
| `socket`, `socket_face` | the placed part's socket and an optional face filter (default socket 0) |
| `socket_at`, `socket_axis` | for a placed section: the point that sits on the stud, and the direction its underside faces (default `+Y`) |
| `roll` | degrees about the seated socket's axis; omitted, the quarter turn that covers the most studs |
| `orient` (beside `on`) | explicit orientation instead of `roll`; it must make the socket face the stud |

The builder computes the origin `stud - R * socket` from connector data. It fails listing the available faces, studs or sockets when a selection does not exist. The full build report lists each seat under `seats` with `mated`, the number of support studs covered.

### Hang: `under`

Mirrors the stud seat: `socket`/`socket_face` pick the support's socket (default `+Y`, its underside), `stud`/`face` the placed part's stud (default `-Y`, its top); `stud_at`/`stud_axis` seat a section; `roll` turns about the socket axis. Use it for inverted slopes, chins and chassis plates.

### Technic seats and `join`

Port IDs (`hole-N`, `grip-N`, `shaft`) come from `./ldraw-agent part CODE` under `technic_ports`. Along the shared axis use one of `slide` (LDU), `end` with `past` (0 is flush) or `next_to` with `side`. `side` on a pin or axle names where the rest of it extends; `flip` turns a holed part end for end; `roll` turns about the axis. `join` inserts one connector per hole pair, named `ID-pin-0`, `ID-pin-1`…: `pins` chooses it (default `2780.dat`; `3673.dat` for a pivot; an axle-pin such as `43093.dat`; `false` for none), `pin_colour` its colour. Two matched pairs fix the turn; with one pair, `roll` sets it. Details: [technic](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/SKILL.md).

### Module anchors: `attach`

Merge this object into a section to expose named anchor frames (`at` plus an optional proper `matrix`). AAS updated this example and the build paths on 2027-01-01.

```json
{
  "anchors": {
    "base": {"at": [0, 8, 0]},
    "next": {"at": [0, -160, 0]}
  }
}
```

```json
[
  {"id":"lower", "ref":"lane-ground.ldr", "colour":19, "at":[0,-8,0]},
  {"id":"upper", "ref":"lane-upper.ldr", "colour":19,
   "attach":{"to":"lower", "anchor":"next", "using":"base"}}
]
```

The builder solves `T_moving = T_support × A_support × T_offset × inverse(A_moving)`; optional `attach.offset` is in the supporting anchor's axes. The target must already exist in this section. `attach` sets position and orientation: never combine it with `at`, `on`, `yaw`, `matrix` or `repeat`. Anchors are authored interfaces, **not inferred connectors**: check the parts at each interface.

### Search connectors: `snap`

```json
{"id":"cap", "ref":"cap.ldr", "colour":1,
 "snap":{"to":"base", "near":[0,-8,0], "moving_leaf":0, "fixed_leaf":0}}
```

`near` guides ranking (default: the support's position); `yaw` or `matrix` is the starting orientation; the solver picks the final pose. Optional `moving_feature`, `fixed_feature` and `candidate` make the choice explicit. Up to 100 candidates; absent interfaces, bad leaf indices or a body collision fail. `snap` cannot coexist with `at`, `on`, `attach`, `offset_studs` or `repeat`. Try it: `./ldraw-agent build examples/plan-basics/shadow-snap.plan.json --output output/shadow-snap.mpd`. Connector discovery: [connectors-and-snapping](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/connectors-and-snapping/SKILL.md).

## Orientation

- `at` accepts one of `yaw` (degrees about +Y), `orient` or a proper 3×3 `matrix`. You never need to write a matrix.
- `"orient": {"up": "-Z"}` points the part's studs (local -Y) toward -Z; add `"x": "+Z"` to set where local +X points (default +X, or +Z when `up` is along X). Directions: `+X -X +Y -Y +Z -Z up down`, or vectors.
- Connector seats and `attach` set orientation themselves.

## Repeat, mirror, colour

- `"repeat": {"count": 4, "step": [40, 0, 0]}` copies an `at` placement in a row (IDs `id-0`…`id-3`). `"count": [4, 2]` with `"step": [[40, 0, 0], [0, 0, 20]]` makes a grid (`id-0-0`…`id-3-1`). `step` is in the containing section's axes and does not rotate with `yaw`. Repeat works with `at` only; use a generator for conditional patterns.
- `"mirror": "x"` (or `y`, `z`) on a section placement places a mirrored copy, `NAME-mirror-x.ldr`, built once. Each part becomes its own mirror image (a plane of symmetry from its geometry, or ports for shocks and cylinders) or its Left/Right partner. A part with real handedness, such as a worm gear, stops the build: place that one by hand. Paths into the copy use the original IDs.
- Colour 16 inside a module takes the placement's colour; use it only when an ancestor colour resolves every visible leaf. Colour 24 is for edges, never placements.

## Organise larger models

- Put each module (wing, floor, cab, panel) in its own section with its own origin, built upright. Place it like a part: `{"id": "wing-left", "ref": "wing.ldr", "colour": 15, "at": [0, 0, 0]}`. A path such as `wing-left/flap` names a part inside it; `on.to` accepts paths.
- `"includes": ["buildings.plan.json"]` imports other plans (nested includes allowed). Paths resolve relative to the declaring file; each file loads once; cycles and duplicate section names fail. Each module keeps its own author/licence unless it sets section-level values.
- `"assets": ["assets/clock.mpd"]` embeds an extracted MPD's definitions with original headers. Names must not collide with generated sections, other assets or the official library. Imported assets use inspected `at` placements.
- Copy an attributed dependency closure from a reference: `extract --section NAME --namespace UNIQUE --output output/assets/NAME.mpd`. Keep its `.manifest.json`, use the returned `root` name, and check its diagnostics before reuse.
- Write a `generate.py` when the model has loops, mirrored halves or many similar parts. Keep repairs in the generator so a rebuild preserves them.
- Examples: `examples/plan-basics/bridge.plan.json` (colour-inheriting pillars), `examples/copper-lane/scene.plan.json` (includes, anchors, a larger scene).

## Python builder

```sh
.venv/bin/python examples/plan-basics/python_api.py
./ldraw-agent review output/tower.mpd
```

| API | Purpose |
|---|---|
| `builder.load_plan(path)` | resolve relative includes/assets and preserve headers |
| `builder.build_plan(plan, parts)` | serialized text, parsed model and source diagnostics |
| `workflow.build_checked(plan, parts, **geometry_options)` | geometry and declared structural checks; text, model and combined report |
| `builder.rotation(axis, degrees)` | a proper rotation |
| `common.get_parts()` | the configured parts library and shadow metadata |
| `geometry.analyze_geometry(model, parts, ...)` | inspect geometry and connection evidence |

`build_plan` does not run full assembly geometry or structural contracts: use `load_plan` then `build_checked` and check its report before writing output. Generate ordinary dictionaries and lists; never add a second LDraw parser or serializer. Snap entry points: `connection_report`, `snap_report`, `apply_snap` in `ldraw_tools.connectivity`.

## Inspect parts before placing

- `./ldraw-agent part 3001` states where the origin sits, the body box without studs, the full bounds, and the studs and sockets on each face in the order seats count them. `--full` adds metadata and every connector record. **Bounding-box height is not stacking height.**
- Verified: `3001.dat` (2×4 brick) has bounds X=-40..40, Y=-4..24, Z=-20..20; body 24 high, bounds 28; stud centres X=-30,-10,10,30 and Z=-10,10 at Y=0.
- `dimensions PART...` gives cached extents; category `ldu_y`, `plates_y` and `studs_*` describe extents, not connection planes (the `3659` arch cache says Y=37.41191; the file measures 28).
- Side-by-side bricks touching walls have no clutch: bridge them with a plate or a mated connector; run long plates across seams.
- Hinges, axles, wheels, clips: inspect both parts' connectors, test them in a small MPD (`inspect`, `connectors test.mpd --occurrence 1`, `snap test.mpd --moving 1 --fixed 0 --limit 5`), apply the chosen pose and rerun checks. Never invent axle diameters, hinge pivots or minifigure offsets.
- Part lookups: [find-constructions-and-parts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/find-constructions-and-parts/SKILL.md).

## Construction recipes

`examples/recipes/` holds small plans that use every placement mode; each passed `review` with matching BOMs. `knowledge search` returns them first when one fits. Copy the placements and change parts, colours and studs:

```sh
./ldraw-agent review examples/recipes/side-stud-cover.plan.json --outdir output/recipes/side-stud-cover
```

| Recipe | Lesson |
|---|---|
| `side-stud-cover` | 1×4 side-stud brick (30414) carries a 1×4 tile on all four studs: `on {to: core, face: -Z}`; default quarter turn, no roll |
| `headlight-lamp` | headlight brick 4070 carries a round 1×1 tile on its recessed side stud (4 LDU inside, so the tile stands 4 LDU proud) |
| `bracket-grille` | 1×2–1×2 up bracket (99780) turns two studs forward; grille tile `on {to: bracket, face: -Z}`; pick plate studs with `stud: N` |
| `side-panels` | one upright panel section seated on both sides of a 52107 brick with `on {to: core, face: F, socket_at: [-10, 8, 0], roll: 0}`; no mirrored copy |
| `window-wall` | 1×2×2 frame on a sill between 1×1 columns; glass shares the frame origin; lintel plate on the frame studs (socket 1) |
| `inverted-nose` | inverted 45° slope hung under a 2×2 plate: `under {to: deck}` |
| `jumper-centre` | 1×2 jumper gives one centred stud half a stud off grid |
| `roof-slope-row` | four 2×2 slopes on a 2×8 plate with `stud: 0, 4, 8, 12`; no hand coordinates |
| `technic-pin-frame` | `join` a 7-long beam to a 5×7 frame at two holes; two spaced pins are rigid, one is a hinge |
| `technic-gear-pair` | 8:24 gears mesh 40 LDU apart (holes two apart); each shaft in two beams, bushed both sides; mechanism contract |
| `technic-rack-steering` | kingpin hubs, L-liftarm arms and a 1×7 rack: a parallelogram; 1 degree of freedom |
| `technic-wheel-axle` | two pinned beams as a bearing; rim spaced by a half bush; tyre by `snap: {to: rim}` |
| `technic-bevel-corner` | two 12-tooth double bevels, each centre 20 LDU from the shaft crossing |
| `technic-worm-drive` | worm meshes a 24-tooth gear 40 LDU away; bushes back the worm against thrust |
| `technic-suspension-arm` | arm on a frictionless pin, 6.5L shock; arm angle from the law of cosines (74.41°) |
| `technic-cylinder-lever` | pneumatic cylinder (74981-f2) raises a lever on frictionless pins (79.40°) |

## Compose a large model from modules

Partition by purpose, interfaces and repair boundaries: chassis/body, core/skin, frame/tool, floor/roof, figure limbs. MPD hierarchy is authoring structure; it does not establish rigid bodies or connections.

1. **Record the module contract first:** purpose, envelope, local origin, mating parts, attachment frames, palette inheritance, construction steps, review status. Reserve openings and expose the connectors neighbours need. For a building: street/base, then each floor, façade detail, roof, interior and landscaping.
2. **Study references before reusing them:** `study FILE --detail full` gives hierarchy, reachability, actual parts and source diagnostics; it is informational, so read `source_checks_passed`. Section names and counts can mislead (worked audit: [buildings](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/buildings/SKILL.md)).
3. **Review at three scales:**
   - **Detail:** a window, hinge, furniture piece or one angled roof joint; local occurrence indices with `snap`; render the section.
   - **Module:** a whole floor/roof with `--section` and `--colour`: clearances, support, step order, boundary interfaces.
   - **Scene:** the complete assembly: cross-module duplicates and overlaps, BOMs, home/top/front plus rear/side views. Module checks cannot see collisions introduced by composing.

```sh
.venv/bin/python examples/copper-lane/generate.py --outdir output/copper-lane-plans
./ldraw-agent build output/copper-lane-plans/scene.plan.json --output output/copper-lane.mpd \
  --detail summary --report output/copper-lane.build.json
./ldraw-agent inspect output/copper-lane.mpd --section lane-ground.ldr --colour 19 \
  --contacts all --detail summary --report output/ground-inspection.json
./ldraw-agent render output/copper-lane.mpd --section lane-ground.ldr --colour 19 \
  --outdir output/ground-review --views home top
./ldraw-agent validate output/copper-lane.mpd --geometry --detail summary
./ldraw-agent render output/copper-lane.mpd --outdir output/copper-lane-review
./ldraw-agent compare-bom output/copper-lane.mpd --csv output/copper-lane-review/leocad-bom.csv
```

- Contacts default to `auto`: computed through 500 physical placements, skipped (and reported) above. `--contacts all` forces the full analysis; `--contacts none` still checks bounds and curated overlaps but gives no connected-component conclusion.
- Missing connector metadata fragments groups even for mated parts: investigate; group count is not a buildability verdict.
- `--detail summary` keeps totals, errors and coverage; `--detail full --limit 30 --offset 60` pages occurrences 60–89. Limits truncate the report, not the checks. Scope changes restart occurrence indices. Default expansion budget: 100,000 (`--max-instances`).
- `compare-bom` checks `(reference, colour, quantity)` equality and returns 1 on differences. Still open the images.

## Declared checks

Put required joints on the section with named inline `structure` contracts, and what should move in a section `mechanism` (`ground`, `input` or `inputs`, `outputs`, `pivots`, `dof`, all placement paths); both build and review execute them ([ports-and-contracts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/ports-and-contracts/SKILL.md)). Flex routes go beside their rigid fittings ([flexible-parts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/flexible-parts/SKILL.md)).

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/cards/plan.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans/references/docs-agent-cards-plan.md)
- [docs/agent/reference/plans.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans/references/docs-agent-reference-plans.md)
- [docs/agent/guides/place-parts.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans/references/docs-agent-guides-place-parts.md)
- [docs/agent/guides/compose-modules.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans/references/docs-agent-guides-compose-modules.md)
- [examples/recipes/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans/references/examples-recipes-README.md)
