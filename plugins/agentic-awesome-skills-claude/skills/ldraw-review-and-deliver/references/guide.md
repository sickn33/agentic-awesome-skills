# ldraw-review-and-deliver

## Review

```sh
./ldraw-agent review output/TASK/model.plan.json --outdir output/TASK/review
```

- `review` rebuilds the plan, runs every check (source, geometry, declared structure/flex contracts), writes the BOM, renders previews (home, top, front; `--views home front back left right top bottom` for others) and compares the renderer's BOM with the model's.
- Rerunning on an unchanged plan reuses the bundle; a changed plan replaces it; `--force` recomputes anyway. **Files you add to the bundle stop the review**: keep notes outside it.
- `--draft` renders a failing model; `--no-render` is for intermediate checks (skipped stages are not passing evidence); `--section NAME` checks a local dependency closure, which excludes parent and sibling interactions.

### MuJoCo interference, support and hold

| When | Command | What runs |
|---|---|---|
| every geometry iteration, after moving parts | `review PLAN --no-render` | `ldraw-mujoco interference` on the frozen assembly; inspect the named source lines |
| support or balance uncertain | `review PLAN --mujoco` | interference, support and, when both pass, a five-second hold |
| after finalizing | `review output/TASK/ai-NAME.mpd --final` | whole-model physical check and the seven delivery views |

- A section checks its own geometry: after mounting a section, review its parent too.
- **On a failed hold**, open each reported `xray/hold-failure-*/mosaic.png` and its full-size close-ups. Moving occurrences are magenta in their assembled positions; labels give the instance, source line and displacement. Keep these boards through the repair (headless runs print a replay command per board). Edit the plan or generator, use fast interference reviews while adjusting, then repeat the full check. Record the checker duration under validation.

## Look at the model

1. Open the previews; compare silhouette, proportions and colours with the brief at thumbnail and full size.
2. Look closely at every placement a warning names. Render one module alone or in its parent:

   ```sh
   bin/ldraw-xray render output/TASK/review/model.mpd --section NAME.ldr --view home -o output/TASK/xray/NAME
   bin/ldraw-xray render output/TASK/review/model.mpd --section NAME.ldr --parent model.ldr --highlight section --ghost --view home -o output/TASK/xray/NAME-in-place
   ```

3. Fix what you see in the plan, then review again.
4. **Vehicles:** do the mandatory silhouette pass ([vehicles](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles/SKILL.md)): render the outline before and after rounding, keep both boards, and say in the final response what was rounded and what was left square.
5. Open the whole model from useful sides, the underside and hidden joins; check each reused selection alone and in every distinct parent.

## Inspect with ldraw-xray

Use `bin/ldraw-xray` from setup; run `bin/ldraw-xray doctor` first (`renders: true` means rendering works; otherwise read `errors`). Set `LDRAW_DIR`, `LDRAW_XRAY_CACHE` and, if needed, `LEOCAD`; pass `--shadow data/offLibShadow` to use Nova's connector shadows. `sections`, `palette` and `mosaic` need no LeoCAD. The full tool is covered by the `ldraw-xray` skill.

```sh
bin/ldraw-xray sections output/task/model.mpd
bin/ldraw-xray board overview output/task/model.mpd --section 'wing.ldr' --output output/task/xray/overview
bin/ldraw-xray render output/task/model.mpd --section 'wing.ldr' \
  --parent --highlight section --ghost --view front --output output/task/xray/mount
bin/ldraw-xray render output/task/model.mpd --section 'wing.ldr' \
  --stud-map --view home --view bottom --output output/task/xray/studs
```

| Question | Command/options |
|---|---|
| Hidden parts | `render MODEL --xray 'colour:15' --highlight 'part:3647' -o OUT` |
| Build sequence | `render MODEL --section NAME --steps 3,7-9 -o OUT` |
| Shell cross-section | `board cutaway MODEL --section NAME --view front --depths 0.35 0.5 0.65 -o OUT` |
| Candidate pivots | `axes MODEL --section NAME`, then `board pivot --point X Y Z --direction X Y Z --moving 'SELECTOR' --angles ...` |
| Contacts and groups | `connections MODEL --section NAME` |
| Replay inspection | `board run recipe.json -o NEW_OUT` |

- Selectors (quote them): `all`, `section`, `line:12,20-24`, `step:3-5`, `part:3001*`, `colour:15,4`, `ref:wing.ldr`; `|` unions, `!` removes (applied last). `--section` needs the exact name from `sections`; bare `--parent` needs a unique parent.
- `--ghost` requires `--highlight`; `--steps` cannot combine with `--parent`, `--highlight` or `--ghost`; `--stud-map` and `--xray` are exclusive. Use **2–12 panels** for each delivery board so it has a `mosaic.png`. Keep single renders as stills. Use a fresh output directory for each run.
- Read the JSON's `images`, `notes` and `warnings`, then open `mosaic.png` and the full-size panels. Exit 2 = bad input/setup, 1 = execution failure. Magenta = highlight/new step, pale grey = ghosted context; contacts and box overlaps are clues, not proofs. Stud maps show orientation, not a verified mating.
- Source steps when construction is unclear: `manual prepare FILE --section NAME --outdir DIR` (`mechanism prepare` adds operation notes; `--overview`, `--no-render`); `manual review DIR --images IMAGE ... --note TEXT` records the images actually opened.

## Deliver

For **each model**, give the user only these three deliverables under `output/TASK/` (a separate directory per model), with direct links in the final response:

1. **Metrics** in `metrics.md`: total generation wall time and every stage, each duration in seconds and `hh:mm:ss`.
2. **Visual evidence:** every `xray/<board>/mosaic.png` produced during research, construction and review (label reference studies and intermediate revisions), plus the final home, front, back, left, right, top and bottom views and close-ups of hidden joins. Preview PNGs can serve as stills.
3. **`ai-NAME.mpd`**, named after the model: `ai-` plus lowercase words joined by hyphens (`ai-wanderer.mpd`, `ai-ford-mustang.mpd`, `ai-mecha-invader.mpd`). `finalize` refuses the generic `ai-generated.mpd` and any name without the prefix.

Plans, generators, review reports, BOMs, xray recipes/manifests and notes stay internal. No `.blend`, `.glb`, videos, README or other extras unless the user asks. The internal `review/model.mpd` is not the delivered filename. State unresolved warnings or skipped checks briefly in the final response.

### Timing

- Start a timing log **before planning** and update it throughout. Record start/end timestamps, elapsed time and measurement source for planning, construction/part research, plan or generator authoring, build/check execution, repairs, rendering/xray, visual inspection and metadata/finalization; include setup, retries and failed commands. Mark unused stages `not run`.
- Write every duration as seconds then `hh:mm:ss`: `4523.4 s (01:15:23)`, `42 s (00:00:42)`. Round `hh:mm:ss` to the nearest second, two-digit fields, hours past 24 not wrapped (`93784 s (26:03:04)`). Keep the seconds value as measured.
- Distinguish wall time, tool execution time and agent/model thinking time per stage; report actual agent/model names and versions. `LDRAW_AGENT_TRACE` records `ldraw-agent` command durations to a JSONL file (create its parent directory first and verify entries were written); time other tools separately.
- If thinking time or another measurement is not exposed, write `unavailable` with the reason. Elapsed minus tool time is not thinking time. Label estimates and their method. Parallel durations are cumulative: do not add them to wall time as if sequential.

### MPD metadata

AAS clarification, 2027-01-01. Use this upstream delivery profile only if the rights holder has authorized CC-BY-NC for the new model and all imported material permits the intended use. Keep the original credits and licence notices. If the terms conflict or permission is unknown, leave the original intact, skip finalization and report the constraint. Confirm the working copy before the in-place command.

- Plan `author`: the actual contributing agent/model names and versions (record `version unavailable` if not exposed; never invent one); `license`: `CC-BY-NC`. Override section authors when contributions differ; the root header lists all contributors.
- Prefix the root section's `description` with `[AI-GENERATED] ` exactly once; it becomes `0 [AI-GENERATED] <model title>` right after the main `0 FILE` line. Keep the filename, section names, `Name:` fields and references unchanged; renaming after finalizing means finalizing and reviewing again.
- Every AI-generated section's header, before its geometry:

  ```text
  0 Author: <agent name and version; model name and version; other contributors as applicable>
  0 !LICENSE CC-BY-NC
  0 Allows sharing and adapting for noncommercial purposes only, with attribution to the AI that authored the current model.
  0 !KEYWORDS AI, AI-generated
  ```

- Preserve existing authors/licences in imported third-party blocks; never relabel them as AI-created.
- The plan has no keywords or licence-comment field: add no unsupported keys. After the final successful build run `./ldraw-agent finalize output/TASK/ai-NAME.mpd`: it adds the comment and keywords, keeps CRLF, and checks the filename, title prefix and authors. Run it again after every rebuild (it never duplicates lines). Do not write your own script or edit the review bundle.

### Final verification

```sh
./ldraw-agent review output/TASK/ai-NAME.mpd --final --outdir output/TASK/final-review
bin/ldraw-xray board overview output/TASK/ai-NAME.mpd --output output/TASK/xray/final-overview
```

- Keep the successful plan review for declared structural/flex checks; the MPD review does not replace them.
- Require a passing whole-model hold; open the final previews and mosaics (all seven views).
- Verify the `ai-NAME.mpd` filename, the single `[AI-GENERATED]` prefix, the exact licence/comment pair and headers in every generated section, and byte equality with `final-review/model.mpd`. Never deliver an old model after a failed rebuild; refresh evidence if the finalized MPD changes.
- Check every board has a nonempty `mosaic.png` and every required file is linked; report missing evidence instead of claiming delivery is complete.

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/cards/review.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/review-and-deliver/references/docs-agent-cards-review.md)
- [docs/agent/guides/review-models.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/review-and-deliver/references/docs-agent-guides-review-models.md)
- [docs/agent/guides/xray.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/review-and-deliver/references/docs-agent-guides-xray.md)
