# ldraw-transmissions

## Parallel gear trains

The W16 (`42083 - engine.ldr`) has three meshes: input 20T to central-crank 12T, then central 24T to each of two lower-crank 24T gears. The first pair uses double-bevel parts on **parallel shafts**; a part's name does not determine the arrangement.

| Pair | Centres (section coordinates) | Plane | Spacing |
|---|---|---|---:|
| Input `83` → central `82` | (0,90,-40) → (0,50,-40) | Z=-40 | 40 |
| Central `68` → lower `84/16` | (0,50,200) → (-36,98,200) | Z=200 | 60 |
| Central `68` → lower `85/16` | (0,50,200) → (36,98,200) | Z=200 | 60 |

- The lower gears are 72 LDU apart, so they do not mesh with each other. Offsets of 36 and 48 LDU give the 60-LDU centre distance: a useful nonrectangular shaft layout. Preserve the real support locations.
- Pitch radius `1.25 * tooth_count` LDU is a shortlist calculation for the reviewed profiles; then inspect the actual gear type, tooth plane, thickness, bushes and support stack. Do not apply it to every bevel, worm, rack or turntable.
- About common +Z axes, output/input increments are -5/3 (input→central) and -1 (central→lower). Discovery may reverse local axes: state axis conventions before quoting a ratio.

## Bevel trains and winches

The Defender routes a vertical knob shaft through a longitudinal intermediate shaft to a transverse drum: **two 12T/12T bevel meshes and three rotating shaft groups**. Preserve the tooth/apex geometry at each turn, with bearings and retention on every shaft. A change of direction lets an accessible control drive an output on another face of the model.

Separate drum, ratchet, pawl, rope and hook roles in the brief. The source rotates the drum while rope, hook and pawl stay static: it does not establish winding, load holding or one-way engagement. For a new crane or winch, supply those parts and describe unreviewed action honestly.

## Worm-driven adjustment

- A single-start worm (`4716.dat`) turns its wheel with ratio magnitude `1 / teeth`.
- Its thread is finite: the source detector accepts contact stations within ±16 LDU along the worm's local Z, inside thread geometry reaching about ±20. These are detection bounds for this part, not mounting tolerances.
- Check perpendicular axes, distance, wheel midplane and thread overlap: a correct distance between infinite axis lines can still put the gear beyond the thread.
- Back the worm on both sides against thrust (`technic.thrust_unbacked`). Friction, backdriving and self-locking are not established.
- The Mustang's worm adjuster connects a knob/axle, worm, 8T wheel and liftarm cranks, but the cranks' link to the rear frame is unresolved: not a solved ride-height recipe.

### Worked reference: worm-drive support module

From `42042-1_Tower-Crane.mpd` / `42042 - spoolwormgear.ldr` (14 placements, 3 steps). Liftarms and cross blocks are the fixed structure; the worm shaft and the 8-tooth gear axle move; the winding drum and cable belong to the parent `42042 - tower.ldr`. Preserve the worm/gear placement, bush stack and thin-beam layer; copy the support geometry as a unit. No load-holding claim.

```sh
./ldraw-agent mechanism export worm-drive --outdir output/my-worm-drive
./ldraw-agent build output/my-worm-drive/scene.plan.json --contacts none --output output/my-worm-drive/my-worm-drive.mpd
```

## Differentials

- Treat the **carrier, two side gears and carrier-mounted spider** as separate roles. The carrier supports the spider axis; side shafts leave through bearings and need retention.
- For the ideal symmetric Defender arrangements, the carrier angle is the mean of the side angles about common axes. That explains the layout; it says nothing about traction or torque split.
- Do not glue the three coaxial shafts together, and do not replace the mechanism with two independent wheel axles.
- There is no differential recipe: the spider gear's post is not a port. Adapt a reviewed module and check the result.

### Worked reference: differential in an axle frame

From `42083-1.mpd` / `42083 - frontaxlediff.ldr` (29 placements, 4 steps). An open rectangular frame and beam mounts are fixed; carrier, internal bevels, axle outputs and drive gears move; the parent `42083 - frontaxle.ldr` supplies axle, wheels and chassis. Retain the internals, axle insertion depths and frame; place the whole module first and adapt its exterior supports. Input/output behaviour is not analytically verified.

```sh
./ldraw-agent mechanism export differential --outdir output/my-differential
./ldraw-agent build output/my-differential/scene.plan.json --contacts none --output output/my-differential/my-differential.mpd
```

### 42075 differential rear axle with U-joints, mounted tilted

An **inspiration** study (63 parts; `manual export` blocked because the shock child is a generated spring mesh of raw polygons). Steps: the differential with 12-tooth bevels (2); the input double bevel and a U-joint entering the differential in its open 7×5 frame (3); cross blocks and axles forming hub frames and half-shafts (5); the shock child (7). The parent places it with matrix `-1 0 0 / 0 0.932 -0.363 / 0 -0.363 -0.932` (about 21° about X plus a half turn).

- Keep the differential frame, U-joint input and half-shafts together.
- Derive the tilt for your chassis instead of copying the matrix: the tilt sets the input shaft angle.
- Replace the generated spring mesh with a real shock absorber part. Suspension travel and U-joint angles were not checked.
- Replay its board: `./ldraw-xray board run examples/submodel-atlas/recipes/02-42075-rear-axle.json --output output/boards/02-42075-rear-axle`.

## Cardan shafts

- A joint has two yokes and a cross with different axes. Measure the joint centre, shaft lines and fork orientations; do not infer them from an axle's bounds. Leave space around both forks and adjacent axle tips.
- The Defender's propshafts pair joints with parallel end shafts, equal bends and matched intermediate fork phasing; that cancels the speed variation at the far end (the middle shaft still varies). It is a routing pattern, not a rule that any two-joint shaft is constant velocity.
- Changing suspension geometry changes joint centres and bend angles: inspect reach, fork phase and the hub interface at the delivered pose. The original hub-spin projection is approximate, not a constant-velocity recipe.

## Selectors and driving rings

- Constant-mesh gears spin freely on a shaft until a driving ring engages their clutch faces. Identify free gears, axle-locked gears, shaft joiners, sliding rings, extensions, forks and stops before reusing a gearbox.
- The Defender four-speed alternates two rings across four states. Ring A sits at +10 LDU toward first gear in the source; neutral and opposite are -10 and -20 from that pose. Setting every slider to a guessed neutral changes the assembly.
- Keep ring travel and fork space clear in the enclosure. The fork follows an arc while the ring follows a line: a plausible final picture does not prove engagement through the lever's travel.
- The Chiron gearbox study has a four-position first stage with a second-stage carry, but contains **395 retained source parts plus two added `32270.dat` gears** (`R/S6_12T`, `R/S5_12T`): a qualified reconstruction. Learn its packaging and selector topology, not its animation timing.

## Reuse a mechanism module

1. Read its build manual (`index.html`) and parent context first.
2. `mechanism export NAME --outdir DIR` writes a `scene.plan.json` placing the whole module with a proper transform. Its `source_origin` is a positioning frame, not an asserted connector.
3. Edit the plan to place the module, or the bundled `source.mpd` to adapt internal parts; keep changes reproducible and inspect the combined model. The module's `generate.py` rebuilds the placement with source/geometry checks but no mechanism analysis.
4. Operation notes interpret source and images: no movement simulation, load rating or physical operation is certified.

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/guides/mechanism-patterns/transmissions.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/references/docs-agent-guides-mechanism-patterns-transmissions.md)
- [examples/worm-drive/GUIDE.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/references/examples-worm-drive-GUIDE.md)
- [examples/differential/GUIDE.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/references/examples-differential-GUIDE.md)
- [examples/42075-differential-axle/GUIDE.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/references/examples-42075-differential-axle-GUIDE.md)
