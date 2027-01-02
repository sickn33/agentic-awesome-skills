# ldraw-vehicles

## Start with a silhouette and the defining parts

Record era, purpose, character and viewing scale. Choose the arrangement (low bonnet/cabin/deck, cab-forward commercial body, separate cab/load bed…) and say what distinguishes this vehicle from a generic wheeled box.

For a road vehicle: **X across, -Z forward, negative Y up, Y=0 at the road.** Keep one master layout of tyre centres, axle stations, track, wheelbase, overhangs, body width, sill height, glazing base, roof height and cabin/bed boundaries. **Choose wheels before chassis and bodywork**: the tyre envelope constrains everything around it.

| Decision | What to establish |
|---|---|
| Scale | four-wide compact, six-wide town/display, eight-wide detailed, or a deliberate alternative; whether a real figure must fit |
| Stance | track vs body width, tyre diameter, ground clearance, wheelbase, overhang balance |
| Major masses | bonnet length, windscreen rake, cabin position and height, rear deck or cargo volume |
| Surface language | a few related curves/slopes; deliberate transitions through nose, shoulders and tail |
| Identity | one strong front light/grille treatment and two supporting features |
| Palette | body, roof, trim, chassis, metal, glass, head/tail lamps; broad surfaces quiet |

Ratios (length/width, wheelbase/length, roof height/length) are comparisons to your subject, not pass/fail rules. Decide early whether the cabin is display glazing or must take seats, controls, a driver, headroom and access.

```sh
./ldraw-agent vehicle list
./ldraw-agent vehicle wheels
./ldraw-agent vehicle details
./ldraw-agent examples --family vehicle --details
./ldraw-agent design palettes heritage-racing
./ldraw-agent vehicle plan grand-tourer --output output/tourer.plan.json
```

`vehicle plan` exports an ordinary plan plus `tourer.plan.brief.json`: an editable starting point, not a substitute for designing the requested vehicle. Change brief and source together.

## Choose dedicated parts before building substitutes

- Compare whole vehicles for silhouette, then query one role at a time (cab, bogie, wing, engine, hull) ([find-constructions-and-parts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/find-constructions-and-parts/SKILL.md)). `discover parts SAVED_SEARCH.json` exposes the fittings used in matched constructions.
- Use real seats, steering wheels, windscreens, mudguards, motorcycle frames, boat hulls, engine housings, printed instruments and cargo containers where they suit the design. Reserve their envelopes and build to their interfaces; do not fill every area with bricks first and decorate around it.
- Real-set vehicle details (each with a guide and inspection board): studs-forward tiled leg shield (S01), rounded roof edges on brackets (S09), sideways round drive cover (05), grille built flat on a pin mount (08), sideways exhaust manifold (S02), upside-down train belly (S15), Technic-mounted lamp cluster (04). `./ldraw-agent examples --family submodel --details vehicle`; S15 and 04 need `--scope inspiration`.

```sh
./ldraw-agent vehicle details driver-cockpit --output output/cockpit.plan.json
./ldraw-agent vehicle details cargo-chest --palette desert-utility --output output/load.plan.json
./ldraw-agent part-board 4079 3829c01 3039p34 30150 --outdir output/vehicle-fittings
./ldraw-agent search parts 'boat hull' --limit 8
```

| Detail recipe | Real fittings | Assembly contract |
|---|---|---|
| `driver-cockpit` | 4079 seat, 3829c01 steering stand/wheel, 3069bp25 dashboard | 2×6 floor; base underside Y=0 |
| `pilot-cockpit` | 4079 seat, 4592/4593 control stick, 3039p34 instruments | 2×8 floor; front -Z |
| `wing-mirror` | 4070 side-stud mount, 3070b mirror tile | recessed stud at Z=-6; tile face Z=-14; yawed outward |
| `cargo-chest` | 30150 open chest | 3×4 pallet; half-stud centre offset on an even-width deck |
| `navigation-lights` | paired trans red/green round lamps | four-stud crossbar; port -X red, starboard +X green |
| `jet-engine-pod` | 4868b shell and 4869 core | common origin; mount plane Y=0, body hangs to Y=46 |

These export plans with explicit anchors; `ldraw_tools.vehicle_details.detail_module()` composes them in Python. A displayed seat does not establish minifigure fit: check cushion, back, knees, reach, headroom and roof access together.

## Build from the inside out

1. Test one axle with both wheels: rim orientation, retention, tyre seating. Turn the opposite side with a proper rotation, never a reflection.
2. Join the axle stations with a bonded narrow spine; cross plates bridge seams outside the tyre space. No full-width floor through the wheels.
3. Reserve both wheel wells; add real fenders or supported brick-built arches. A hollow fender's bounding box is not its clearance.
4. Establish a continuous shoulder/sill line and coherent bonnet-to-cabin transitions; slopes with measured sockets and real support.
5. Fit glazing and any interior before closing the roof. Windscreen rake, roof width and overhang are one composition; no tall plate stack posing as a sports-car cabin.
6. Add supported front/rear fascias and restrained details (paired headlights, red tail lamps, grille, bumpers, mirrors, handles, exhaust). Every sideways tile needs a real side-stud interface.
7. Cap selected broad surfaces with long tiles or curves; leave studs only where they support something or add deliberate character.
8. **Run the silhouette pass** (below).

Expose chassis, axles, body, cab and fascias as separate sections. Author new body families around measured wheel interfaces; never stretch existing plans. Technic chassis: [technic](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/SKILL.md).

## Open renders and make a design revision

Review front three-quarter, true side, front, rear, top and underside (cab/bed separately if the roof hides it):

- Does it read as this vehicle at thumbnail size? Does the stance suit its purpose?
- Is the side profile coherent from bonnet through glazing and roof to tail? Are overhangs, arches and clearance convincing together?
- Are front and rear designed (lamps, grille, bumper depth)? Do roof, glazing, interior and width agree at this scale?
- Clean seams and an organized palette? Remove random stripes, excess studs, oversized roof lips, unrelated trim.
- Tyres clear of arches, sills and underbody; paired wheels aligned; both sides inspected.
- Boats: hull/helm proportions, deck access, floor vs waterline. Motorcycles: frame/fairing fit, wheel alignment, handlebars, saddle and luggage clearance. Aircraft: [aircraft](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/aircraft/SKILL.md).

Record image paths, findings and revisions. Keep `physical_validity: not_proven`; state untested rolling freedom, strength, driver fit and availability.

## Soften blocky silhouettes (mandatory)

Required for every vehicle (cars, trucks, buses, motorcycles, boats and ships, aircraft and spacecraft, System bodywork on a Technic chassis). Straight-edged parts give a stepped outline: once the construction builds and its first review is open, round off blocky edges with SNOT where the subject is rounded.

**1. Inspect the outline at thumbnail size** (front, back, side, top). Use a fresh output directory. Compare all four views and check existing side-stud faces with a stud map. AAS revised the view list on 2027-01-01.

```sh
bin/ldraw-xray render output/TASK/review/model.mpd --view front --view back --view right --view top \
  -o output/TASK/xray/silhouette-before
bin/ldraw-xray mosaic output/TASK/xray/silhouette-before/manifest.json \
  --output output/TASK/xray/silhouette-before/mosaic.png
bin/ldraw-xray render output/TASK/review/model.mpd --section NAME.ldr --stud-map --view home \
  -o output/TASK/xray/NAME-studs
```

List the stairs and hard corners: nose and tail, roof and shoulder edges, bonnet-to-windscreen and cabin-to-tail transitions, wheel arches and fenders, wing leading edges and tips, nacelles, pods, engine housings, bow, stern and bilge, canopy surrounds, fuel tanks, fairings.

**2. Decide where rounding makes sense.** Round what the subject rounds; keep square box bodies, cargo containers, deliberately faceted designs, flat functional faces (doors, decks, ramps) and details too small for the scale. Never trade function for shape: keep wheel and steering clearance, swept space of moving parts, figure access and every real attachment. Prefer a few large curves on primary edges.

**3. Round with SNOT.** Each curve needs a real stud behind it (side-stud brick, bracket, `under` seat or jumper offset). Read the lesson first (`./ldraw-agent knowledge show ID`):

| Blocky feature | SNOT technique | Parts | Lesson |
|---|---|---|---|
| Long body or roof edge | brackets along the edge, studs out, carry curved-top bricks on their sides; tile their flat tops | `6081`, `6091` on `44728`, `2436b`, `99780` | `10258-rounded-roof` |
| Pointed or tapered nose | studs-up core one stud narrower; triple-curved wedges hung sideways on side-stud bricks; curved and cheese slopes on top; cone tip on an axle | `43712`, `61678`, `54200`, `30414` | `5892-snot-nose` |
| Rounded pod, nacelle or hull top | two curved slopes back to back along the centreline | `15068` | `halcyon` |
| Curved hull skin over a frame | Technic connectors and axle-hole round plates carry plate skins shaped by curved bricks | `4032a`, `30165`, `30602` | `b-wing-6208#side-shell` |
| Smooth panel or shield | studs-forward column under a tiled skin, capped by a triple-curved wedge | `99206`, `47753` | `10298-vespa-leg-shield` |
| Ship hull side and bilge | hull wall built flat in its own section and stood on its side | — | `10294-hull-panels#s17-10294-titanic-hull` |
| Chin, belly or overhang | inverted slope hung under a plate with `under`; inverted curved slopes | `3660b`, `32803` | `recipe-inverted-nose` |
| Engine exhaust or nozzle | round bricks and dishes on axle-pin supports | `3941`, `4740`, `43093` | `b-wing-6208#exhaust` |
| Small corners and tips | corner-round and round tiles; round-ended plates turned about one stud | `25269`, `27925`, `98138`, `14769`, `35480` | `cat` |
| Side faces and vertical edges | curved slopes on side studs | `11477`, `50950`, `61678`, `93273`, `24309` on `30414`, `87087`, `52107` | SNOT card |

- Curved slopes have sockets only under their flat end. Read `./ldraw-agent part CODE`, name the `socket`, check `mated` in the `--report` seats, choose `roll` so the curve faces outward, confirm in a render.
- Build a curved skin as its own upright module, seated with `socket_at` and `roll`. Five plates (40 LDU) equal two studs where grids meet.
- One curve family and palette per surface; tile the flat studs of curved-top bricks; cover bare side studs.

**4. Check and record.** Rebuild and review; fix new `appearance.exposed_side_studs`, `appearance.deep_overlap` and `assembly.floating_group` warnings, and recheck wheel arches and moving parts. Render the same views as `xray/silhouette-after` and compare with the before board at thumbnail size; repeat until the primary edges read as intended. Both boards are visual evidence (label the first as an intermediate revision). In the final response, state which edges were rounded and which were deliberately left square, and why.

## Worked reference: Ferrari F40 SNOT bodywork

`examples/ferrari-f40/` labels all 74 sections of the supplied `10248 Ferrari F40.ldr` (searchable gallery `index.html`, annotated `ferrari-f40.mpd`). The complete car in `main.ldr` (1,156 direct parts, 83 steps) does **not** reference the other 73 sections: they are saved construction callouts, and they differ from the flattened car (the body-mount callout uses a `60897` clip where main step 13 uses `4085c`).

| Study | Parts / stages | Lesson |
|---|---:|---|
| `studies/body-mount` | 5 / 4 | combine bracket, side-stud and clip interfaces in one compact mount |
| `studies/door-rail` | 6 / 2 | repeat brackets behind a thin visible trim strip |
| `studies/rear-lamp` | 8 / 4 | put a lamp and grille on perpendicular faces |
| `studies/window-louver` | 5 / 3 | repeat a small glazing module on stepped planes (40 LDU longitudinal, 8 LDU vertical in this source) |
| `studies/fascia-core` | 6 / 3 | separate sideways panel mounts from structural support |

```sh
./ldraw-agent build examples/ferrari-f40/studies/rear-lamp/scene.plan.json \
  --output output/ferrari-rear-lamp.mpd
./ldraw-agent inspect output/ferrari-rear-lamp.mpd --contacts all
```

- Import a study's attributed `source.mpd` as an asset or include its plan; `source_origin` is a frame, not a connector. Recheck interfaces in the new parent.
- The complete car keeps **25 body-overlap errors** (up to ≈ 2.504 LDU) and 14 rounded non-rigid matrices: whole-car inspiration only, not a reusable checked car. The five studies pass checks with one optimistic connection group each and need no rotation repairs.

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/guides/design-models.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles/references/docs-agent-guides-design-models.md)
- [examples/ferrari-f40/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles/references/examples-ferrari-f40-README.md)
- [examples/ferrari-f40/visual-review.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles/references/examples-ferrari-f40-visual-review.md)
