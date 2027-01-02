---
name: "ldraw-fix-build-errors"
description: "Reads and acts on build, review and validate diagnostics: checks_passed, errors with their placement paths, warnings by code, next."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/fix-build-errors/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# Fix build errors

## When to Use

Reads and acts on build, review and validate diagnostics: checks_passed, errors with their placement paths, warnings by code, next. Lists the fix for each code (plan.schema, plan.authoring, assembly.body_overlap, assembly.duplicate, assembly.floating_group, assembly.became_floating, appearance.deep_overlap, appearance.exposed_side_studs, appearance.glass_obstructed, part.alias_or_internal, technic.*, coverage.*) and what validation does and does not cover. Use when a build fails or prints warnings, or when deciding whether a geometry report proves anything.

## Limitations

Adapted 2026-12-31 and edited 2027-01-01 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/fix-build-errors/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/fix-build-errors). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Act on what `build`, `review` and `validate` report: fix the first error, rebuild and repeat; check every warning in the render before delivering. `checks_passed` means no reported errors in the selected profile; **it never means a model is proven buildable**, and every report keeps `physical_validity: not_proven`.

## Examples

```bash
./ldraw-agent validate model.mpd --geometry --report out/validate.json
# Fix the first reported placement path (e.g., assembly.body_overlap), rebuild, and re-run validate.
```

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Read the summary · Fix by code · Repair by diagnostic family
