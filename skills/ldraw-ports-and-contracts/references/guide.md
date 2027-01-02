# ldraw-ports-and-contracts

## Structure contracts (inline, named)

Each placement has an `id`; `ram/cylinder` selects a part through its parent placement. Paths are relative to the containing section and use every parent ID; repeated placements use their expanded `id-0`, `id-1` names. Merge the following fields into the section object. AAS added the enclosing JSON object on 2027-01-01.

```json
{
  "structure": {
    "require_rigid": true,
    "required_joints": [
      {
        "between": [
          "pin",
          "left"
        ]
      },
      {
        "between": [
          "pin",
          "right"
        ]
      }
    ],
    "assembly": [
      {
        "connector": "pin",
        "before": [
          "right"
        ]
      }
    ]
  }
}
```

| Field | Effect |
|---|---|
| `required_joints` | each named pair must actually connect |
| `assembly` | the connector must appear in an earlier STEP than the parts in `before` |
| `require_rigid` | one rigid structure; fails on a section with moving parts (`technic.mechanism_scope`) |
| `"scope": "joints"` | checks declared connections and seating of a mechanism's mounts in the delivered pose, without claiming the whole is rigid; keep `require_rigid` off |
| `retained_axles` | e.g. `["drive-axle"]`: both axial stops required; an engaged bush with a gap against its stack fails review |

- Neither scope verifies motion: use a `mechanism` contract for what should move.
- A path to a whole module does not identify one joint: select the actual mating part.
- Declare System body mounts individually; one successful attachment cannot satisfy a four-point mount.
- The restraint rule groups members joined by **two separated parallel pin axes**. One pin is a pivot; loops of single-pin joints get an unbraced-loop warning. It is conservative, not a rigidity solver: a valid diagonal truss may need manual review. `require_rigid` fails when the rule cannot join the members or their interfaces are unreviewed.

### External (numeric) contracts

Older `"structure": "frame.structure.json"` files use occurrence indices:

```json
{
  "version": 1,
  "require_rigid": true,
  "required_joints": [{"between": [1, 0]}, {"between": [1, 2]}],
  "assembly": [{"connector": 1, "before": [2]}]
}
```

- Generated contracts bind to `model_sha256`; after changing or reordering a model, regenerate and review the contract (`technic plan` writes the link). A stale hash or invalid index fails explicitly; never discard the mismatch.
- `build` and `review` run the contract even with `--contacts none`; review saves results under `structure` in `validation.json` and copies the contracts into `structure/`.
- `technic check` defaults to 500 occurrences: scope with `--section` or raise `--max-instances`, and read coverage even when `checks_passed` is true.

## Where ports come from

Merged by `technic.registry()`; coordinates are local LDU:

- **Reviewed** (`ldraw_tools/data/technic-parts.json`): 39 hand-measured parts (common bricks, straight beams, a thin beam, a rectangular frame, an axle/pin cross block, pins, axle-pins, a half pin, axles, bushes, a 16-tooth gear, a pneumatic cylinder), geometry-fingerprinted. They override the derived table.
- **Derived** (`ldraw_tools/data/technic-ports.json`): about 1,600 Technic parts, wheels and motors from LDCad `SNAP_CYL` shadow data. Males are cut at collars and pin/axle changes (long pins into 20 LDU grips), bores into 20 LDU cells, lengths snapped to 10 LDU. A cross not square to the part's axes (a bent liftarm's end hole) records its `radial` direction. A changed library part loses its ports rather than keeping stale ones.
- A port that seats in fewer than half its uses across 215 Technic-heavy official sets is `withheld`. Coverage: 98% of Technic placements; 94% of pins and axles seat.

## Seating rules

- An axle may stop partway into a hole: it keys or bears on what it fills if it fills a whole module, less 2.5 LDU (nominal lengths can exceed a blind bore). A cross keys within 5° of roll.
- A pin grip seats when wholly in its hole, or when two half-depth layers fill it. Two thin (10 LDU) layers can share a grip; one alone does not complete it.
- `technic.invalid_seating`: tilted or offset axes, cross out of line, pin in an axle hole, too little axle inside, a pin barely touching, one hole across both grips (collar in the bore). A pin off-centre or part-way in with at least 7.5 LDU inside is always a warning (studded sets do this).
- Neighbours on one shaft may seem to overlap by up to 3 LDU because thin parts (7–8 LDU) round up to 10; only larger overlaps are `technic.occupied_span`.
- Seating findings are errors only when every part involved has reviewed ports; with a derived port they are warnings. Fix them all the same.
- Friction comes from reviewed part identity, not colour or LDCad's `slide` flag. Pins have separate grips; mixed connectors have separate pin and axle ends.

## Dimensions

- Hole pitch 20 LDU; brick/plate bodies 24/8; two plates between studded Technic bricks give 40 LDU hole separation, and five brick heights (120 LDU) equal six hole modules.
- A Technic brick's hole centre sits 10 LDU below its top, not at mid-height; its origin differs from a studless beam's.
- Three beam holes span 40 LDU between end centres. Solid bounds are not nominal placement dimensions.
- Thick/thin beams are 20/10 LDU. Cross holes constrain roll; round holes act as bearings; neither gives axial retention.
- Origins, axes and keyed roll vary: use port frames and proper rotations. Never stretch or reflect a part to close a frame.
- Reuse across sets, themes and studded or studless construction depends on each interface, never on the theme. A reused submodel brings its mounting contract (what supports it, its exposed ports, its build order); a frame that was rigid only inside its parent needs that bracing again.

## What the automatic checks cover

Every build with Technic ports runs `technic_checks.review`: solid-cell collisions, pins in the air, axles that can slide out, unbacked worms, and the kinematic graph (rigid groups by studs, friction pins and keyed fits; revolute joints at frictionless pins and axles in round holes; gear, bevel, worm and rack couplings at distances measured in official sets, `ldraw_tools/data/technic-gears.json`). Each rule was run on official sets first: errors fire on fewer than 0.2 placements in 1,000 of correct models. A gear held at an axle end only by its cross hole is how LEGO builds, so it is not reported.

The `mechanism` contract is an instantaneous mobility analysis (rank of joint and gear constraints with the frame held). It reports whether each input moves, which outputs follow, which pivots are locked, and the degrees of freedom (pins that only spin are not counted). It ignores play, travel limits and strength, can mislead at a singular pose, and treats ball joints and telescoping parts as rigid. Swept insertion paths, hand access, arbitrary collisions, strength, stiffness and stability are outside the automated proof: open hidden faces and the underside and report remaining physical checks.

### Known limits of the Technic checks

- **Old official submodels.** Rotations written with three or four decimals fail `technic.invalid_transform` and `assembly.nonrigid`. To reuse one, re-place its parts with `orient` or `on`, which write exact rotations.
- **Mirroring.** `"mirror"` reflects only parts with a plane of symmetry, a Left/Right partner, or sprung ports that survive the reflection. Any other part (a worm, say) stops the build: author that side as its own section without `mirror`.
- **Missing recipes.** No differential recipe (the spider gear's post is not a port), and none for crank and piston or for System cladding on a Technic frame. Follow the pattern table in [technic](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/SKILL.md) and check the result.
- **Hoses.** Not routed automatically. Pneumatic parts have named nozzles; a plan cannot lower the minimum radius or separation; each fitting gets a 22 LDU straight lead by default; fittings that face away or sit too close warn early ([flexible-parts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/flexible-parts/SKILL.md)).
- **Pivots.** No check reports a stiff pivot or a loose structure. A pivot is checked only when a `mechanism` contract names it (`technic.pivot_locked`).

## Mechanism part inventory

```sh
./ldraw-agent technic catalog --family gear
./ldraw-agent technic catalog 'constant velocity'
./ldraw-agent technic catalog 85543-f3
./ldraw-agent technic catalog --output output/mechanism-parts.json
./ldraw-agent technic catalog --model MODEL.mpd --connectors --output output/model-parts.json
```

- `--output` saves every selected row; `--limit` limits only terminal rows; `--force` replaces a catalog. `--connectors` expands part-local evidence for the narrowed selection and can be slow on the whole library.
- The catalog combines `technic.py` assignments, mechanical name matches from other categories, database descriptions and an online watchlist (`ldraw_tools/data/mechanism-parts-watchlist.json`). Counts describe metadata records, not unique moulds or retail availability.
- Model inventory needs a self-contained MPD/LDR; unresolved external assemblies are rejected. Embedded DAT definitions keep their physical boundary and need separate review.
- `structural_profile` points to the measured registry; `motion_profile: unreviewed` keeps the motion gap explicit.

## Ports of the most-used parts

Generated by `scripts/technic_parts_reference.py`. Axis letters are the part's own axes; positions are local LDU. `hole-0..hole-6 … step [0, 0, 20]` is seven holes 20 LDU apart; `stop -` marks a collar at the low end. Full tables (beams, bricks and connectors, pins, axles, bushes, gears and racks, wheels and hubs) are in the verbatim reference below; `./ldraw-agent technic parts --query WORDS` searches the rest.

| Part | Description | Ports |
|---|---|---|
| `32524` | Beam 7 | hole-0..hole-6 pin hole Y 20 at [0, 0, -60] step [0, 0, 20] |
| `32316` | Beam 5 | hole-0..hole-4 pin hole Y 20 at [0, 0, -40] step [0, 0, 20] |
| `32523` | Beam 3 | hole-0..hole-2 pin hole Y 20 at [0, 0, -20] step [0, 0, 20] |
| `32140` | Beam 2×4 liftarm bent 90 | hole-0 axle hole at [0, 0, 0]; hole-1..hole-3 pin holes from [0, 0, 20]; hole-4 pin hole at [20, 0, 60] |
| `32526` | Beam 3×5 bent 90 | hole-0..hole-4 from [0, 0, 0] step [0, 0, 20]; hole-5..hole-6 from [20, 0, 80] step [20, 0, 0] |
| `64179` | Beam 7×5 open centre | 20 pin holes; Y holes at x=±40 (z = -60, -20, 20, 60), X holes at x=±40 (z = -40, 0, 40), Z holes at x = -20, 0, 20 (z=±60) |
| `6536` | Cross block 1×2 (axle/pin) | hole-0 axle hole X at [0, 0, 0]; hole-1 pin hole Z at [0, 20, 0] |
| `3700` / `3701` / `3894` | Technic brick 1×2 / 1×4 / 1×6 | pin holes Z at y = 10 (1, 3 or 5 holes, 20 apart) |
| `2780` | Pin with friction | grip-0..grip-1 pin X 20 at [-10, 0, 0] step [20, 0, 0], friction |
| `3673` | Pin (frictionless) | grip-0..grip-1 pin X 20 at [-10, 0, 0] step [20, 0, 0] |
| `6558` | Long pin with friction | grip-0..grip-2 pin X 20 at [-20, 0, 0] step [20, 0, 0], friction |
| `43093` | Axle pin with friction | pin-end at [-10, 0, 0]; axle-end at [10, 0, 0] |
| `32002` | Pin 3/4 | grip-0 pin X 20 at [-10, 0, 0] stop +; grip-1 pin X 10 at [5, 0, 0] stop - |
| `4519` / `3705` / `32073` / `3706` | Axle 3 / 4 / 5 / 6 | shaft axle X 60 / 80 / 100 / 120 at [0, 0, 0] |
| `3713` | Bush | hole-0 axle hole Z 20 |
| `32123a` / `32123b` | Half bush | hole-0 axle hole Z 10 |
| `3647` | Gear 8 tooth | hole-0 axle hole Z 20 |
| `3648b` | Gear 24 tooth | hole-2 axle hole Z 20 at centre; four pin holes at (±10, ±10) |
| `32270` / `32269` | Double bevel 12 / 20 tooth | hole-0 axle hole Z 20 |
| `4716` | Worm gear 2L | hole-0..hole-1 axle hole Z 20 at [0, 0, -10] step [0, 0, 20] |
| `62821` | Differential, 28 tooth bevel | hole-0..hole-1 pin holes Z 10 at z = ±25 |
| `87761` | Gear rack 1×7 | pin holes Y at x=±60; axle holes Z at x=±40 |

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/reference/technic.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/ports-and-contracts/references/docs-agent-reference-technic.md)
- [docs/agent/reference/technic-parts.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/ports-and-contracts/references/docs-agent-reference-technic-parts.md)
