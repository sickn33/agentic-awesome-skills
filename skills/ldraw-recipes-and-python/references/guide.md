# ldraw-recipes-and-python

## Layers

Layers apply **in order**.

| Layer | Options and defaults |
|---|---|
| `highlight` | `select` required when isolated; defaults to `section` in a parent panel. `scope` defaults to the rendered block |
| `ghost` | No options; requires a highlight |
| `steps` | All nonempty steps by default. Use `numbers: [3, 7]` or inclusive `first` / `last` bounds |
| `xray` | Required `select`; `colour: 47` (Trans-Clear); `scope: "section"` |
| `recolour` | Required `select`; `colour: "group:A"`; `scope: "section"` |
| `stud_map` | `select: "all"`; `scope: "section"` |
| `pose` | Required `select`; `point: [0,0,0]`, `direction: [0,0,1]`, `angle: 0` degrees; `scope: "section"` |
| `axis` | `point: [0,0,0]`, `direction: [0,0,1]`; `length` and `radius` sized automatically |
| `closeup` | `select: "section"`, `scope` defaults to the rendered block, `view: "home"`, `margin: 1.25`. Use `select: "all"` when isolated |
| `cutaway` | `view: "front"`, `depth: 0.5` between 0 and 1 |
| `components` | Recolour connected groups other than the largest |
| `contacts` | Connector markers; `radius: 2.5` |
| `collisions` | Recolour overlap candidates; `min_depth: 2` LDraw units |

- `scope` is `section` or `parent`. Colours accept LDraw codes, swatch names such as `Xray_Glass`, or `group:A` … `group:F`. Vectors are three finite numbers; directions nonzero; dimensions and step numbers positive.
- Recolouring and x-ray flatten selected child models, so explicit colours inside them also change. Later operations can replace earlier colours.
- Highlighting moves the selection to a synthetic final step. Ghosting replaces other parts' colours, so inspection colours survive only on highlighted parts. Steps cannot combine with highlight or ghost.
- Content layers edit the section, which also changes its appearance inside a parent. Parent highlighting works on parent placements; it cannot highlight leaves inside the child.
- Connection overlays and source-step renders need an isolated section; connection overlays ignore poses. Apply `xray` before `contacts` to see markers between parts ([pivots-and-connections](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/pivots-and-connections/SKILL.md)).

Example close-up composition:

```json
{
  "source": "model.mpd",
  "section": "wing.ldr",
  "title": "Wing: shell and hidden gear",
  "panels": [
    {"label": "As built", "view": "home"},
    {"label": "Shell x-rayed, gear highlighted", "view": "front",
     "layers": [{"layer": "xray", "select": "colour:15"}, {"layer": "highlight", "select": "part:3647"}]},
    {"label": "Close-up of the gear", "view": "home",
     "layers": [{"layer": "highlight", "select": "part:3647"}, {"layer": "closeup", "select": "part:3647"}]}
  ]
}
```

## Views and cameras

Views: `home`, `front`, `back`, `left`, `right`, `top`, `bottom`, named as in LeoCAD (`right` shows the model's right side from −X, `left` from +X). LDraw −Y is up; front looks toward +Z. Normal views fit the part bounds. Cutaways need an axis-aligned view (depth 0 = nearest face, 1 = farthest; cut surfaces are not capped).

A panel may replace `view` with `camera`:

```json
{"label": "Fixed camera", "camera": {"fixed": "home"}, "layers": []}
```

Fixed cameras frame the unposed block's bounding sphere and are shared for the same parent and view, keeping pose sweeps at one scale. Explicit camera:

```json
{
  "label": "Custom camera",
  "camera": {
    "position": [200, -200, -200],
    "target": [0, 0, 0],
    "up": [0, -1, 0],
    "fov": 30,
    "orthographic": false
  }
}
```

- Explicit cameras need both `position` and `target`. Optional `zplanes: [near, far]` with `1 <= near < far`.
- A panel cannot combine `camera` with a `closeup` or `cutaway` layer. Without a camera, the last `closeup` supplies the camera unless a `cutaway` is present; the last cutaway wins.

## Style

Defaults are pinned so saved LeoCAD GUI preferences do not change renders:

| Style fields | Defaults |
|---|---|
| `width`, `height` | 1200, 900 |
| `stud_style`, `auto_edges` | 6, `true` |
| `edge_contrast`, `light_dark` | 1.0, 0.5 |
| `line_width`, `aa_samples`, `shading` | 2, 4, `full` |
| `highlight`, `fade` | `#FFFF00FF`, `#40C0C0C0` in LeoCAD's `#AARRGGBB` format |
| `backdrop` | `#EEF1F4` |
| `outline`, `outline_width` | `#2A2F36`, 2 pixels; `outline: null` disables it |

LeoCAD 25.09 needs stud style 6 or 7 for its high-contrast edge options. It writes transparent PNGs; ldraw-xray flattens them onto the backdrop and traces an outline from opaque pixels. Rendering uses a temporary library wrapper with extended colours and materialized embedded parts (direct and model-local colours are unreliable in LeoCAD); the real library stays read-only.

Stud-map colours: up `#EDD4F7`, +X `#FF0078`, −X `#FF5500`, +Z `#0500FF`, −Z `#00FFE0`, down `#BCF747`, odd angle `#7C49FF`, in the chosen scope's coordinates (a parent may rotate the section; the manifest records parent placements). `ldraw-xray palette` lists every swatch; `palette --check` checks their distance from the installed LDraw colours.

## Python

```python
from pathlib import Path
from ldraw_xray import Session

session = Session()  # reads LDRAW_DIR, LEOCAD, LDRAW_SHADOW
manifest = session.render(
    "model.mpd",
    section="wing.ldr",
    output="out",
    layers=[{"layer": "xray", "select": "colour:15"}, {"layer": "highlight", "select": "step:3"}],
    views=["home", "front"],
)
images = [Path(manifest["output"]) / panel["image"] for panel in manifest["panels"]]

session.board("out/recipe.json", output="replay")
```

| Call | Extra options |
|---|---|
| `Session.render(...)` | `cameras=[Camera(...)]`, `style=Style(...)`, `force=True`, `keep_intermediates=True` |
| `Session.board(recipe, output=...)` | `force=True`, `keep_intermediates=True`, `mosaic=False` (overrides the recipe) |

`XrayConfig`, `Style`, `Camera` and `compose_mosaic` are also public. The docs do not list their constructor fields beyond what is shown here; check `help()` on the installed package before relying on other arguments.

## Source docs

Verbatim copies, for details not covered above:

- [docs/reference.md](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/recipes-and-python/references/docs-reference.md)
- [README.md](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/recipes-and-python/references/README.md)
