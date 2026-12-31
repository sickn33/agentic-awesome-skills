# ldraw-aircraft

## Brief and datums

| Decision | Establish before placing parts |
|---|---|
| Type | airliner, business jet, fighter, general-aviation prop, biplane, floatplane, trainer. The type fixes wing position (low, mid, high, biplane), engine count and placement, tail form (conventional, T-tail, twin fin) and gear (tricycle, taildragger, floats) |
| Scale | minifigure cabin (one window per two studs, 4–6 wide); display (10226 spans 59 studs at about 1:30); Technic (studless or studded frame, no interior scale) |
| Pose and datum | X across, −Z forward, −Y up. Parked: Y=0 is the ground and gear height is part of the brief. In-flight display: Y=0 is the nose floor and the stand is a separate module |
| Moving features | none, propeller spin, retracting gear, hinged control surfaces, opening roof or doors, tilting wings: each needs its own package precedent and check |
| Style | one of the six below; mixing is normal (5892 is a Technic spine under a System skin with a SNOT nose) |

Source models do not share the Nova frame (10226 and 5892 run along X; 10159 and 8855 point the nose to +Z). Every package records its parent matrix; LeoCAD's `front`/`right` views are named for the model's axes, so read the board captions.

## Choose a style

| Brief | Style | Packages |
|---|---|---|
| minifigure play, few parts, 1985–2004 look | classic City studs-up: moulded 7×12 wing plates, wedge nose, hinged roof, rear pods | `10159-city-airliner`, `6392-hinged-cabin-roof` |
| minifigure airliner, large moulded sections fine | special-part System airliner: `54090`–`54097` fuselage sections pinned with `2780`, `54093` wing | `7893-airliner`, `7893-jet-nacelle`, `7893-wheel-bogie`, `7893-cockpit-interior` |
| mid-size brick-built jet, some SNOT | Creator hybrid: Technic-brick spine, plate delta wings, SNOT nose, slope fin | `5892-sonic-jet`, `5892-snot-nose`, `5892-plate-wing`, `5892-slope-tail-fin`, `5892-retracting-nose-gear` |
| display model, vintage subject, rigging | display SNOT biplane: plate spars with tile planking, towball hinges, side-stud panels | `10226-sopwith-camel`, `10226-geared-propeller`, `10226-wedge-tailplane`, `10226-towball-aileron`, `10226-striped-rudder` |
| Technic with studs, 1980s look, working engine | studded Technic: 1×16 Technic-brick spars, wing bricks, universal joints, floats | `8855-prop-plane`, `8855-universal-joint-wings`, `8855-piston-engine`, `8855-tail-boom`, `8855-pontoons` |
| studless Technic, mechanisms, panels | studless Technic: beam spars, trapezium panels, piston engine, geared tail | `42040-fire-plane`, `42040-piston-engine`, `42040-geared-tail`, `9394-technic-airframe` |

Measured sources (`examples/aircraft-atlas/measure.py`; studs, parts as placed):

| Source | Style | Parts | Technic | Span × length × height | Stations from the nose |
|---|---|---:|---:|---|---|
| 10159 airplane | classic City | 121 | 0% | 25 × 29 × 14 | nose gear 3, mains 16, rear pods 18–19 |
| 7893 plane | special-part airliner | 358 | 12% | 70 × 64 × 23 | engines 22–28 at ±11 and ±19 across; outer wing 35–40 |
| 5892 Airplane | Creator hybrid | 524 | 16% | 41 × 50 × 17 | nose gear 24, engines 45 at ±2, outer wing 33–40 |
| 42040 Fire Plane | studless Technic | 570 | 94% | 53 × 42 × 23 | pistons 6, mains 24 at 14 track, outer wing 15–23 |
| 8855 Prop Plane | studded Technic | 598 | 66% | 72 × 50 × 26 | float wheels 26 and 40 at 17 track, outer wing 27–37 |
| 9394 airframe (B model) | studless Technic | 583 | 66% | 54 × 60 × 16 | mains 21 at 6 track, tail wheel 54, outer wing 19–27 |
| 10226 Sopwith Camel | display SNOT biplane | 811 + 400 segments | 8% | 59 × 50 × 23 | upper wing 5–18, dish wheels under the nose |

Read ratios, not numbers: an airliner's span is about 1.1× its length with engines at a third and a half of the semi-span; a jet is 1.2× longer than its span with engines at the tail; a floatplane or biplane is wider than long; a Technic trainer puts the propeller on the nose and the wheels at a third of the length.

## Airframe roles

| Role | Pattern | Package | Parent must supply |
|---|---|---|---|
| Nose | studs-up core one stud narrower than the fuselage, curved wedges hung sideways on 1×4 side-stud bricks, cone pair on an axle | `5892-snot-nose` | front plate stack, canopy behind the instrument slope |
| Fuselage skin | one-stud brick wall on a plate strip, hinge plates at the ends for a taper | `10226-cowling-side` (inspiration) | floor, neighbouring walls, rigging anchor |
| Cabin roof | four 4×4 double-slope hinge bricks on a window-brick wall | `6392-hinged-cabin-roof` | opposite wall with hinge tiles, floor, end walls |
| Flight deck | seats, printed instrument slopes, bar control columns, grille-tile consoles on side-stud bricks | `7893-cockpit-interior` | moulded nose glazing, floor sockets |
| Wing, plate-built | corner-cut plates overlapped two deep, tiled trailing edge, curved leading edge, 1×2 Technic bricks at the root | `5892-plate-wing` | pins and bars at the root |
| Wing, Technic spar | two 1×16 Technic bricks as spars, wing bricks as ribs, 1×8 plates as skin | `8855-universal-joint-wings` | cabane with towball sockets, drive gears |
| Wing, planked display | 2×16 plate spars, 1×3 tile rows as fabric ribs, socket plates for control surfaces | `10226-socket-wing` (inspiration) | lower wing, cabane, ailerons, rigging |
| Wing, studless | 5×11 trapezium panels on a beam pinned to continuous spar beams | `42040-geared-tail` | the front frame the spars pin into |
| Tailplane | 6×12 plate core, 3×12 wing plates as tapered halves, curved-slope tips, turned 90° by the parent | `10226-wedge-tailplane` | rear fuselage, elevator rigging |
| Fin | one-stud brick stack, 45° slopes stepping the leading edge, inverted 75° rudder strip, 18° root fillet | `5892-slope-tail-fin` | spine studs |
| Empennage, studded Technic | 7×12 wing plates as tailplane halves, jumper-plate fin, control axle with toggle joints | `8855-tail-boom` | rear fuselage, control lever |
| Tail with control | liftarm fin, stabiliser on an axle pitched by knob gears from the joystick | `42040-geared-tail` | floor, seats, front frame |
| Control surface | two-plate strip with rounded tip, two 1×4 towball plates on the hinge edge | `10226-towball-aileron` | two `63082` sockets at matching spacing |
| Striped rudder | side-stud column with handle bricks, stripes as plates on the side studs | `10226-striped-rudder` | clips on the fin |
| Jet nacelle | `43121` shell, `46667` fan on its pin, `3942c` cone exhaust, 2×8 plate pylon with curved-slope fairing | `7893-jet-nacelle` | wing underside anti-studs |
| Radial engine and propeller | eight clip-plate cylinders on an octagonal rod frame, bevel gears and belt wheel on a 6L axle, 2-blade rotor | `10226-geared-propeller` | nose bearing, crank drive, cowling |
| Piston engine, studless | two pistons on rods and a crank between cross blocks, bevel pair to the propeller axle | `42040-piston-engine` | propeller axle and rotor, nose frame |
| Engine block, studded | plate H, 1×8 Technic bricks as crank bearings, standing 1×3 bricks as cylinder banks | `8855-piston-engine` | propeller axle, piston and gear sections |
| Nose gear, retracting | bent liftarm with the wheel on a 2L axle, thin liftarms as a parallel link, axle-pin pivot | `5892-retracting-nose-gear` | pivot holes, switch arm, bay opening |
| Main gear, bogie | two 2×2 wheel-pin plates under a 2×4 plate, standing 1×2 tiles with holes, one `2780` pin mount | `7893-wheel-bogie` | one pin hole under each wing root |
| Main gear, strut | short axle with two angle connectors between a fuselage pin and a free wheel pin | `aircraft-undercarriage` | Technic receiving bricks in the fuselage |
| Gear, vintage | 7×5 open-centre beam frame, V struts, shock absorbers, 12L axle with pulley-and-dish wheels | `10226-towball-landing-gear` (inspiration) | belly pin holes, cowling |
| Floats | 1×16 Technic-brick floats with stepped plates and inverted-slope bows, axle truss | `8855-pontoons` (inspiration) | fuselage underside for the truss apexes |
| Ground equipment | `30134` staircase on a 4×6 plate with wheel-pin plates and a 4×4 landing | `7893-boarding-stairs` | the door sill height |

Also in the family: `vehicle-fittings#pilot-cockpit`, `vehicle-fittings#jet-engine-pod` and the enclosed `canopy-cockpit`. Read each GUIDE's *Description check*: several database descriptions are wrong (the 10226 "radial engine" section is the rudder; the 42040 tail section also carries both wings).

## Moving features

Each package draws one pose; a pose is not travel. Before claiming movement, draw the second pose, check the swept path against the airframe ([motion-studies](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/motion-studies/SKILL.md)) and record what was not checked:

| Feature | Package | Check |
|---|---|---|
| Nose gear extend/retract | `5892-retracting-nose-gear` (retracted pose not drawn) | wheel path through the bay; pivot pins hold |
| Stabiliser pitch | `42040-geared-tail` | travel against the tail sides |
| Aileron deflection | `10226-towball-aileron` | trailing-edge gap as towballs turn in `63082` sockets |
| Propeller spin | `10226-geared-propeller`, `42040-piston-engine` | bevel mesh and piston travel |
| Roof open | `6392-hinged-cabin-roof` | hinge tiles on the other wall |
| Wing tilt | `8855-universal-joint-wings` | towball sockets and flap travel |

## Build order and review

Brief (type, scale, pose datum, moving features, style) → **spine** (spar beams, Technic-brick spine, pinned sections or plate keel) → **mounts** (gear pivots, wing roots, engine stations, tail base, cockpit floor) → **modules** in their own frames (wings, tail, engines, gear, cockpit) → **skins** (nose, fuselage sides, roof, canopy, fairings, control surfaces) → **soften** (round nose, fuselage edges, wing edges, nacelles and fairings with SNOT curves) → **review** (home, front, back, right, left, top, bottom, underside, exposed frame). A floating module, wrong station, stance or clearance problem sends you back to the mounts.

Open the images and answer before delivery:

- **Silhouette:** reads as the type at thumbnail size? Span-to-length in the measured range; wing at the station the type needs (a third of the length for a jet, mid-fuselage for a high-wing prop)?
- **Symmetry:** wings, engines, gear legs and tailplane halves mirrored by placement, not reflected parts; paired engines at the same station and height.
- **Stance:** parked tyres meet Y=0, nose level or slightly up, propeller/nacelles clear the ground.
- **Interfaces:** every module on a real connector (pin, stud, towball, hinge), not a bounding box. Render the bare spine with mounts before closing the skins.
- **Seams:** fuselage closed between nose, cabin and tail; canopy on a rim; fin base on studs or pins.
- **Tail:** tailplane behind the wing by at least the wing chord; fin and tailplane with a real root.
- **Underside:** belly, gear bays and pylons from below.
- **Softness:** brick-built fuselage, nose, nacelle or wing edges that still read as boxes get the silhouette pass (`5892-snot-nose` shows a nose) unless the type is genuinely angular.

`./ldraw-agent vehicle check MODEL.mpd --profile aircraft` runs generic geometry checks and reports `vehicle.interfaces_unreviewed`; without `--recipe` it does not know your parts. A passing check and a pleasing render are different things.

## Evidence and limits

Each package carries its source hash, extraction record, source checks, BOM comparison, build pages or views, an inspection board and an image review. That proves what the source looks like and how it is organised, not clutch, fit, clearance, travel, strength, flight balance or availability. Inspiration packages keep source errors: rebuild their technique. `42040-geared-tail`, `8855-universal-joint-wings` and `8855-tail-boom` export and rebuild, but `build` reports `technic.invalid_seating` for a few partly seated source interfaces: seat those pins and axles properly in a new model. The An-225 and courier-jet precedents were retired on 2026-11-10.

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/guides/aircraft.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/aircraft/references/docs-agent-guides-aircraft.md)
- [examples/aircraft-atlas/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/aircraft/references/examples-aircraft-atlas-README.md)
