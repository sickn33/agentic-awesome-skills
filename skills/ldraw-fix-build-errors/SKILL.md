---
name: "ldraw-fix-build-errors"
description: "Reads and acts on build, review and validate diagnostics: checks_passed, errors with their placement paths, warnings by code, next."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/fix-build-errors/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Fix build errors

## When to Use

Reads and acts on build, review and validate diagnostics: checks_passed, errors with their placement paths, warnings by code, next. Lists the fix for each code (plan.schema, plan.authoring, assembly.body_overlap, assembly.duplicate, assembly.floating_group, assembly.became_floating, appearance.deep_overlap, appearance.exposed_side_studs, appearance.glass_obstructed, part.alias_or_internal, technic.*, coverage.*) and what validation does and does not cover. Use when a build fails or prints warnings, or when deciding whether a geometry report proves anything.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/fix-build-errors/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/fix-build-errors). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Read the summary that `build`, `review` and `validate` print and turn each diagnostic into a concrete change to the plan. Also: what the checks cover and what a pass does not prove. The overall build loop is in the root [ldraw-nova](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/SKILL.md) skill.

## Read the summary

Every run prints:

- `checks_passed`;
- `errors`, each with the placement paths it concerns in `at`;
- `warnings`, grouped by code with example placements;
- `next`, the step to take.

**Fix the first error, rebuild and repeat.** `--quiet` prints one line; `--report FILE` saves the complete report. A failed `build` writes `NAME.draft.mpd` beside the plan (keeping any earlier `NAME.mpd`), and `review --draft` renders the failing model so you can see the problem. `review --no-render` runs checks only; `--section NAME` checks one module's dependency closure.

If two repairs of the same interface fail, rebuild that interface alone in a small plan, check it, then put it back.

## Fix by code (plan builds)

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
| `technic.*` | A Technic rule failed: see the fix table in [technic](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/SKILL.md). |
| `coverage.*` | Something a check could not cover. Not an error, but look at those parts in the images. |

Warnings do not fail a build. Every `appearance.*` and `assembly.*` warning still names parts a person will notice: check them in the render before delivering ([review-and-deliver](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/review-and-deliver/SKILL.md)).

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Fix by family (MPD and lower-level validation) · Appearance checks in detail · What validation covers, and what it does not
