# ldraw-spacecraft

## Establish identity and scale

Decide minifigure scale, larger display or microscale. Choose two or three defining masses before details: an X-shaped wing arrangement, a long engine pair, a broad asymmetric cargo hull, a wedge with a raised bridge. For a named fictional ship, study the specific variant and keep its proportions.

Axes for new designs: X width, -Z forward, negative Y up, with an explicit hull or display-stand datum (no wheelbase or road plane). Imported sources may differ: measure before rotating; proper rotations only.

| Family | Main construction decisions | Visual priorities |
|---|---|---|
| Starfighter/interceptor | central spine, wing roots, cockpit, nacelles, landing/display attachments | nose/cockpit balance, thin wing edges, engine spacing, a distinct front silhouette |
| Freighter/shuttle | cargo frame, access corridor, hull panels, ramp, cockpit, landing supports | hull mass, deliberate asymmetry, readable loading access, restrained weathering |
| Capital ship | internal truss, lower hull, paired upper panels, bridge, trenches, engine block | large clean outline, layered silhouette, recessed detail, consistent miniature scale |

## Compare construction sources before selecting one

Write down scale, silhouette, proportions and defining masses first. For a new spacecraft, **compare at least three different source models** when suitable lessons exist (several sections of one model count as one source); record a smaller pool when they do not. For each candidate record the principle it teaches, the role it could serve, scale compatibility and evidence limits. Exporting a complete reference must not decide your outline implicitly; a request to reproduce a named ship can select that source.

```sh
./ldraw-agent spaceship list --limit 8
./ldraw-agent knowledge search 'hull attachment' --family spaceship --diversify source --limit 6
./ldraw-agent knowledge search 'wing root' --family spaceship --diversify source --limit 6
./ldraw-agent examples 'cockpit engine' --family spaceship --details --limit 6
```

Results interleave sources by default (best match per source first); `--diversify none` restores relevance order for a focused study of one source.

| Construction question | Sources worth comparing |
|---|---|
| Curved or perpendicular hull faces | 6208 B-wing bracket/Technic skins; 10283 OMS pod hinged shell; Halcyon fixed side-stud panels |
| Thin wings and roots | 7191 X-wing root and nacelle; 6208 unequal wings and hinge carrier; 30050 micro shuttle wings on clips |
| Cockpit shape and support | 6887 octagonal enclosure; 6208 canopy pod and offset support arm |
| Small hulls with several stud directions | 10030 micro Tantive lengthwise core; 30050 micro shuttle |
| Engine and surface detail | 7191 nacelle; 6208 four-nozzle cluster; 75181 armour panel; 10179 service bay |

Real-set submodels: shuttle OMS pod with a SNOT core under a hinged shell (06), cockpit pod on a revolute pivot (07), micro wings on edge on clips (S16), hull built sideways along its length (S22): `./ldraw-agent examples --family submodel --details spaceship`.

## Study constructions and choose real parts

AAS revision 2027-01-01. Use local `--engine fts` by default. Check Jev availability only with separate approval for transmitting the query and incurring charges. Search separately for whole-ship proportions and each role; `--construction all` finds System skins on Technic frames.

```sh
./ldraw-agent discover search models 'a detailed Star Wars starfighter with wing and engine submodels' --engine fts \
  --construction all --min-parts 300 --max-parts 2500 --limit 5
./ldraw-agent discover search submodels 'a spaceship engine nacelle with a cylindrical shell and exhaust' --engine fts \
  --construction all --max-parts 180 --limit 5
```

Use dedicated canopies and windscreens with their mating rims, printed instrument tiles, seats and sticks, matched wedge plates, curved slopes, brackets, hinge halves, cylinders, dishes, cones, grilles, bars and clips. Keep embedded custom definitions a source needs. Never invent a part ID or replace distinctive forms with rectangular slabs.

## Build surfaces in their own local grids

| Surface role | Source example (6208) | Design lesson |
|---|---|---|
| Fixed perpendicular details | `Center Front`: opposing `44728` brackets, a `2436a` bracket, `52107` side-stud bricks | establish the stud faces before tiles, fins and slopes |
| Curved skin around a Technic core | `Center Side 2`: axle connectors, `4032a` round plates, opposing plate skins | separate the internal attachment system from the visible surface grid |
| Angled armour | `Center Front`: `3937`/`6134` hinge pairs | give oblique panels their own attachment and plane |
| Large wing module | `Center Side 1` carrier and three wing sections | build a thin local wing with a defined root, then orient the whole module |

A rotated module can hold ordinary upright stacks in its own frame; keep that frame readable and distinct from the ship's pose. Combine a few broad wing/hull shapes with small repeated engine and tip details.

## Build from the frame outward

- Reserve cockpit, cargo volume, engine envelopes and attachment space first. Separate spine/truss, cockpit tub, nose, wing roots, wings, engines, hull panels, service details and landing/display supports; record each module's origin, bounds, mounting parts and dependencies.
- Long wings and cantilevered engines need a bonded plate stack or braced frame. Never place a wing or pod because its bounding box touches the hull; keep a bare-frame or root close-up.
- Fixed Technic supports: [technic](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/SKILL.md). Folding wings, ramps or retracting gear: [motion-studies](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/motion-studies/SKILL.md). A static hinge pose does not demonstrate motion.
- Export only the construction you chose: `./ldraw-agent spaceship export SELECTED_KEY --outdir output/my-starship/reference`. An origin frame is not a connector. Export stays blocked for inspiration entries with unresolved source errors.

## Make the design attractive

- Keep the primary hull colour dominant; smaller roles for panel shadows, markings, frame, canopy and exhaust. Differentiate mechanical cores from exterior armour.
- Put fine pipes, clips and grilles in a few recessed service areas; leave broad surfaces quiet. Repeated engine parts, coherent seams and a few deliberate asymmetries beat uniform density.
- Real depth: inset cockpits, layered leading edges, thin outer wing edges, recessed trenches, overlapping armour, concentric nozzles. Avoid thick plate sandwiches at exposed edges. Design the underside, landing feet and display mount with the same care.

## Inspect and deliver

Run normal source and geometry validation and compare BOMs (no car-wheel, flight-physics or symmetry checks are implied). Render home/front/back/right/left/top/bottom, plus exposed frame, cockpit and wing-root views. Judge front/top silhouette, side thickness, rear engines, canopy fit, negative space, detail density and underside supports; revise after opening the images, including the silhouette pass. Deliver only the three mandatory items ([review-and-deliver](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/review-and-deliver/SKILL.md)); the plan, brief, checks, BOM comparison and visual review stay internal.

## Worked reference: Halcyon, an original SNOT interceptor

`examples/halcyon/`: 192 pieces (ship, stand, 16 modules), 584 × 480 × 140 LDU without stand. Starboard is +X, -Z forward, Y=0 at the keel underside. Use the existing plan with a fresh output directory to avoid overwriting the study.

```sh
./ldraw-agent review examples/halcyon/halcyon.plan.json --outdir output/snot-halcyon-review \
  --contacts all --views home front back left right top bottom
./ldraw-agent spaceship export halcyon --outdir output/my-ship
```

- **Core first.** Keel plates K1–K4 (tops -8…-32, staggered seams), one brick course with fifteen `30414` bricks yawed so their studs face the module they carry (0° forward, 180° aft, -90° +X, 90° -X), deck at -64. All side studs sit at **Y=-46**, so stripes and skins line up.
- **Skins upright, then turned:** flanks (±X, 12 contacts each), pod stripes (8 each), intakes (-Z), exhausts and aft cap (+Z), cannons on `87087`. Origin = `stud - R * socket`: for the starboard exhaust, `R = [[1,0,0],[0,0,1],[0,-1,0]]` turns socket `[10,8,-10]` into `[10,-10,-8]`; on the stud at `[90,-46,240]` the origin is `[80,-36,248]`. The port flank uses a different proper rotation and a different arrangement: nothing is mirrored.
- **Shape without exposed studs:** handed `41769`/`41770` wedge pairs staggered over K1–K5 under a `47753` nose; `3933`/`3934` strakes turn a T-plan into an arrowhead; `15068` back-to-back curved slopes round the pods; handed `30355`/`30356` tiled wings with `44661` tip fins on the **last** stud row (the blade overhangs the trailing edge); twin `2340` tails.
- **Canopy sets the cockpit:** `30384` is four studs wide on the inner floor studs at x=±10; only the inner rows behind it take cabin tiles.
- Evidence: 0 errors, one optimistic group from 1,243 contacts, every module one group alone; an exact surface interference check found 8 clashes in v5 (canopy rim inside cabin tiles, fin blades in tip tiles), fixed in v6 without adding parts.

Reuse the approach: one side-stud height for the hull; render the core before skins (every stud face gets a planned module); author each skin upright and seat it with `stud - R * socket`; use real handed parts; stagger seams inside a module so it holds together by itself.

## Worked reference: 6208 B-Wing SNOT basics

`examples/b-wing-6208/` studies `6208-1.mpd` (credit Merlijn Wissink [Legolijntje], CCAL 2.0). Use `6208 - B-Wing.ldr` for the airframe; geometry, rubber-band and mechanism verification are deferred, and there is no reviewed manual export.

- **Silhouette:** compact hub, one long blade, two smaller wings, a cockpit on an offset arm.
- **Core with attachment faces:** `Center Front` (51 pieces) has four `44728` brackets in opposing pairs plus a `2436a`; a nine-piece selection shows two `52107` bricks carrying a tiled face and four `44661` fins. Brackets make perpendicular faces; `3937`/`6134` hinges make oblique panels.
- **Technic carrying System skins:** `Center Side 2`: `32034` connectors, `32062` axles, `6558` pins, eight `4032a` round plates → `3034` plate skins → `30165` curved-top bricks and `30602` curved slopes. Read it inside out.
- **Wings:** a 17-piece root carrier (four `30540` locking hinge bricks, three `3700`, three `6558`); wings carry the matching `30389b`. Small wings use real handed pairs (`30355`/`30356`, `47398`/`47397`, `41747`/`41748`), not reflections.
- **Cockpit and engines:** `30384` windscreen; a `44728` bracket turns the rear `30367b` dome sideways; the exhaust has **four** nozzle stacks (`43093`, `3941`, `4740`), although the source text says twin.

```sh
./ldraw-agent study examples/b-wing-6208/studies/front-core/source.mpd
```

## Worked reference: 75050 B-wing

`examples/75050-b-wing/` (434 placements, `75050 - Main.ldr`): study cockpit mass, long blade, side wings, engine block and wing ends as separate roles; preserve wing-root and engine attachments (no articulation claimed).

```sh
./ldraw-agent spaceship export b-wing --outdir output/my-b-wing
```

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/guides/design-models.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/spacecraft/references/docs-agent-guides-design-models.md)
- [examples/halcyon/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/spacecraft/references/examples-halcyon-README.md)
- [examples/halcyon/visual-review.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/spacecraft/references/examples-halcyon-visual-review.md)
- [examples/b-wing-6208/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/spacecraft/references/examples-b-wing-6208-README.md)
- [examples/b-wing-6208/visual-review.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/spacecraft/references/examples-b-wing-6208-visual-review.md)
- [examples/75050-b-wing/GUIDE.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/spacecraft/references/examples-75050-b-wing-GUIDE.md)
- [examples/spaceship-atlas/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/spacecraft/references/examples-spaceship-atlas-README.md)
