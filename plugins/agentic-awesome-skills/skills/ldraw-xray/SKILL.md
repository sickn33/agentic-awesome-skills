---
name: "ldraw-xray"
description: "Inspect a brick model in LeoCAD with cutaways, stud maps, exploded views and pose comparisons."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# ldraw-xray

## When to Use

Gives agents eyes on LDraw models (.ldr/.mpd): the ldraw-xray CLI renders a model or one of its sections with LeoCAD, with highlighting, ghosting, x-ray, build steps, stud maps, poses and cutaways, and lays images out on a labelled board (mosaic.png). Covers install and settings (LeoCAD, LDRAW_DIR, LDRAW_SHADOW, LDRAW_XRAY_CACHE, doctor), the JSON output contract and exit codes, the sections → overview → specific question workflow, the selector language (all, section, line:, step:, part:, colour:, ref:, |, !), rules that trip agents and how to read the images. Use when you need to look at, inspect or render an LDraw model or submodel, check how a section is mounted or built, or before running any ldraw-xray command (doctor, sections, render, board, axes, connections, palette, mosaic).

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

ldraw-xray gives you eyes on LDraw models (`.ldr` / `.mpd`). It renders a model, or one of its sections (submodels), with LeoCAD and adds what plain renders don't show: highlighting, ghosting, x-ray, the section in its parent, build steps, stud maps, axes, poses and cutaways. It lays the images out on a labelled inspection board (`mosaic.png`). **Then you open the PNGs and look.** Source files and the parts library are never modified.

## Before you start

```sh
ldraw-xray doctor          # "renders": true means you can render
```

- If `renders` is false, read `errors`: LeoCAD, the LDraw library (`LDRAW_DIR`) or both are missing. Ask the user to install or configure them (see [Install](#install)). Don't download the library or install LeoCAD yourself unless asked.
- `sections`, `palette` and `mosaic` work without LeoCAD or a library.
- Inside the ldraw-xray source checkout, prefix commands with `uv run` (or use `.venv/bin/ldraw-xray`). Projects that install it locally call that path instead (ldraw-nova uses `bin/ldraw-xray`). `python -m ldraw_xray` is the same as `ldraw-xray`.

## The contract

- Every command prints **one JSON object** on stdout. Paths in it are absolute.
- Errors are JSON on stderr: `{"error": "..."}`. Error messages say what to change.

| Exit | Meaning |
|---|---|
| 0 | done; the JSON result is on stdout |
| 1 | execution failed (LeoCAD, files); the error is JSON on stderr |
| 2 | bad input or setup: missing file, unknown section, bad selector, no library; fix the command |

- Renders and boards return `images[]` (each with `image`, `shows`, `view`, `step`, `notes`, `warnings`) and, for boards with 2–12 images, `mosaic`. **Open those files to see the result.** Read `notes` and `warnings`: empty selections and skipped parts are reported there, not as failures.
- An output directory that already holds results is refused: use a new one or `--force`. Unrelated files in the folder are kept.
- Each image takes a few seconds. Ask for the views you need, not all seven.

Output layout:

```
out/
├── panels/          # one PNG per image: 01-home-view.png, 02-front-view.png, ...
├── mosaic.png       # boards with 2-12 images
├── recipe.json      # replay with `ldraw-xray board run`
└── manifest.json    # what each image shows, notes, versions, source hash
```

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Workflow · Selectors · Rules that trip agents
