---
name: "ldraw-render-views"
description: "Renders a model or section with ldraw-xray render: --section, --view (home front back left right top bottom), --parent to see where a section is mounted, --highlight and --ghost to pick out parts, --xray to see through a shell."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/render-views/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Render views

## When to Use

Renders a model or section with ldraw-xray render: --section, --view (home front back left right top bottom), --parent to see where a section is mounted, --highlight and --ghost to pick out parts, --xray to see through a shell, --steps for one image per source build step, --stud-map to colour parts by stud direction, plus --output, --force, --keep-intermediates and building a mosaic from render panels. Use when you need images of a section from given sides, its mounting in the parent, specific highlighted parts, what is hidden behind a shell, its build sequence or which way its studs point.

## Limitations

Adapted 2026-12-13 and edited 2027-01-01 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/render-views/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/render-views). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

`ldraw-xray render` produces images of a model or one section: from chosen sides, inside its parent, with parts highlighted or ghosted, with a shell x-rayed, one image per build step, or coloured by stud direction. The JSON contract, selectors and image legend are in the root [ldraw-xray](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/SKILL.md) skill. The examples use `8071.mpd`, a Technic bucket truck with sections such as `8071 - cabin.ldr`, `8071 - front-axle.ldr` and `8071 - crane.ldr`.

## Basic render

```sh
ldraw-xray sections 8071.mpd                         # names, steps and parents
ldraw-xray render 8071.mpd --output out/             # the whole (root) model
ldraw-xray render 8071.mpd --section '8071 - cabin.ldr' --view home --view front --output out/cabin/
```

Open `out/cabin/panels/*.png`. The following excerpt shows selected output fields. Use a fresh output directory for each example. Confirm the target before replacing a result.

```json
{
  "output": "/home/me/out/cabin",
  "recipe": "/home/me/out/cabin/recipe.json",
  "manifest": "/home/me/out/cabin/manifest.json",
  "images": [
    {"image": "/home/me/out/cabin/panels/01-home-view.png", "shows": "home view", "view": "home"},
    {"image": "/home/me/out/cabin/panels/02-front-view.png", "shows": "front view", "view": "front"}
  ]
}
```

| Option | Meaning |
|---|---|
| `--section NAME` | a name from `sections` (quote it); omitted = root model |
| `--view V` (repeat) | `home` (LeoCAD's 3/4 view), `front`, `back`, `left`, `right`, `top`, `bottom` |
| `--output DIR` / `-o DIR` | result directory; an existing result is refused |
| `--force` | overwrite an existing result |
| `--keep-intermediates` | also keep the raw LeoCAD images and generated models, for debugging |

Each image takes a few seconds: request only the views that answer your question. `right` shows the model's right side, seen from −X; `front` looks toward +Z.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Highlight and ghost · A section in its parent · X-ray: see through a shell
