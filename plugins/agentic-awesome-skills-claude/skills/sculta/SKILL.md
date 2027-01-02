---
name: "sculta"
description: "Use Sculta to model, inspect and export a parametric 3D part, check watertight geometry and produce dimensioned previews."
risk: "critical"
source: "https://github.com/wrong-nebula/sculta/blob/e4962690a0464ec4183c9fb84c6055525f3aa78d/SKILL.md"
source_repo: "wrong-nebula/sculta"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/wrong-nebula/sculta/blob/36d0cfe89252ebdfd3bd8918f3783af2e897d275/LICENSE"
license_attribution: "The current guide is adapted from Sculta under MIT. The separate historical reference in references/guide.md remains GPL-3.0-or-later under LICENSE-GPL-3.0-or-later."
---

# Sculta — Headless 3D Modeling Skill

## When to Use

Use Sculta to model, inspect and export a parametric 3D part, check watertight geometry and produce dimensioned previews. For authorized multi-engine work, consult the [goal planner](https://github.com/wrong-nebula/sculta/blob/36d0cfe89252ebdfd3bd8918f3783af2e897d275/examples/goal-planner/README.md) before choosing additional tools.

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/wrong-nebula/sculta/blob/36d0cfe89252ebdfd3bd8918f3783af2e897d275/skills/sculta/SKILL.md). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Use an approved project directory and fresh output paths. Treat session logs as private project data.

This guide adapts the [MIT revision](https://github.com/wrong-nebula/sculta/blob/36d0cfe89252ebdfd3bd8918f3783af2e897d275/skills/sculta/SKILL.md). The source field records the initial import. The [earlier modeling reference](references/guide.md) comes from [the previous revision](https://github.com/wrong-nebula/sculta/blob/e4962690a0464ec4183c9fb84c6055525f3aa78d/SKILL.md) and retains its [GPL-3.0-or-later notice](LICENSE-GPL-3.0-or-later). Check syntax and limits against the installed version before using its examples.

## Choose an interface

Start an approved local MCP server with `sculta-mcp --root <project-dir>` to confine file access. Use `eval` for script edits, `inspect` for dimensions and diagnostics, `tx` for checkpoints and rollback, and `export` for files. Set `inline: false` when a saved PNG should stay out of chat. Enable the optional JSONL journal only in an authorized location.

For the CLI, inspect `sculta spec` and `sculta spec --topic limits` first. Use `sculta lint --json script.sculta` to check a script. For a strict four-view preview and export, run in a fresh output directory with a reviewed input file.

```bash
sculta eval --strict --critique --profile visual --scene --out scene.glb --render preview.png --view quad --size 1024 < script.sculta
```

## Model and verify

- For a dimensioned part, set units first, use Z-up coordinates and express related dimensions through shared parameters. Prefix temporary cutters with `_`. Batch related edits and compare the reported size, volume and clearances with the requested values.
- For a complex assembly, consult `sculta spec --topic patterns`. Model distinct parts with separate materials, use instances for repeated hardware and keep `--scene` or `scene: true` for multi-part previews and exports. Without it only the last modified part exports.
- Use strict evaluation. Check `WT=ok NM=0 B=0` and resolve any approximate Boolean warning. Restore a clean checkpoint after a permissive operation that shifted a tool. Never deliver a mesh that fails strict verification.
- Inspect the rendered views for silhouette, contacts and missing details. Fix specific problems and render again. Watertightness alone cannot establish dimensional accuracy or print readiness.

Consult the pinned [language and format reference](https://github.com/wrong-nebula/sculta/blob/36d0cfe89252ebdfd3bd8918f3783af2e897d275/docs/reference/language-and-formats.md) and the installed limits before large batches. For high repeat counts, prefer `inst` where supported.

## Example — multi-part rangefinder camera

```sculta
units("mm")
w = 132.0
d = 34.0
h = 74.0

_body_plan = fillet2d([(-w/2, -d/2, 9), (w/2, -d/2, 9), (w/2, d/2, 9), (-w/2, d/2, 9)], segs=8)
body_wrap = extrude2d(_body_plan, 7.0, h - 14.0)
  | mat("vulcanite", color=(0.11, 0.11, 0.12), metallic=0.05, roughness=0.82)
top_plate = extrude2d(_body_plan, h - 14.0, h)
  | mat("satin_chrome", color=(0.78, 0.80, 0.82), metallic=0.92, roughness=0.22)
base_plate = extrude2d(_body_plan, 0.0, 7.0)
  | mat("satin_chrome", color=(0.78, 0.80, 0.82), metallic=0.92, roughness=0.22)

lens_barrel = revolve([
  (18, 0), (27, 0), (27, 8), (24, 10), (24, 24), (26, 26), (26, 36), (22, 36), (22, 32), (18, 32), (18, 0)
], segs=48)
  | rot(90, 0, 0) | move(4, -d/2, h * 0.48)
  | mat("black_anodized", color=(0.09, 0.09, 0.10), metallic=0.82, roughness=0.34)
lens_glass = sphere(17.5, segs=32, rings=16) | scale(1.0, 0.28, 1.0)
  | move(4, -d/2 - 31.0, h * 0.48)
  | mat("coated_glass", color=(0.35, 0.52, 0.72, 0.42), metallic=0.05, roughness=0.06, transmission=0.85, ior=1.52)

_crank_profile = fillet2d([(0, 0, 0), (16, 0, 1.5), (20, 6, 1.5), (17, 9, 1.5), (12, 4, 1.0), (0, 4, 0)], segs=4)
rewind_crank = extrude2d(_crank_profile, -2.5, 2.5, plane="xz")
  | move(-48, 0, h)
  | mat("satin_chrome", color=(0.78, 0.80, 0.82), metallic=0.92, roughness=0.22)
```
This is a visual study. Repeating the first profile point keeps the barrel hollow. The glass has nominal radial clearance of 0.5 mm and no retaining hardware. Inspect contacts and clearances separately before any fabrication. Render and verify together with `sculta eval --strict --critique --profile visual --scene --render camera.png --view quad --size 1024 --out camera.glb camera.sculta`.
