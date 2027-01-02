# ldraw-technic

## Work in this order

1. **Frame:** beams joined at two holes per joint, or with an L-liftarm or a triangle. One pin per joint is a hinge.
2. **Shafts:** each axle in round holes of the frame, with a bush or keyed part on each side so it cannot slide out.
3. **Gears and links** at exact mesh distances; pivots on frictionless pins.
4. **Wheels**, then panels and System cladding; hoses last ([flexible-parts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/flexible-parts/SKILL.md)).

Before placing parts, write down the silhouette, main dimensions in studs, where loads go and where the body attaches. Design skeleton and visible body together: a body built first leaves no room for joints. Lay out shaft lines and gear pairs on the stud grid first. Put a repeated or left/right assembly in its own section and place it twice; the other side takes `"mirror": "x"` (a worm cannot be mirrored: author that side by hand).

## Find parts and ports

```sh
./ldraw-agent technic parts --role member --top 25   # most used beams and connectors; also gear, connector, shaft, wheel
./ldraw-agent technic parts --query "liftarm bent"
./ldraw-agent part 32140 3648b 2780                   # ports of several parts in one call
./ldraw-agent technic gears 8 24                      # pitch radii and mesh distances
```

`part` lists `technic_ports`: holes `hole-N` (`pin_hole` or `axle_hole`), pin halves `grip-N` and axles `shaft`, each with centre, axis and length. About 1,600 Technic parts have ports. Port tables of the most-used parts: [ports-and-contracts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/ports-and-contracts/SKILL.md).

## Place parts by their ports

AAS updated the placement arrays and bevel example on 2027-01-01. Use each array as a step in the plan. For a pin or axle in a hole, `side` specifies where the rest sticks out.

```json
[
  {"id": "rail", "ref": "32524.dat", "colour": 71, "at": [0, 0, 0], "orient": {"up": "+X", "x": "+Z"}},
  {"id": "pin", "ref": "2780.dat", "colour": 0, "on": {"to": "rail", "hole": "hole-0", "pin": "grip-0", "side": "+X"}}
]
```

To join a beam instead, keep the rail and omit the standalone pin at hole 0 so the inserted pins have free holes. The tool inserts one pin per pair (`IDENT-pin-0`, …): friction `2780` by default, `"pins": "3673.dat"` for a pivot, `"pins": false` for none:

```json
{"id": "arm", "ref": "32316.dat", "colour": 72, "join": {"to": "rail", "holes": {"hole-0": "hole-0", "hole-1": "hole-1"}, "side": "+X"}}
```

An axle and the parts on it, each flush against the last:

```json
[
  {"id": "axle", "ref": "3706.dat", "colour": 0, "on": {"to": "rail", "hole": "hole-3", "pin": "shaft", "end": "-X", "past": 20}},
  {"id": "bush", "ref": "3713.dat", "colour": 71, "on": {"to": "axle", "hole": "hole-0", "pin": "shaft", "next_to": "rail", "side": "-X"}},
  {"id": "gear", "ref": "3648b.dat", "colour": 7, "on": {"to": "axle", "hole": "hole-2", "pin": "shaft", "next_to": "rail", "side": "+X"}}
]
```

| Field | Effect |
|---|---|
| `end` + `past` | that end of the axle stands `past` LDU beyond the face of the holed part (0 is flush) |
| `next_to` + `side` | the part sits flush against that neighbour, on that side, along the axle |
| `slide` | moves along the axis |
| `roll` | turns about the axis (a cross hole tries 45° itself) |
| `flip` | turns a holed part end for end |

`join` also places a whole section: name the hole of a part inside it, `"holes": {"hole-2": "mount/hole-0"}`. A failed seat names the fit rule that failed and lists both parts' ports.

## Dimensions

- Hole pitch is 20 LDU (one stud). A beam is 20 thick, a thin liftarm 10. An axle N long is 20 × N LDU.
- Technic bricks have their holes 10 below the top; two plates between bricks put their holes 40 apart.
- Parallel gears mesh with axes 1.25 × (teeth A + teeth B) LDU apart. On whole studs: 8+8 (1 stud); 8+24, 12+20, 16+16 (2); 8+40, 12+36, 24+24 (3); 24+40 (4); 40+40 (5).
- In the [90° corner example](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/examples/recipes/technic-bevel-corner.mpd), each 12-tooth double bevel (`32270.dat`) sits 20 LDU from the shaft crossing. Its nominal pitch radius is 15 LDU. A worm meshes a gear whose axis passes 10 LDU + its pitch radius from the worm's axis.

## What the build checks

| Code | Meaning and fix |
|---|---|
| `technic.through_solid` (error) | A pin or axle crosses plastic where there is no hole: move it onto the hole. |
| `technic.cell_overlap` (error) | Two members fill the same space: lay one beside the other. |
| `technic.invalid_seating` | A pin or axle is at a hole but not seated; the rule named says why. Fix it even when it is only a warning. |
| `technic.occupied_hole`, `technic.occupied_span` | Two parts claim one hole or one stretch of a shaft: move one along the axle. |
| `technic.incomplete_grip`, `technic.misaligned` | Half a pin grip is in the air (add a layer or use a 3/4 pin `32002`); a pin or axle is 1.5–5 LDU off a hole's axis (seat it with `on`). |
| `technic.loose_axle` | The axle can slide out: a bush or keyed part against the bearing, or an axle with a stop. |
| `technic.open_pin` | A pin sticks out into the air: seat a part on it or remove it. |
| `technic.gear_gap`, `technic.gear_clash` | Gears are off their mesh distance by the LDU stated. |
| `technic.locked_shaft` | A meshing gear is fixed to the frame: run its axle in round holes. |
| `technic.unsupported_shaft`, `technic.overhung_gear` | A geared shaft runs in no bearing, or its gear is more than two studs from one. |
| `technic.unbraced_mesh` | The two shafts of a mesh sit in different frames: carry both in one beam. |
| `technic.thrust_unbacked` | Nothing backs a worm along its axle: put a bush or beam flush against it. |

Seating rules, contracts and the known limits of these checks: [ports-and-contracts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/ports-and-contracts/SKILL.md).

## Declare what should move

Add a `mechanism` to the section, beside `steps`. For the axle above:

```json
{"ground": "rail", "input": "axle", "outputs": ["gear"]}
```

- `build` checks that the input can turn and each output moves with it (`technic.mechanism_locked`, `technic.mechanism_uncoupled`); an output that moves on its own is `technic.mechanism_loose`.
- `"dof": N` states the expected degrees of freedom (`technic.mechanism_dof`).
- `"pivots": [["arm", "rail"]]` lists pairs that must turn about each other (`technic.pivot_locked`).
- `./ldraw-agent technic trace PLAN` prints the rigid groups, joints and gear meshes. The check reads the built pose; nothing is animated. Animated studies: [motion-studies](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/motion-studies/SKILL.md).

## Good practice

- **Frames:** two pins per joint (`join` with two hole pairs), an L-liftarm (`32140`, `32526`) or a triangle. A rectangle of single-pin joints is a parallelogram and folds.
- **Pivots:** a frictionless pin (`3673`, long `32556`) or an axle in round holes. Friction pins (`2780`, `6558`) lock: use them for structure.
- **Shafts:** run each axle in round holes of one rigid frame, in two bearings when you can, with a bush (`3713`, `32123a`) or keyed part against each outer face. An axle in a cross hole of the frame cannot turn.
- **Gears:** place a pair only at its mesh distance, both shafts in the same beam or frame, each gear within two studs of a bearing. Back a worm on both sides.
- **Modules:** build a repeated or mirrored assembly once in its own section and `join` it to the frame by its holes.
- Start from a recipe: `./ldraw-agent knowledge search 'technic gear pair'` (the `technic-*` recipes are listed in [write-plans](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans/SKILL.md)).
- Do not write your own checker or geometry script. If a check looks wrong, say so in your report.

## Mount the body

- Technic bricks (`3700`, `3701`, `3894`) carry studs on top and holes through their sides: a System body sits on their studs.
- A half pin with a stud (`4274`) in a beam hole gives a single stud for a tile or plate.
- Panels (such as `64782`) and fairings hang on pins and axle-pins: seat the pin in the frame first, then the panel on it.
- Keep the skeleton's main lines clear and the palette controlled; reserve real mounts for panels. Compare all seven views and a thumbnail; fix proportions and unsupported mounts before decoration. A vehicle body clad in System bricks also gets the mandatory silhouette pass ([vehicles](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles/SKILL.md)).

## Choose a construction by function

| Intended feature | Pattern | Skill | Starting example |
|---|---|---|---|
| Visible drive route | parallel gears: keep shaft lines and tooth planes | [transmissions](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md) | W16's three crankshafts |
| Drive around a corner | bevel train: support each shaft, retain the drum | [transmissions](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md) | Defender winch |
| Slow adjustment | worm drive: wheel beside the finite threaded span | [transmissions](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md) | Mustang rear adjuster |
| Split an axle or drivetrain | differential: carrier, side gears, spider | [transmissions](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md) | Defender differentials |
| Route drive past obstacles | Cardan shafts: centres, yokes, crosses, phasing | [transmissions](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md) | Defender propshafts |
| Select a transmission path | driving rings: loose vs axle-locked gears | [transmissions](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md) | Defender four-speed |
| Compact visible reciprocation | cam followers above phased cams | [engines](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/engines/SKILL.md) | Defender inline-six |
| Recognizable crank engine | slider cranks: rods, crank and guides distinct | [engines](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/engines/SKILL.md) | Chiron W16 |
| Independent wheel corners | wishbones and shocks on real mounts | [suspension-steering](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/suspension-steering/SKILL.md) | Defender suspension |
| Steerable front axle | rack, tie rods and knuckles | [suspension-steering](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/suspension-steering/SKILL.md) | Defender steering |
| Raise a platform level | four-bar lift: matched arms and pivots | [lifts-and-linkages](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/lifts-and-linkages/SKILL.md) | Chiron rear wing |
| Indexed control detail | paddles and pawls with hinges, return, detent | [lifts-and-linkages](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/lifts-and-linkages/SKILL.md) | Chiron stepper |

These are patterns, not permitted subjects: a car's wing linkage can teach a cargo lift. The starting examples are real-set extracts placed by coordinates: read them for proportions and part choices, then build with ports.

## Find references in real sets

```sh
./ldraw-agent knowledge search 'rack and pinion steering'
./ldraw-agent search submodels 'steering rack'
./ldraw-agent discover search submodels 'a compact braced chassis frame' --construction technic-structure --engine fts --limit 5
```

`search submodels` reads official section titles; `discover` ranks and prepares them ([find-constructions-and-parts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/find-constructions-and-parts/SKILL.md)). Inspect a reference's parent: it often supplies what the section lacks (the pinion for a steering rack, the bearings for a gearbox).

## Construction studies transferred from ldraw-mecha

`examples/technic-studies/` adapts Technic knowledge from [ldraw-mecha](https://github.com/anteloc/ldraw-mecha/tree/v0.5.0) (CC BY-SA 4.0; the 42083/42110 models credit Philippe Hurbain [Philo], CCAL 2.0). They are construction references, not verified builds or `mechanism export` entries. For editable reviewed builds use `./ldraw-agent examples --family mechanism` and `--family technic`.

| Study | Learn | Keep the qualification |
|---|---|---|
| Chiron W16 (`42083 - engine.ldr`) | multiple crankshafts, paired rods, repeated banks | 16 pistons on three crankshafts despite its V8 label; preview hides fixed parts |
| Defender drivetrain (`42110 - main.ldr`) | differentials, Cardan shafts, steering, selectors, cams, drum drive | fixed suspension height, approximate hub spin, no rope/pawl action |
| Standalone Defender suspension | wishbones, shocks, corner interfaces | full droop; add the omitted rack-side pin holders and Cardan supports before reuse |
| Chiron lift and selectors | parallelogram lift, pawls, staged selection | fixed upper pivot assumed; gearbox study adds two 12T gears |
| Mustang discovery audit (`10265-1_B-Model.mpd`) | finite worm engagement; investigating missing contacts | crank-to-frame coupling unresolved; rounded rotations hide axle contacts |

Prepare a bounded study from the local annotated source, then populate its operation notes and open the build pages:

```sh
./ldraw-agent mechanism prepare data/models-annotated/42083-1.mpd \
  --section '42083 - engine.ldr' --title 'W16 construction study' \
  --outdir output/w16-construction-study --views home top \
  --normalize-rotations --repair-bfc-comments
```

Preparing is not an export approval. A useful smaller adaptation is one W16 bank on a new engine stand, with its drive and supports supplied deliberately. From the suspension extract, copy the idea (100-LDU outer arms, 80-LDU coupler attachments, guided knuckles, matching half-shafts, real shock eyes) after measuring the target parts.

## Contracts and motion

A section's `structure` contract names joints that must exist and their assembly order; a `mechanism` contract states what should move ([ports-and-contracts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/ports-and-contracts/SKILL.md)). Animation and travel studies are optional and use the separate ldraw-mecha project ([motion-studies](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/motion-studies/SKILL.md)).

## Subskills

Read the one that matches your task:

- [transmissions](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md): Technic drive paths: parallel gear trains, bevel trains and winches, worm-driven adjustment, differentials (carrier, side gears, spider), Cardan shafts and U-joints, selectors and driving rings, with worked references (worm-drive support module, differential in an axle frame, 42075 differential rear axle with U-joints mounted tilted) and mechanism export. Use when building a gearbox, gear train, winch, worm drive, differential, drive shaft or selector.
- [engines](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/engines/SKILL.md): Technic engines and reciprocating constructions: crank-and-connecting-rod engines, cam followers and how to integrate an engine's appearance, with worked references (single-cylinder piston and crank, 42050 V8 crank train under the cylinder banks) and mechanism export. Use when building a piston engine, crankshaft, connecting rod, cam or follower.
- [suspension-steering](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/suspension-steering/SKILL.md): Technic suspension and steering: suspension corners, shocks and their fixed mounts, rack steering, and combining steering, suspension and drive, with worked references (steering rack carriage, 8081 steerable front axle whose pinion lives in the parent). Use when building a suspension, shock absorber mount, steering rack, steerable axle or a driven steered corner.
- [lifts-and-linkages](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/lifts-and-linkages/SKILL.md): Technic lifts, links and indexed controls: orientation-preserving (parallelogram) lifts, paddles, pawls and indexing, and the surroundings a mechanism needs to work. Use when building a lifting arm, four-bar linkage, lever, ratchet, pawl or indexed control.
- [motion-studies](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/motion-studies/SKILL.md): Mechanism relations and the optional motion study: interface graphs, partitioning parts by rigidity, choosing inputs, gear and joint relations in the correct frame (carriers, differentials, Cardan joints), technic trace, and the separate ldraw-mecha animation project, with the supported 8:24 gear-drive starter and its validation. Use only when a brief asks to show or verify motion; static mechanisms are checked by the build.
- [ports-and-contracts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/ports-and-contracts/SKILL.md): Reference for measured Technic interfaces: naming intended connections, where ports come from (reviewed and derived), seating rules, real lengths and dimensions, checking mechanisms in the built pose, structure contracts (required_joints, assembly, require_rigid, joint scope, retained_axles), the automatic Technic checks and their known limits (old submodels, mirroring, missing recipes, hoses, pivots), the mechanism part inventory, and the port table of the 148 most-used Technic parts. Use when looking up a Technic part's ports, writing a structure or mechanism contract, or interpreting a technic.* diagnostic in depth.

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/cards/technic.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/references/docs-agent-cards-technic.md)
- [docs/agent/guides/technic.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/references/docs-agent-guides-technic.md)
- [examples/technic-studies/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/references/examples-technic-studies-README.md)
