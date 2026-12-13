---
name: "ldraw-recipes-and-python"
description: "Use Python and LDraw Xray recipes to highlight parts, ghost assemblies and inspect build steps."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/recipes-and-python/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Recipes and Python

## When to Use

Reference for ldraw-xray recipes and the Python API: recipe.json fields (source, section, title, mosaic, mode, columns, panel_width, legend, style, panels), ordered layers and their options (highlight, ghost, steps, xray, recolour, stud_map, pose, axis, closeup, cutaway, components, contacts, collisions), scope, colours and swatches, views and explicit cameras (fixed, position/target/up/fov/orthographic, zplanes), pinned style defaults, stud-map colours, renderer limits, board run, and Session.render / Session.board with Style, Camera, XrayConfig and compose_mosaic. Use when a CLI flag cannot express the composition, when editing or replaying a saved recipe.json, or when scripting renders from Python.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/recipes-and-python/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/recipes-and-python). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Use a recipe when CLI flags cannot express what you need: ordered layer compositions, custom cameras, close-ups, recolouring, contact overlays or style changes. Every render and board saves a `recipe.json` that reproduces it; edit it or write one, then replay it. `board run recipe.json --output out/` and Python `Session.board(recipe, output="out")` share the same validation and renderer. Selector syntax is in the root [ldraw-xray](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/SKILL.md) skill.

```sh
ldraw-xray board run out/overview/recipe.json --output out/overview-v2/
```

## Recipe structure

```json
{
  "source": "model.mpd",
  "section": "wing.ldr",
  "title": "Wing inspection",
  "mosaic": true,
  "style": {"width": 1200, "height": 900},
  "panels": [
    {
      "label": "Shell transparent, step 3 highlighted",
      "view": "home",
      "layers": [
        {"layer": "xray", "select": "colour:15"},
        {"layer": "highlight", "select": "step:3"}
      ]
    },
    {
      "label": "Stud directions from the front",
      "view": "front",
      "layers": [{"layer": "stud_map"}]
    }
  ]
}
```

Only `source` and a nonempty `panels` list are required. **Unknown fields are errors; options are JSON values, not strings.** Relative `source` paths resolve beside the recipe (or from the current directory for Python mappings); written recipes use an absolute path. Omitted `section` means the root model.

| Recipe field | Default / meaning |
|---|---|
| `title` | `Inspection`; at most 120 characters |
| `mosaic` | `true`; plain renders save `false` |
| `mode` | `views`; `analysis` requires identical cameras, subject frames, and image dimensions |
| `columns`, `panel_width` | 2 columns, 800 pixels; allowed ranges 1–4 and 320–1600 |
| `legend` | Extra legend lines; the mosaic displays up to four lines including generated entries |
| `style` | Overrides to the pinned style settings below |

Each panel has optional `label` (≤180 characters; default `Panel N`), `parent` (an explicit section name; omit or `null` for an isolated render), `view` (default `home`), `layers` (default empty) and `camera`. A steps layer expands into labelled images for its nonempty source steps.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Layers · Views and cameras · Style
