# ldraw-connectors-and-snapping

## Configuration and coverage

```sh
./ldraw-agent doctor
./ldraw-agent part 3001 --limit 40
./ldraw-agent --no-shadow part 3001
./ldraw-agent --shadow ./data/offLibShadow --shadow ./my-shadow part 3001
```

- Default: `LDRAW_SHADOW` (platform path separator) when set, else `data/offLibShadow/`. Repeated `--shadow` replaces the defaults in order (later sources can clear or replace features); `--no-shadow` or Python `get_parts(shadows=[])` disables them. Directories, ZIPs and CSLs work; a missing explicit path fails. `doctor.shadow_sources` lists the selection.
- `connection_metadata` reports coverage, sources, record counts and parse diagnostics. `complete` means metadata was read without gaps, **not** that every physical connection is modelled; `partial` and `none` are weaker. Geometry completeness and connection coverage are separate fields.

## Discover and preview

```sh
./ldraw-agent inspect output/shadow-snap.mpd --limit 20
./ldraw-agent connectors output/shadow-snap.mpd --occurrence 1 --limit 20
./ldraw-agent snap output/shadow-snap.mpd --moving 1 --fixed 0 --limit 5
```

- Use the same `--section`/`--colour` selection for all three. Occurrence indices identify physical leaves (embedded DATs included); `placement_path` gives type-1 placement ordinals from root to leaf. Indices and feature IDs belong to the current model and library revision.
- `connectors` returns world-space frames, profiles, stable `feature_id`, provenance, native occupancy and observed contacts; `mating_kind`/`mating_source` show the adapter's interpretation. Page with `--offset`/`--limit`.
- `snap --moving N` searches all stationary leaves; `--fixed M` narrows it; `--moving-feature ID` / `--fixed-feature ID` (quoted) select exact connectors.
- Each candidate gives `position`/`matrix` (the moving leaf's world pose), `delta` (rigid transform applied to all `moving_instances`), `local_placement` (`ref`, `at`, `matrix` already converted through the parent inverse), the features, `residual_before`, `contact_status` and a collision report.

| Option | Effect |
|---|---|
| (default) | only the leaf moves |
| `--moving-depth 0` | moves its outermost placement as a rigid submodel; depth 1 the next reference down, … |
| `--allow-occupied` | permits deliberate reuse of occupied interfaces (several clips on one bar); collisions still checked; cannot bypass conflicting occupation of a reviewed Technic hole/span |
| `--max-candidates` | distinct poses checked (default 100) |
| `--limit` | candidates returned (default 5) |

- Candidates sort by body-collision status, unresolved overlaps, contact confidence, then leaf translation. Free roll is preserved; hinge angles, rolls and sliding positions are not enumerated. Read `search_truncated`, `candidates_truncated`, `checked_candidates` and rejection counts.
- More than 100,000 feature pairs fails with a scoping suggestion. No eligible verified candidate: exit 1. Invalid selectors: structured JSON, exit 2.
- Reviewed Technic shafts reserve engaged intervals, so bushes or supports can share an axle when intervals do not overlap; read `collision.interface_errors`. Thin layers sharing a pin grip must complete it: move them as a module.

## Apply to an MPD copy

```sh
./ldraw-agent snap output/shadow-snap.mpd --moving 1 --fixed 0 \
  --moving-depth 0 --candidate 0 --output output/repositioned.mpd
```

- The output must differ from the input; `--force` replaces an existing output after successful checks. `--candidate` is zero-based in the returned list.
- The tool refuses a candidate with a body overlap, validates the serialized result and checks the whole assembly before writing atomically. General review warnings can remain: read the collision report and final diagnostics.
- Editing a nested leaf clones the section ancestors on its path; other instances of a shared section keep their poses. Python: `apply_snap(model, report, candidate=0)` returns a copy (rejects reports from another revision); `connection_report`, `snap_report` in `ldraw_tools.connectivity`.

## Collision interpretation

Shadow data describes mating interfaces, not solid volumes. Checks use resolved geometry AABBs, a 15-axis separating-axis test for oriented bounds, and curated rectangular brick/plate body envelopes in any rigid orientation.

| Result | Meaning |
|---|---|
| `rectangular_body_overlap` | curated body envelopes penetrate beyond 0.00001 LDU: an assembly error; a matching connector never cancels it |
| `oriented_bounds_separated` | the AABB overlap was eliminated by oriented boxes |
| `stud_zone_overlap_review_connections` | bodies separate; stud-inclusive bounds overlap: check connection evidence |
| `review_oriented_bounds` / `review_aabb_only` | remaining envelope overlap needs material review, especially for hollow or irregular parts |

A snap's aggregate status is `blocked`, `review_required` or `no_collision_found`; the last means only that these checks found none (`physical_validity` stays `not_proven`). Material intersection, articulation, insertion clearance, strength and stability still need review.

## Adapter notes (pyldraw3 1.7)

- pyldraw3's generic snap solver aligns connector axes while its strict stud check expects opposing axes (LDCad female cylinders point inward; inferred primitive sockets outward). `connection_adapter.py` adapts temporary query frames for these calls and keeps the reported frames and IDs.
- Some brick/slope undersides are closed square R6 cavities that pyldraw3 1.7 classifies as pin holes. A query-only projection models an inscribed round stud for them, marked **potential / heuristic**, keeping the original profile in reports.
- Deep round underside sockets of `22885`/`67329` (R6, length 36) and `47457` (R6, length 12) are projected to potential stud receptacles. Other IDs, radii and profiles are excluded. Recessed sockets can still be missed by the whole-box entry-face test (the parrot keeps that warning with explicit interface evidence). Retest these adaptations when the dependency pin changes; never treat complete metadata as complete solver support.

## Measured wheel assemblies

The measured recipes in `ldraw_tools.vehicles.axle()` place tyres and rims as separate leaves:

| Package | Holder / rim / tyre | Tyre envelope | Interface |
|---|---|---|---|
| `classic` | 4600 / 4624 / 3641 | diameter 36, width 16 LDU; track 60 | co-located rim/tyre from `4624c01`; holder pins at local Y=5, stud body plane Y=0 |
| `touring` | 6157 / 6014b / 6015 | diameter ≈ 50, width 28 LDU; track 92 | tyre at rim-local Z=-6 from `6014bc01`; holder pins at local Y=5, stud body plane Y=8 |

Touring on the road: holder origin Y=-30, wheel axis Y=-25, holder stud plane Y=-22, first plate top Y=-30, a second plate Y=-38; the fenders sit at Y=-62, X=±20, facing outward. `vehicle wheels` reports current installed bounds beside the authored recipe. Changing the wheel package means rechecking the whole chassis and body ([vehicles](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles/SKILL.md)).

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/reference/connections.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/connectors-and-snapping/references/docs-agent-reference-connections.md)
