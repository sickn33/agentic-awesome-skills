# ldraw-snot-construction

## 1. Choose a support with side studs

| Part | Side studs (in the part's own frame) |
|---|---|
| `87087` brick 1×1 with stud on 1 side | 1 facing -Z |
| `30414` brick 1×4 with studs on side | 4 facing -Z |
| `52107` brick 1×2 with studs on sides | 2 facing -Z, 2 facing +Z |
| `67329` brick 1×2×1.667, 8 studs on 3 sides | 2 +X, 2 -X, 4 -Z |
| `99780` bracket 1×2 – 1×2 up | 2 facing -Z |
| `4070` headlight brick | 1 facing -Z, recessed 4 LDU |

`./ldraw-agent part CODE` lists any part's studs and sockets by face, in the order `on` counts them. Rotating an ordinary part next to a wall does **not** attach it: locate a real mating face first.

## 2. Seat parts on its studs

Use this placement array as a single step. AAS added the array delimiters on 2027-01-01.

```json
[
  {"id": "core", "ref": "30414.dat", "colour": 71, "at": [0, -24, 0], "yaw": 90},
  {"id": "panel", "ref": "3710.dat", "colour": 15, "on": {"to": "core", "face": "-Z", "stud": 0}}
]
```

- `face` and `stud` pick the support's stud, in the support's own frame, so they stay correct however the support is turned. Without `face`, the part goes on top.
- `socket` picks the new part's socket (default 0); the tool turns the part so that socket faces the stud and computes the origin `t - R*q` from the real connectors.
- By default it uses the quarter turn that covers the most studs; `"roll": 90` overrides it. `--report` lists each seat with `mated`, the studs it covers.
- Build and review this small connection before repeating it or covering it with decoration.

## 3. Build surfaces as modules

Build a panel flat, studs up, in its own section, then seat the whole section by the point that touches the stud:

```json
{"id": "flank", "ref": "flank.ldr", "colour": 15, "on": {"to": "core", "face": "-Z", "stud": 0, "socket_at": [-30, 8, 0], "roll": 90}}
```

`socket_at` is in the section's frame and its underside faces +Y. A module has no socket list, so give `roll` or `orient` explicitly. Halcyon's starboard flank is seated this way: `"on": {"to": "hull/flank-mount-0-s", "face": "-Z", "stud": 0, "socket_at": [-110, 0, 10], "roll": -90}` (a regression test rebuilds the generator's exact MPD).

## 4. Hang parts underneath

Studs that point down, or parts built downward from a surface, use `under`: the placed part's stud goes into a socket of the part above.

```json
{"id": "chin", "ref": "3665a.dat", "colour": 15, "under": {"to": "deck", "socket": 0}}
```

`socket`/`socket_face` pick the support's socket (default its underside); `stud`/`face` pick the placed part's stud (default its top).

## Finish

- Cover outward studs with tiles unless they are deliberate texture; review warns with `appearance.exposed_side_studs`.
- A sideways part needs studs behind it.
- **Five plates (40 LDU) equal two studs**: use it to line up sideways and upright grids. `67329`, `22885` and `32952` are 40 LDU high.
- Round off blocky edges with curves on side studs; vehicles must ([vehicles](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles/SKILL.md)). A curved slope's sockets sit only under its flat end, so name one and check `mated`: `{"id": "edge", "ref": "61678.dat", "colour": 15, "on": {"to": "core", "face": "-Z", "stud": 0, "socket": 2}}` on a `30414`.

## Worked reference: the parrot head

The 14-piece head (`examples/parrot/head.plan.json`) exposes a small SNOT core, sideways eyes, jumper offsets and a shaped beak in seven stages. Two opposing `67329` bricks on a `3679` turntable top form a core with studs up and toward four sides.

```sh
./ldraw-agent review examples/parrot/head.plan.json --outdir output/snot-head
./ldraw-agent manual prepare output/snot-head/model.mpd \
  --section parrot-head.ldr --outdir output/snot-head-steps --views home back
```

Open the previews and `output/snot-head-steps/index.html` (a reviewed copy is in `examples/parrot/head-steps/index.html`). The placement IDs name the construction roles. The head's origin is the turntable top, -Y up, +X toward the beak, ±Z toward the eyes.

| Head interface | Core stud-base plane | Attached part origin |
|---|---|---|
| Right eye | Z = 20 | `[0,-20,28]` |
| Left eye | Z = -20 | `[0,-20,-28]` |
| Lower beak jumper | X = 20 | `[28,-10,0]` |
| Rear plate | X = -20 | `[-28,-10,0]` |

The lower beak jumper as a seat (byte-identical to its explicit matrix form):

```json
{"id": "beak-lower-jumper", "ref": "15573.dat", "colour": 0,
 "on": {"to": "core-left", "face": "+X", "stud": 1, "socket": 0, "roll": -90}}
```

It bridges two core bricks, so the most-studs default is ambiguous and `roll` states it. The 8 LDU offset is plate thickness; stud height adds no gap. These coordinates belong to these parts: do not make them universal offsets (`85984` has its origin at its underside and extends toward -Y).

Reuse: add the head plan through `includes` and place `parrot-head.ldr` as one rigid module, keeping its author credit (marco9999). Its palette is explicit, so a parent colour does not recolour it. The `neck` anchor is a positioning frame, not joint validation. The full 66-piece bird is in [animals-and-objects](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/animals-and-objects/SKILL.md).

## Worked reference: the boombox (panels on a supported shell)

`examples/boombox/` is a 1980s portable stereo: the black case is built upright, the silver fascia studs-forward and the battery door studs-backward. Flat-built fascia and rear panel rotate onto the case's side-stud grids.

```sh
.venv/bin/python examples/boombox/generate.py --plan output/boombox.plan.json
./ldraw-agent review output/boombox.plan.json
```

Write a new plan/output so the reviewed source stays available; keep its source credit.

| Section | Local origin | Interface |
|---|---|---|
| `boombox.ldr` | ground centre; front faces −Z | case: feet, base, SNOT walls, lid, top controls |
| `boombox-fascia.ldr` | base-plate top, 24×12 cells, studs −Y, up +Z | four 12×6 base plates; undersides at local Y=8 meet the `22885` studs at world Z=−20 (Rx 90° at `[0,−24,−28]`) |
| `boombox-rear.ldr` | same convention | undersides meet the `30414` studs at world Z=40 (Ry 180°·Rx 90° at `[0,−24,48]`) |
| `boombox-speaker.ldr` | 8×8 centre on the base-plate top | bezel ring and two `4032a` spacers; dish sockets sit on the upper spacer at −16, so the rim (−8) clears the base stud tops (−4) |
| `boombox-tweeter.ldr`, `boombox-knob.ldr` | 2×2 centre on the base-plate top | round brick on four base studs |

**Grid reconciliation**, the lesson to transfer:

- Six running-bond courses of 40 LDU `22885` bricks give a continuous 20 LDU forward grid: all 288 fascia cells have a stud behind them.
- The back wall uses 24 LDU bricks; only courses 1 and 6 are `30414`, because 5 × 24 = 6 × 20 puts both stud rows on the panel grid.
- The fascia's 40 LDU thickness (plate + brick + tile) equals 2 studs, so it sits flush with the frame: lid plates cover its top edge, a tiled sill carries its bottom edge.
- Side walls carry an outward `11211` holding `2432` strap lugs: a third SNOT direction (±X).

Build order: feet and base → wall plates and smooth sills → six `22885` courses → side walls with lug mounts → back wall with two `30414` courses → fascia → rear panel → lid → keys and lid tiles → handle and aerial.

Limits: 392 placements; one optimistic versus 185 confirmed connection groups. Recessed speaker sockets need the documented upper spacer; generic lower-spacer pairing is misleading. Panel clutch, one-stud handle attachments and retail colours are unverified. Adapt the interface or module that serves your brief; the whole silhouette is not a template.

## Angle a detail around its engaged stud

A part attached at one socket can take an in-plane angle while its free end leaves the grid: the cat's round-ended `35480` ears and quarter-round nose. In the flat cat face plan, `"on": {"to": "face-base", "stud": 1, "socket": 1, "roll": 45}` computes the origin `[-37.071067812,-8,17.071067812]`. On a top stud, `roll` turns the same way as `yaw`. Never round such coordinates: they express a real diagonal. A two-stud connection fixes the angle, so do not use this freedom there.

## Keep articulation separate

- Study turntables, clips, handles and ball joints separately from fixed SNOT connections; a plausible pose does not establish the movement range.
- Pose a child at its own joint when its orientation must stay independent of its parent (the cat's paws are placed at their ankle bars, not by turning a whole leg copy).
- Cleaning a rounded export: recover the module's local grid, re-seat its joint at the intended pivot, then apply a proper rotation to the whole module. Never round an angled assembly's world coordinates to studs.

## Learn from real sets

```sh
./ldraw-agent examples --family submodel --details snot
```

Reviewed real-set SNOT submodels each have build pages, a stud-direction map and a guide; entries marked inspiration (S14, S15, 04) need `--scope inspiration`. Ask where the studs end up and who turns them:

| Finished studs point | Construction | Entries |
|---|---|---|
| sideways, from connectors inside the section | side-stud bricks, brackets, headlight bricks | S01 S05 S09 S13 S18 05 |
| sideways, section built in a convenient frame | built flat; the parent's matrix turns it | 08 S07 S17 S17b S20 |
| four ways around a core | radial core with repeated or paired faces | S04 S08 S22 |
| down, in the finished model too | upside-down build | S15 |
| at odd angles | hinges, clips and turned children | S11 S16 S19 S14 |

The parent often supplies the orientation or missing parts (04's lamp cluster is unreadable until the parent's axis permutation turns it). Several database descriptions are wrong: read each guide's *Description check*. Vehicle bodywork: the Ferrari F40 studies ([vehicles](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles/SKILL.md)); spacecraft: Halcyon, 6208 B-Wing, 10283 OMS pod, micro Tantive ([spacecraft](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/spacecraft/SKILL.md)).

## Measured SNOT interfaces

Generated from the installed library; faces are the part's own (-Y up), indices count from 0 within a face. Evidence `heuristic` marks inspected deep or square sockets: check those seats in a render. Coordinates are local LDU.

| Part | Description | Side/extra studs |
|---|---|---|
| 87087 | Brick 1×1 stud on 1 side | -Z (0,10,-10) |
| 4070 | Brick 1×1 headlight | -Z (0,10,-6) |
| 30414 | Brick 1×4 studs on side | -Z ×4 at y=10, z=-10 |
| 11211 | Brick 1×2 two studs on one side | -Z ×2 at y=10, z=-10 |
| 52107 | Brick 1×2 studs on sides | +Z ×2, -Z ×2 at y=10 |
| 22885 | Brick 1×2×1.667 studs on 1 side | -Z ×4 at y=10 and 30 |
| 67329 | Brick 1×2×1.667 8 studs on 3 sides | +X ×2, -X ×2 at (±20, 10/30, 0); -Z ×4 |
| 32952 | Brick 1×1×1.667 studs on 1 side | -Z ×2 at y=10 and 30 |
| 4733 | Brick 1×1 studs on four sides | ±X, ±Z at y=10 (no sockets) |
| 26604 | Brick 1×1 studs on two adjacent sides | +X, -Z |
| 47905 | Brick 1×1 studs on two opposite sides | +Z, -Z |
| 99780 / 99781 | Bracket 1×2 – 1×2 up / down | -Z ×2 at (±10, -2 / 10, -14); 99780 origin 12 below the body top |
| 99207 / 44728 | Bracket 1×2 – 2×2 up / down | -Z ×4 |
| 36840 / 36841 | Bracket 1×1 – 1×1 up / down | -Z ×1 |
| 2436b, 28802 | Bracket 1×2 – 1×4 rounded corners | -Z ×4 at y=10, z=-14 |
| 99206 | Plate 2×2×0.667 two studs on side | -Z ×2 at (±10, 6, -10), plus 4 top studs at two heights |
| 3794b, 15573 | Jumper plate 1×2 (15573 without understud) | one centre top stud |
| 87580 | Plate 2×2 jumper | one centre top stud |
| 4081b | Plate 1×1 clip light | ±X studs at (±4, 2, -20) |
| 61252, 60470b, 11476 | Thick C-clip plates | top studs only |

Skins (studs on top or none, sockets on +Y): plates `3024`, `3023b`, `3022`, `3710`; tiles `3070b`, `3069b`, `2431`, `3068b`, `2412b` (grille), `98138` (round, sockets on ±Y); slopes `11477`, `85984`, `54200` (origin at the body bottom); cone `4589` (origin 9.5 below the body top). The full table with origins and every stud coordinate is the verbatim reference below.

## Read the evidence honestly

- The parrot head passes source/geometry checks with one optimistic group and matches LeoCAD's BOM. The complete bird still reports ten automatic groups because the checker misses recessed sockets; its interface evidence explains them without overriding the checker.
- The adapter treats the deep underside sockets of `22885`, `67329` and `47457` as potential stud evidence. Inspect other unsupported interfaces yourself; never raise global tolerances to make a model pass.

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/cards/snot.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/snot-construction/references/docs-agent-cards-snot.md)
- [docs/agent/guides/snot.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/snot-construction/references/docs-agent-guides-snot.md)
- [docs/agent/reference/snot-interfaces.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/snot-construction/references/docs-agent-reference-snot-interfaces.md)
- [examples/parrot/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/snot-construction/references/examples-parrot-README.md)
- [examples/boombox/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/snot-construction/references/examples-boombox-README.md)
- [examples/boombox/design-brief.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/snot-construction/references/examples-boombox-design-brief.md)
