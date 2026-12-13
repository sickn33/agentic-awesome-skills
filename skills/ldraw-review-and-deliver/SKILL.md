---
name: "ldraw-review-and-deliver"
description: "Reviews a built model visually and delivers it: review PLAN --outdir (BOM, previews, --views, --draft), opening and comparing images with the brief, the mandatory before/after silhouette boards for vehicles."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/review-and-deliver/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Review and deliver

## When to Use

Reviews a built model visually and delivers it: review PLAN --outdir (BOM, previews, --views, --draft), opening and comparing images with the brief, the mandatory before/after silhouette boards for vehicles, rendering modules alone or in place with bin/ldraw-xray (boards, stud maps, cutaways, mosaic.png), then the delivery rules: metrics.md timing for every stage in seconds and hh:mm:ss, visual evidence, ai-NAME.mpd named after the model (ai- prefix, e.g. ai-ford-mustang.mpd) with [AI-GENERATED] title, Author, CC-BY-NC licence and keywords via finalize, and final review of the delivered bytes. Use after a build passes, when inspecting a warning in the render, and before handing a model to the user.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/review-and-deliver/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/review-and-deliver). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Look at a built model, inspect anything a warning names with `bin/ldraw-xray`, then finalize and hand over exactly the three mandatory deliverables: timing metrics, visual evidence and `ai-NAME.mpd` (named after the model) with the required metadata. Checks cannot tell whether a model looks right; the images can. Neither checks nor images prove clutch, strength or motion. Fixing diagnostics: [fix-build-errors](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/fix-build-errors/SKILL.md).

## Review the plan

```sh
./ldraw-agent review output/TASK/model.plan.json --outdir output/TASK/review
```

- `review` rebuilds the plan, runs every check (source, geometry, declared structural and flex checks), writes the BOM, renders previews (home, top and front by default; choose others with `--views home front back left right top bottom`) and compares the renderer's BOM with the model's, against frozen bytes.
- Rerunning on an unchanged plan reuses the bundle; a changed plan replaces it; `--force` recomputes anyway.
- **Files you add to the bundle stop the review**: keep notes outside it.
- `--draft` renders a failing model; `--no-render` runs checks only (skipped stages are not passing evidence); `--section NAME` reviews one module (excluding parent and sibling interactions).

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Look at the model · Inspect with ldraw-xray · Deliver
