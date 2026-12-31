# ldraw-design-models

## Start from the brief

1. State the subject and intended viewing scale, its distinguishing silhouette, major masses, required functions, palette roles and primary detail. Resolve these before adding repeated surface decoration.
2. **Default to SNOT** ([snot-construction](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/snot-construction/SKILL.md)): plan the core and visible surfaces around inspected sideways connections. Combine studs-up System, Technic and flexible techniques where the form, structure or function needs them. A construction preference in the brief overrides the default. The default does not prescribe a silhouette or a template.
3. **Retrieve lessons before pieces.** Search construction roles, compare different constructions and inspect real part dimensions ([find-constructions-and-parts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/find-constructions-and-parts/SKILL.md)). Use one example for one specific lesson; do not inherit its proportions or palette. Use part searches only for specific details, variants, substitutes or dimensions; never design piece by piece or read raw `.dat` files.
4. **Dedicated parts first** when they fit the brief (seats, windscreens, mudguards, canopies, hulls, wings, engine housings); brick-built alternatives when they do not. Reserve the fitting's envelope and build the structure to its interfaces.
5. Review shape, support and interfaces together.

## Subject notes

- **Architecture:** use architecture-specific motifs only for buildings. Record massing, storey heights, entrance hierarchy, roof shapes, recessed glazing, supported projections and the street/landscape relationship; keep quieter walls beside focal details. `design details` exports editable architectural fittings (the legacy key `flower-planter` is a tree on a plinth with flower accents, not a low planter). Reserve openings and remove conflicting core geometry before adding fittings. See [buildings](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/buildings/SKILL.md).
- **Animals:** establish silhouette, pose and expressive features at the chosen scale; test articulation and support separately ([animals-and-objects](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/animals-and-objects/SKILL.md)).
- **Objects:** define characteristic proportions, readable controls and real seams.
- **Interiors:** choose a clear activity and furniture scale, with access and headroom where required.
- Do not borrow façade motifs or spacecraft machinery just because a familiar recipe exists.

## Vehicles must get the silhouette pass

**Mandatory for every vehicle**: cars, trucks, buses, motorcycles, boats and ships, aircraft and spacecraft, including System bodywork on a Technic chassis. Once the construction builds and its first review is open, inspect the outline and round off blocky edges with SNOT curves where the subject is rounded; keep square what is meant to be square. The full procedure, technique table and evidence boards are in [vehicles](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles/SKILL.md).

## Coordinates and datums

- New vehicles: **X across, -Z forward, negative Y up**. Road vehicles put Y=0 at the road; boats use the interior hull floor as Y=0; aircraft the nose floor in an in-flight display pose (neither implies water level or gear height); motorcycles use the measured frame axle spacing and tyre envelope.
- Spacecraft: X width, -Z forward, negative Y up, with a hull or display-stand datum chosen explicitly.
- Imported source axes may differ: measure before rotating or positioning; use proper rotations, never mirrored or stretched parts.

## Visual revision

Open whole-model and detail views, then answer:

- Is the subject recognizable at thumbnail size?
- Do proportions, quiet surfaces, focal detail and palette support it?
- Are hidden faces, floating details, collisions and parent mounts sound? Check them separately.

Record a concrete revision and regenerate final evidence from the same source. Numeric checks do not measure beauty; attractive images do not clear invalid connections. State untested properties (rolling freedom, strength, figure fit, part/colour availability) where relevant and keep `physical_validity: not_proven`. Review and delivery steps: [review-and-deliver](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/review-and-deliver/SKILL.md).

## Which subskill

| Subject | Skill |
|---|---|
| Cars, trucks, buses, motorcycles, boats; the silhouette pass for any vehicle | [vehicles](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles/SKILL.md) |
| Starfighters, freighters, shuttles, capital ships | [spacecraft](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/spacecraft/SKILL.md) |
| Planes, jets, airliners, any aircraft | [aircraft](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/aircraft/SKILL.md) |
| Houses, shops, modular buildings, streets, interiors | [buildings](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/buildings/SKILL.md) |
| Animals, creatures and small objects | [animals-and-objects](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/animals-and-objects/SKILL.md) |

## Subskills

Read the one that matches your task:

- [vehicles](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles/SKILL.md): Designs cars, trucks and other vehicles: silhouette and defining parts, dedicated vehicle parts (wheels, mudguards, windscreens), building from the chassis outward, design revisions from renders, and the mandatory silhouette pass that softens blocky outlines with SNOT-mounted curves, with the Ferrari F40 SNOT bodywork reference and its five build studies. Use when building any car, truck, motorcycle or other road vehicle, and for the silhouette pass on any vehicle.
- [spacecraft](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/spacecraft/SKILL.md): Designs spaceships: identity and scale, comparing construction sources, building surfaces in their own local grids and the frame outward, making the design attractive, with the Halcyon SNOT interceptor (core first, skins turned onto faces), the 6208 B-Wing SNOT basics (Technic fittings carrying System skins, wing grids and roots), the 75050 B-wing and the spaceship compatibility index. Use when building a spaceship, starfighter or other spacecraft.
- [aircraft](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/aircraft/SKILL.md): Builds aircraft in six construction styles (classic City studs-up, special-part System airliner, Creator hybrid, display SNOT biplane, studded and studless Technic): brief and datums, measured proportions of the source sets, airframe roles (nose, fuselage, cabin, wings, tail, control surfaces, engines and propellers, landing gear, floats) with the reviewed package for each, moving features (retracting gear, control surfaces, propellers, roofs, tilting wings), build order and review questions, and the aircraft family of reviewed plane packages. Use when building a plane, jet, airliner, biplane, floatplane or other aircraft.
- [buildings](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/buildings/SKILL.md): Builds buildings and streetscapes: the Copper Lane parameterized bookshop and townhouse (storeys, roofs, reusable windows, doors, awnings, generate.py with includes) and its visual review, plus how to study a complex real model such as the 10270 Bookshop (study, sections, inspect, extract) without inheriting its source problems. Use when building a house, shop, modular building, street or interior, or when studying a large real building model.
- [animals-and-objects](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/animals-and-objects/SKILL.md): Builds animals and objects from SNOT studies: the Tropical Parrot (side-stud head core, handed wing moulds, turntable neck, perch) and the cat (diagonal face details, compact leg joints, posed paws), with their visual reviews and the design lessons that transfer. Use when building an animal, creature, figure or small object.

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/guides/design-models.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/references/docs-agent-guides-design-models.md)
