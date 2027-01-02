# ldraw-fix-build-errors

## Read the summary

`build`, `review` and `validate` print:

- `checks_passed`;
- `errors`, each with the placement paths it concerns in `at`;
- `warnings`, grouped by code with example placements;
- `next`, the step to take.

`--quiet` prints one line; use `--report FILE` with `build` or `validate`. For `review`, inspect `review.json` in the output directory. When a failed build produced a model, look for `NAME.draft.mpd` beside the default output, and `review --draft` renders the failing model. `review --no-render` runs the checks with rendering explicitly skipped.

## Fix by code

| Code | What to do |
|---|---|
| `plan.schema` | Fix the field at `pointer`; `example` shows a valid value. |
| `plan.authoring` | A placement could not be built. The message names it and lists the faces, studs, sockets or Technic ports that exist; a failed Technic seat names the fit rule. |
| `assembly.body_overlap` | Two bricks or plates share space. Move the second placement by `separation` (the first by the opposite), or rebuild the joint. |
| `assembly.duplicate` | The same part twice in one place: delete one. |
| `assembly.floating_group` | These placements touch nothing in the main model. `gap` is how far their box is from the nearest main part, named in `nearest`; seat them on studs. When it says the parts have no connector data, check the render instead. |
| `assembly.became_floating` | Your last edit disconnected these placements. Restore their support rather than deleting them. |
| `appearance.deep_overlap` | Two parts are probably inside each other. Look at a close-up, then move one. |
| `appearance.exposed_side_studs` | Bare sideways studs show. Cover them with tiles unless they are intended. |
| `appearance.glass_obstructed` | A part sits right behind or in front of a window pane, so the window looks blocked. |
| `part.alias_or_internal` | The part number has moved: use `replacement`. |
| `technic.*` | A Technic rule failed: see the code table in [technic](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/SKILL.md). |
| `coverage.*` | Check the reported severity. Unsupported features can be errors. Document any missing analysis separately. |

Warnings fail `validate --strict`. Review warnings even in the default mode, since every `appearance.*` and `assembly.*` warning names parts a person will notice. If two repairs of the same interface fail, rebuild that interface alone in a small plan, check it, then put it back.

## Repair by diagnostic family

| Diagnostic family | Action |
|---|---|
| `syntax.*`, `parse.*`, `number.*` | use the indicated source line; rebuild the record with all fields; replace nonfinite coordinates; remove prose from operational records |
| `model.unknown_part`, `mpd.unresolved_submodel` | search the real library and inspect the variant; match the exact FILE name and include its submodels; never invent a part ID |
| `mpd.cycle`, `mpd.duplicate_section`, `mpd.library_shadow` | unique assembly names, acyclic references, main block first, no library filenames |
| `matrix.singular`, `assembly.nonrigid` | recompute a proper rotation (`./ldraw-agent matrix` or NumPy, or `orient`/`on` in a plan); never "repair" a mirrored asymmetric part with colour or BFC |
| `colour.*`, `model.unknown_colour` | a real palette code; replace unresolved root inheritance with an explicit colour; colour 24 is for edges |
| `geometry.*` | fix the indicated primitive geometry or unresolved dependency; incomplete bounds/contacts cannot justify a pass |
| `assembly.body_overlap`, `assembly.duplicate` | remove duplicates; `separation` is the shortest translation out; recalculate position, origin or stacking height, or rebuild the joint |
| `assembly.disconnected_evidence`, `assembly.floating_group` | each group names up to five placements, the nearest main part and the box `gap`; check stud parity, upper-body height, mating axes and missing metadata (`connector_data: false`); explain intentionally separate objects in delivery notes; never delete the diagnostic to hide a floating part |
| `assembly.became_floating` | review only: placements in the main group in the previous bundle and not now; restore the support |
| `coverage.contacts_skipped` | scope to a module and compute contacts, or request `--contacts all`; skipped analysis gives no connectivity conclusion |
| `coverage.*` | simplify to a supported construction, or perform and document the missing checks; a failed coverage check is not a pass |
| `header.*`, `mpd.unreachable`, `part.alias_or_internal` | accurate headers, remove unused assemblies, inspect the alias/replacement; keep original attribution in reused source |

If a complex connection stays uncertain, replace it with a simpler inspected assembly and rerun the checks. If it cannot be resolved, deliver a specific stated limitation; never claim the validator guarantees correctness.

## Appearance checks

These use part bounds, vertices and connector positions, not rendered images: confirm each in a close-up before changing the model.

| Warning | Rule |
|---|---|
| `appearance.deep_overlap` | each part of a pair has at least two vertices more than 2 LDU inside the other's body (vertex box without stud cylinders). Excluded: recognised contacts, coaxial male-in-female connectors, glazing in frames, doors, hinge halves, figure parts, Technic pins and axles, tyres on wheels, flexible parts, foliage on foliage. A part inside a hollow shell can fail it in one direction |
| `appearance.exposed_side_studs` | a sideways stud (radius 6, not up or down) with no mated part whose outward ray clears every other part's box for 400 LDU |
| `appearance.glass_obstructed` | a transparent glass/pane/window/windscreen/door part with an opaque part covering half or more of either face within 16 LDU (frames, seats, figures and enclosing shells excluded) |

On reviewed models: parrot and cat report none; Halcyon reports a windscreen rim inside two tiles and twelve bare exhaust studs; the airliner reports a 1×2 plate inside a 1×8 plate that the body check missed because `3023` has no profile.

## What each check covers

| Check | Automated behaviour / boundary |
|---|---|
| Line types 0–5, field counts | parser plus exact field/numeric checks; invalid records are errors even if a viewer ignores them |
| UTF-8, BOM, newlines | reject non-UTF-8/BOM; warn on non-CRLF input; the builder emits CRLF |
| MPD structure | main block first, duplicate names (case-insensitive), cycles, preamble geometry, references, NOFILE, unused sections; assemblies use `.ldr`, embedded definitions `.dat` with accurate `!LDRAW_ORG` |
| Numbers, matrices | reject NaN/Infinity and singular matrices; assembly placements need determinant > 0 and `M.T @ M` within 1e-4 of identity; no global grid restriction (SNOT and off-grid rigid placements are fine) |
| Colours | palette lookup, inheritance, type-1 edge colour rejection, direct RGB syntax; availability not certified |
| Polygon geometry | degenerate, concave, crossed, warped quads; embedded DAT quads: < 1° accepted, 1–3° warning, > 3° rejected |
| BFC | command combinations, certification placement, INVERTNEXT adjacency; no full winding certification |
| Physical parts | real library references; primitive/subpart placements rejected; shortcuts and embedded DAT parts count as named leaves |
| Duplicates | same reference and world transform at 1e-6, regardless of colour |
| Collision | curated rectangular body envelopes in rigid orientations; AABB candidates refined by oriented boxes; no general material intersection proof |
| Connections | typed connectors with shadows, residuals and confirmed/optimistic graphs; auto mode computes contacts through 500 placements, then reports skipped coverage |
| `!TEXMAP`, `!DATA`, `0 !:`, local `!COLOUR`, `CLEAR` | explicit `coverage.*` errors: unsupported is not the same as invalid LDraw |

Filenames with single spaces and mixed case work; repeated spaces or tabs in filenames are flagged. Embed `.ldr` submodels rather than relying on loose external files.

## Interpret geometry reports honestly

- `rectangular_body_overlap` is an error for curated bricks/plates in rigid orientations. Remaining `review_oriented_bounds` / `review_aabb_only` pairs are candidates: hollow parts can overlap as boxes without touching. `stud_zone_overlap_review_connections` is expected for correct stacks but still needs connector evidence.
- `confirmed_components` / `optimistic_components` describe connector evidence, not real-world fit. Several groups can mean floating parts, missing connector metadata, or deliberately separate objects; record which you verified. One group does not prove strength or stability.
- For mechanisms, scope fixed-rigidity contracts to stationary supports and use joint scope for moving mounts; `--contacts none` records skipped connectivity, not acceptance. Technic contracts: [ports-and-contracts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/ports-and-contracts/SKILL.md).
- For deep interference and stability questions use MuJoCo: `review PLAN --no-render` (interference) and `review PLAN --mujoco` (hold) ([review-and-deliver](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/review-and-deliver/SKILL.md)). Render difficult regions from several viewpoints and inspect their construction steps.
- Only when the user asks for a semantic GLB: `./prepare-glb.sh --file output/my-model.mpd output/my-model.glb`. Conversion is not a geometry check; keep fixes in the source plan.

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/cards/checks.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/fix-build-errors/references/docs-agent-cards-checks.md)
- [docs/agent/reference/validation.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/fix-build-errors/references/docs-agent-reference-validation.md)
