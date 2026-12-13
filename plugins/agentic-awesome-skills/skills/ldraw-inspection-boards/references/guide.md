# ldraw-inspection-boards

## Mosaic rules

- A mosaic is written for boards with **2–12 images**. More than 12 (many `--steps`, many `--angles`) needs `--no-mosaic`, which writes only the panels. To keep a mosaic for every board, split the evidence into several boards of at most 12 images.
- `ldraw-xray mosaic out/manifest.json --output board.png` builds a mosaic from any render or board manifest, without LeoCAD (`--columns`, `--panel-width` set the layout).
- Every board task also accepts `--force`, `--keep-intermediates`, `--no-mosaic` and the setting flags (`--library`, `--leocad`, `--shadow`, `--no-shadow`, `--cache-dir`); `board TASK --help` lists them.
- Views on a board are framed independently, so compare shapes across panels, not sizes. Pivot boards share one camera, so poses are comparable.

## Results

Each board writes `panels/`, `mosaic.png`, `recipe.json` and `manifest.json` (what each image shows, notes, versions, source hash). Open `mosaic.png`, then the full-size panels for small details, and read each image's `notes` and `warnings`. An existing output directory is refused unless you pass `--force`.

To change a board (labels, views, layers, colours, cameras, image size), edit its `recipe.json` and replay it:

```sh
ldraw-xray board overview 8071.mpd --section '8071 - crane.ldr' --output out/overview/
$EDITOR out/overview/recipe.json
ldraw-xray board run out/overview/recipe.json --output out/overview-v2/
```

Recipe format: [recipes-and-python](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/recipes-and-python/SKILL.md).

## Source docs

Verbatim copies, for details not covered above:

- [README.md](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/inspection-boards/references/README.md)
- [AGENTS.md](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/inspection-boards/references/AGENTS.md)
