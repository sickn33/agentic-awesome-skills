# ldraw-motion-studies

## Start

```sh
./ldraw-agent knowledge search 'worm drive support'
./ldraw-agent examples --family mechanism
```

Read the returned lesson and limits: a rack carriage can need a parent pinion, a gearbox cutaway can lack bearings. Pattern skills: [transmissions](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md), [engines](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/engines/SKILL.md), [suspension-steering](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/suspension-steering/SKILL.md), [lifts-and-linkages](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/lifts-and-linkages/SKILL.md).

**Static vs motion.** For a static construction, review pose, connections, supports, clearance and assembly sequence with the build checks and `technic trace`. Scope fixed-rigidity contracts to stationary supports; joint scope can test named moving-part mounts in one pose; never require a complete mechanism to be rigid. When motion is requested, build the interface graph below, then animate it with ldraw-mecha. Test off-rest configurations and asymmetric inputs. Rendered poses alone do not verify travel, engagement or strength.

## Starter: supported gear drive

`examples/gear-drive/` is an original 23-part 8:24 drive: a fixed base with bonded bearing rails, two 8L axles, four round bearings, gear stops and outer retaining bushes. One input drives the output at `-input/3`.

```sh
.venv/bin/python examples/gear-drive/build.py --output output/my-gear-drive
./ldraw-agent review output/my-gear-drive/gear-drive.mpd --contacts none --views home front top
./ldraw-agent technic catalog --model output/my-gear-drive/gear-drive.mpd --connectors --output output/my-gear-drive/parts.json
```

- Pitch spacing 40 LDU; shaft centres at Y = -62; bearing rails at Z = ±40; gear hubs between half bushes at ±15; outer full bushes at ±60. The 24-tooth shaft (axle and bushes) starts at 7.5° for tooth phase. Rail caps bond each pair of bearing bricks.
- Its three MPD groups deliberately match one fixed frame and two rigid shafts. Never infer rigidity from the hierarchy of an arbitrary imported model.
- `--contacts none` skips contact discovery explicitly; it does not declare the model collision-free.

**Motion evidence.** ldraw-mecha's [`scripts/gear_drive.py`](https://github.com/anteloc/ldraw-mecha/blob/v0.5.0/scripts/gear_drive.py) prepared the motion plan from the same MPD bytes (SHA-256 `7dc910cf…`), and Blender animated it. Reports and posed views are in `examples/gear-drive/motion/`; Nova review records in `examples/gear-drive/review/`.

| Check | Result |
|---|---|
| Source, transforms, BOM | 23 parts, 9 references; Python and LeoCAD BOMs agree |
| Mechanical checks | 25: 14 finite coaxial fits, 10 keyed rigid relations, 1 signed 8:24 phase relation |
| Pure motion | 97 positions across -6π…6π plus 0.731 rad; `output = -input/3` |
| Blender | six diagnostic poses and 33 timeline positions passed, again in a fresh process |
| Tooth surfaces | no crossings in 1,019 samples over -6π…6π at 0.037 rad, zero inward shrink |

Limits: contact discovery is skipped; surface tests do not establish containment, manufactured fit, load capacity or collision freedom between samples; backlash, bush friction and hub clearance are not simulated.

## Find parts and inspect occupied interfaces

```sh
./ldraw-agent technic catalog --family coupling
./ldraw-agent technic catalog 'crown'
./ldraw-agent technic catalog --model MODEL.mpd --connectors --output output/parts.json
./ldraw-agent part 3749
```

Default catalog browsing is metadata-only; `--connectors` adds installed interface and alias evidence. Search tags are not motion profiles. Preserve suffixes such as `3648a`, `3650c`, `85543-f3`.

For each occupied interface record occurrence ID, part-local point and axis, world frame, engaged interval and evidence:

| Interface | Motion to permit or constrain |
|---|---|
| Cross axle in matching cross hole | lock relative twist; establish insertion and axial retention separately |
| Axle in round hole | permit rotation; constrain bearing axis and finite engagement |
| Mixed pin/axle | inspect the section inside each neighbour; one end can be keyed while the other is a bearing |
| Gear contact | constrain phase/ratio in the carrier frame; check axes, contact geometry and tooth overlap |
| Link pivot | close pivot centres and preserve link length; keep intended rotation freedom |
| Cam/follower | establish occupied cam hole, surface contact, follower direction and travel |
| Sliding CV coupling | check articulation, shaft phase and finite insertion separately |

Pitfalls:

- LDCad connector axes are local **Y** of the connector frame. Ordinary Technic axles run along part-local X; many gears use local Z. Multiply by the full occurrence matrix: an upright-looking part does not tell you its world shaft axis.
- An alias can change orientation and colour: `6575.dat` wraps `6575a.dat` with a 180° Y rotation. Compose it before using canonical frames.
- Primitive inference can duplicate features or mistake a hole for a male axle. SNAP `rotate`/`slide` flags are placement metadata, not torque transmission.

## Partition by rigidity, then choose inputs

- Build a graph whose edges are **keyed**, **bearing**, **gear mesh**, **pivot**, **slider**, **surface contact** or **unresolved**. MPD names and nesting are authoring organisation, not rigidity.
- Group shafts, keyed gears, bushes and couplings that really move together. Keep bearing supports, differential carriers, planets and followers separate. Include remote couplings and the parts that hold shafts in place.
- Complete shortcuts may contain internal joints: `61903.dat` holds two yokes and a cross. Split a separate copy into documented components, preserving rest geometry, colours, attribution and occurrence mapping.
- Choose independent inputs after closing the graph. A motor-driven differential needs another boundary condition. An animation variable is not evidence of a degree of freedom; keep unresolved freedoms explicit.

## Write relations in the correct frame

Angles are source-pose offsets, in radians, with consistent right-hand axes. Oppositely facing part matrices do not imply opposite rotation. Parallel external gears `Na`, `Nb` on a rotating carrier:

```text
Na * (a - c) + Nb * (b - c) = 0
b = c - Na/Nb * (a - c)
```

`b = -Na/Nb*a` assumes a fixed carrier. Spacing alone does not establish a mesh: check tooth overlap, face direction and contact. Equal differential side gears about the same directed axis:

```text
c = (left + right) / 2
planet_relative = sign * Ns/Np * (left - right) / 2
```

Parent the planet to its carrier; equal side rates give zero relative planet spin while the planet still travels with the carrier. Determine its sign from the selected contact and axis.

A Cardan joint at fixed bend has nonuniform output: `phi = atan2(cos(beta)*sin(theta), cos(theta))`, with continuous phase unwrapping. A correctly phased equal-bend pair can cancel this variation at the final output while the intermediate shaft still varies. Derive the intermediate direction from the two joint centres. Only for a centred double-Cardan assembly on the internal angle bisector can you use `normalize(input_axis + output_axis)` with consistently directed, non-opposite unit vectors. Verify the centring linkage and fork phase separately. AAS clarified this constraint on 2027-01-01.

## Check geometry as well as expressions

- Keep the source pose intact and report fit residuals. Search tolerances are not permission to reshape a model. Preserve phase offsets when driving keyed groups.
- Back each relation with an executable check (rigid, coaxial, rotation, distance) that measures occurrence transforms and closure, including fixed parts. A gear signal agreeing with its own driver proves only program execution.
- Test off-grid angles, both signs, multiple revolutions and asymmetric inputs. When animating, sample the saved timeline with animation active. Deliberately break one coupling and require a failure: a gear animated independently of its keyed axle can pass at rest.
- Finding no body without a cross-body check does not prove sufficient constraints. Reopen the demonstration in a fresh process and assess clearance.
- Record supported motion, unresolved contacts and untested effects separately. `technic check` is for fixed supports, not a motion solver for the whole machine.
- Nominal fit and sampled motion are not physical certification. Animations and `.blend`/`.glb` files are not default deliverables ([review-and-deliver](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/review-and-deliver/SKILL.md)).

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/guides/mechanisms.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/motion-studies/references/docs-agent-guides-mechanisms.md)
- [examples/gear-drive/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/motion-studies/references/examples-gear-drive-README.md)
- [examples/gear-drive/validation.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/motion-studies/references/examples-gear-drive-validation.md)
