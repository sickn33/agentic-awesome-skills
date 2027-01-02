# ldraw-buildings

AAS updated the output paths on 2027-01-01. Use a reviewed upstream checkout and new output directories for each run. The generator writes three plan files and can replace existing plans.

## Architecture brief

Record massing, storey heights, entrance hierarchy, roof shapes, recessed glazing, supported projections and the street/landscape relationship. Keep quieter walls beside focal details. Choose one focal feature and its detail vocabulary for your own model; Copper Lane is one worked example, not a universal design.

## Worked example: Copper Lane

`examples/copper-lane/`: the Leaf and Letter botanical bookshop (three storeys, tan/green) beside the quieter sand-green Rose House (two storeys), with green-and-white awnings, a gold BOOKS sign, arched flower windows, embossed masonry, a dormer, a stepped clock pediment, layered leaf trees and fluted lamps. 1,655 physical placements across nineteen FILE blocks; five furnished storeys lift off for access.

```sh
.venv/bin/python examples/copper-lane/generate.py --outdir output/copper-lane-plans
./ldraw-agent build output/copper-lane-plans/scene.plan.json --output output/copper-lane.mpd --detail summary
./ldraw-agent render output/copper-lane.mpd --outdir output/copper-lane-review
./ldraw-agent compare-bom output/copper-lane.mpd --csv output/copper-lane-review/leocad-bom.csv
.venv/bin/python examples/copper-lane/generate.py --floors 4 --outdir output/four-storeys
./ldraw-agent design details arched-window --output output/window.plan.json
```

- **Plan structure:** `scene.plan.json` places the street and buildings; `buildings.plan.json` defines storeys and roofs; `details.plan.json` defines reusable windows, doors, furniture and landscaping. Paths in `includes` are relative to their declaring plan.
- **Edit the generator**, not the JSON: direct edits are overwritten on regeneration. The generator uses shared detail recipes (`ldraw_tools/details.py`), palette roles (`ldraw_tools/data/design-palettes.json`) and `@category.Symbol` / `@colours.Name` values. Edit the shared recipes to improve details across models.
- **Storey anchors:** `base` is the floor-plate underside at Y=8; `next` is the cornice top at Y=-160, so each storey advances 168 LDU.
- **Reserve before detailing:** each arch replaces reserved wall cells; the dormer replaces conflicting roof slopes; the awning's two-row support beam meets the slopes' real sockets.
- Interiors show when each storey is rendered separately. No stairwell or minifigures; the open area above each front frame is an unglazed arch opening.
- Full-scene contacts are skipped in auto mode at this size; collisions and connection/stability limits still need review. Not a recreation of set 10270 and not a retail availability guarantee.

| Section | Role |
|---|---|
| `lane-ground.ldr` | open-topped shop storey: awnings, BOOKS sign, glazing, bookcase/table interior |
| `lane-upper.ldr` | tan reading-room storey, repeated twice above the shop |
| `lane-house-ground.ldr`, `lane-house-upper.ldr` | house floors with flower windows and paired rear/side glazing |
| `lane-roof.ldr`, `lane-house-roof.ldr` | cut-in dormer roof (blue in the parent) and stepped clock pediment roof (red); isolated renders show inherited colours as yellow |
| `lane-window.ldr`, `detail-arched-window.ldr`, `lane-house-window.ldr` | stacked frame/pane windows; arch with flower sill |
| `detail-striped-awning.ldr` | alternating green/white slopes on a rear support beam |
| `detail-book-sign.ldr` | printed gold BOOKS tile on green side-stud supports |
| `detail-flower-planter.ldr` | despite its name, a small layered tree on a flowered base |
| `lane-tall-tree.ldr`, `lane-lamp.ldr` | taller round-trunk tree; fluted lamp post |

### Design revisions made from the actual views

| Observed weakness | Revision |
|---|---|
| Front walls read as repeated brick grids with small openings | reserve six-stud window bays, real arch/frame/pane parts, projected sills and cornice; embossed masonry mostly on lower courses |
| Roofs had little character | cut a dormer into the bookshop's slopes; give the house a stepped clock pediment and another roof colour |
| The shop did not read from the street | tall display glazing, green-and-white awnings and a sign |
| Two white page tiles looked like a blank plaque | search categories for patterned book tiles, open a shortlist, use the metallic-gold BOOKS tile |
| One-piece trees looked mechanically ribbed | four foliage layers on round trunks, varied leaf orientation and height, small flowers at the base |
| Exposed side walls looked blank | two vertical window pairs per storey on each exposed side; party walls stay solid |
| The first awning beam missed the slopes' underside sockets | a two-row beam: front row mates the sockets at local Z=-20, rear row attaches to the cornice |

Evidence: 1,655 placements without errors; Python/LeoCAD BOMs match. Local checks show intended mating geometry, not material intersection, strength, stability or colour availability.

## Learn from a complex real model: the 10270 Bookshop

Study structure before geometry:

```sh
./ldraw-agent study data/models-annotated/10270-1.mpd --report output/bookshop-study.json
```

`study --detail full` reports the FILE hierarchy, direct vs expanded counts, reuse, reachability, steps, authors/licences, frequent parts, BOM and validation findings (summary rows default to 30; `--limit`). It is informational: exit 0 does not mean `source_checks_passed` is true. A `.dat` definition is a physical-part boundary. The Bookshop has 42 definitions (25 assemblies, 17 embedded DATs); the main scene reaches 39 definitions and 2,456 placements of 245 references. Two minifigure blocks and the aeroplane are unreachable: the annotation mentioning minifigures is not evidence that the scene contains them.

| FILE name | Placements | What to study |
|---|---:|---|
| `10270 - Stair Step.ldr` | 4, ×17 | repeat a small construction with different rigid transforms |
| `10270 - Window-1.ldr` | 14, ×2 | a framed window as a reusable façade detail |
| `10270 - Bookshelf-1.ldr` | 15 | small interior module and part palette |
| `10270 - Pendulum_Clock.ldr` | 27 | a detailed object inspected apart from its room |
| `10270 - Building-1_Second_Floor.ldr` | 342 | floor envelope, furnishings, stairs, shared frame |
| `10270 - Building-1_Roof.ldr` | 242 | roof modules, decorative subassemblies, orientation |
| `10270 - Building-2_First_Floor_Balcony.ldr` | 86 | an interface with a separately placed storey |

Read a section with `sections FILE --section NAME`; bounded geometry with `inspect FILE --section NAME --colour 15 --detail full --limit 30`.

**Do not inherit its problems.** The annotated Bookshop has 18 comments between `BFC INVERTNEXT` and its target line, 215 placement matrices rounded to three decimals, and a duplicated `3010.dat` at `(148,-129,0)` in the townhouse ground floor. It is not a physically valid golden fixture. The full audit and its `study` report are in `examples/dormer-balcony/`, the package built from this set.

```sh
./ldraw-agent extract data/models-annotated/10270-1.mpd \
  --section '10270 - Pendulum_Clock.ldr' --namespace ref-clock \
  --output output/assets/clock.mpd
./ldraw-agent extract data/models-annotated/10270-1.mpd \
  --section '10270 - Complete.ldr' --namespace bookshop \
  --repair-bfc-comments --normalize-rotations \
  --output output/bookshop-reference.mpd
./ldraw-agent inspect output/bookshop-reference.mpd --detail summary --contacts none \
  --report output/bookshop-inspection.json
```

- Use the returned `root` name when importing; keep the `.manifest.json` (source hash, renames, authors/licences, edits) beside the asset. Repeated imports need distinct namespaces.
- `--repair-bfc-comments` only moves comments ahead of INVERTNEXT. `--normalize-rotations` projects matrices with orthogonality error above 1e-4 and at most 0.002 to proper rotations, recording each change: an explicit approximation, not design intent. Larger scale/shear and reflections stay and fail.
- Extraction writes a review artifact even when checks fail, then returns 1; it never silently deletes bad placements.

Real-set building entries in the submodel atlas: hinged corner roof (10), patterned floor (S03), clipped-vine column (S06), glazed wall built in its own frame (S07), recessed entrance (S10): `./ldraw-agent examples --family submodel`.

## Source docs

Additional documentation in the pinned upstream tree:

- [examples/copper-lane/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/buildings/references/examples-copper-lane-README.md)
- [examples/copper-lane/visual-review.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/buildings/references/examples-copper-lane-visual-review.md)
- [examples/dormer-balcony/bookshop-source-audit.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/buildings/references/examples-dormer-balcony-bookshop-source-audit.md)
