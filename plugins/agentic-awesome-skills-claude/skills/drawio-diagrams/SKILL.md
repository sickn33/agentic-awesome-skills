---
name: drawio-diagrams
description: "Use when creating, validating, or re-exporting editable .drawio C4, DFD, UML sequence, ER/SQL DDL, and slide diagrams with non-crossing routing and native CLI export."
category: design
risk: critical
source: "https://github.com/websanya/drawio-diagrams/tree/47f08a360803615b1f354e6a32515e5c6e505125/skills/drawio-diagrams"
source_repo: websanya/drawio-diagrams
source_type: official
license: MIT
license_source: "https://github.com/websanya/drawio-diagrams/blob/47f08a360803615b1f354e6a32515e5c6e505125/LICENSE"
date_added: "2026-12-10"
author: websanya
tags: [drawio, diagrams, architecture, c4, dfd, sequence-diagram, er-diagram, orthogonal-routing, export]
---

# Draw.io diagrams

Create editable draw.io diagrams with manual layout, orthogonal routing,
font-metric text sizing, native XML export, and visual review.

Throughout this guide, `<SKILL_DIR>` refers to the directory containing this
`SKILL.md` file, such as `~/.agents/skills/drawio-diagrams` or the host
agent's installed skills directory. Resolve `scripts/` relative to
`<SKILL_DIR>`, not the project working directory.

## When to Use

- Creating or updating `.drawio` architecture, C4 (Context, Container,
  Component), data flow, UML sequence, ER / Crow's Foot, workflow, or
  presentation slide diagrams.
- Generating draw.io XML that must open in Draw.io Desktop or Confluence macros
  for manual editing without synthetic sequential IDs.
- Re-exporting manually edited `.drawio` files to PNG, SVG, PDF, or uncompressed
  XML without overwriting XML changes.

Do not use this skill for physical L1 or L2 site network port maps, rack or RJ45
panels, or Wi-Fi site plans, for executable OMG BPMN 2.0 XML engines, or when
the user wants inline Mermaid or PlantUML only.

## Core invariants

1. **Native editable XML by default.** Emit uncompressed UTF-8 XML with
   `compressed="false"`, `host="Electron"`, a 20-character native diagram ID,
   and 20-character cell prefixes (`<id20>-<n>`) instead of sequential `node1`
   or `e1` IDs. Pass `id_seed` or `--preserve-ids` for clean git diffs across
   rebuilds. Files open in Draw.io Desktop and Confluence macros without
   conversion errors. Keep the `.drawio` source next to every export.
2. **Manual layout over auto-layout.** Position nodes along the natural flow of
   signal, data, or process with explicit routing corridors. Never rely on
   automatic graph layout for final diagrams.
3. **Orthogonal routing without crossings.** Use
   `edgeStyle=orthogonalEdgeStyle;rounded=1`, pinned port anchors via `exitX`,
   `exitY`, `entryX`, `entryY`, `exitPerimeter=0`, and `entryPerimeter=0`, and
   explicit `<Array as="points">` waypoints. Order parallel turns so edges never
   cross. Read [references/xml-and-routing.md](references/xml-and-routing.md) for
   turn ordering, bus bars, and direction rules.
4. **Four-layer z-order.** Emit cells in exact order: background and zones, then
   edges, then nodes, then labels and zone titles. Place edge labels near
   straight segments with a background matching the preset. Render zone titles last
   on zone-colored fill above all edges.
5. **Preserve manual edits with `--export-only`.** Every generator script must
   support `--build-only` and `--export-only`. After a human edits the `.drawio`
   file in Draw.io Desktop, run `--export-only` to render PNG, SVG, or PDF
   without overwriting XML.
6. **Native draw.io export only.** Render through
   `<SKILL_DIR>/scripts/drawio_export.py`. It launches macOS `draw.io.app` via
   Launch Services with `kqueue` exit-status tracking to avoid
   `electron/electron#52815`, wraps headless Linux in `xvfb-run`, and locates
   Windows `draw.io.exe`. Never use `rsvg-convert` or third-party SVG rasterizers.
7. **No secrets in shared diagrams.** Never place passwords, API tokens, or
   private keys in `.drawio` files or rendered images.

## Notations and built-in stencils

Load only the reference file needed for the requested notation:

| Diagram type | Module or CLI | Read first |
| --- | --- | --- |
| C4 (Context, Container, Component) | `C4Diagram` (`scripts/notations/c4.py`) | [references/notations/c4.md](references/notations/c4.md) |
| UML Sequence (actors, bars, `alt`/`opt`/`loop`, pagination) | `SequenceDiagram` (`scripts/notations/sequence.py`) | [references/notations/sequence.md](references/notations/sequence.md) |
| ER / Crow's Foot and SQL DDL | `ERDiagram` (`scripts/notations/er.py`), `scripts/ddl_to_drawio.py` | [references/notations/er.md](references/notations/er.md) |
| AWS4, Kubernetes, C4, ER, flowchart, visual-only BPMN shapes | Built-in `shape=mxgraph.*` stencils | [references/shapes-catalog.md](references/shapes-catalog.md) |

## Workflow

### Step 1. Select a preset and canvas

Use `pastel-technical` when the user specifies no preset. It sets Arial, five
pastel roles, an 800 px vertical page or a 1320 px wide map, and `shadow=0`.

Read [references/presets.md](references/presets.md) for `architecture-classic`,
`slide-clean`, `editorial-light`, `editorial-dark`, and local overrides via `~/.config/drawio-diagrams/presets.json`
or `--presets-file`.

### Step 2. Design flow, corridors, and split strategy

- Lay out nodes left to right or top to bottom along the primary flow.
- Keep 4 px or 10 px grid increments, equal padding inside sibling cards, and
  aligned baselines across columns and rows.
- For UML sequence diagrams, prefer `SequenceDiagram` (see
  [references/notations/sequence.md](references/notations/sequence.md)): it
  computes actor widths, widens gaps to fit labels, renders activation bars and
  `alt`/`opt`/`loop` frames, and splits tall flows across pages automatically.
- Keep one color for one meaning across every page in a set, distinguish link
  types with text or dash patterns for grayscale readability, and include a
  legend when multiple line or node categories appear.

### Step 3. Build with `<SKILL_DIR>/scripts/drawio_kit.py`

Write a project build script that locates `<SKILL_DIR>/scripts` and calls
`run_build_cli(...)`. It uses only the Python standard library, reads Pillow TTF
metrics when Pillow is installed, and falls back to built-in glyph widths
otherwise.

`run_build_cli` invokes `build_fn(presets_file: Path | None) -> DiagramBook` with
a single `Path | None` argument from `--presets-file`:

```python
import os
import sys
from pathlib import Path

for candidate in (
    os.environ.get("DRAWIO_SKILL_SCRIPTS"),
    Path.home() / ".agents/skills/drawio-diagrams/scripts",
    Path.home() / ".claude/skills/drawio-diagrams/scripts",
    Path.home() / ".codex/skills/drawio-diagrams/scripts",
    Path.home() / ".cursor/skills/drawio-diagrams/scripts",
    Path.home() / ".gemini/config/skills/drawio-diagrams/scripts",
    Path.home() / ".gemini/antigravity/skills/drawio-diagrams/scripts",
):
    if candidate and (Path(candidate) / "drawio_kit.py").is_file():
        sys.path.insert(0, str(candidate))
        break

from drawio_kit import DiagramBook, DiagramPage, run_build_cli


def build(presets_file: Path | None) -> DiagramBook:
    book = DiagramBook()
    p = DiagramPage("Overview", preset="pastel-technical", width=800, height=640, presets_override=presets_file)
    # Use p.header(), p.card(), p.box(), p.bus(), p.zone(), p.edge(), p.text(), p.edge_label(), p.legend()
    book.add_page(p)
    return book


if __name__ == "__main__":
    raise SystemExit(run_build_cli(Path(__file__).with_suffix(".drawio"), build))
```

- `run_build_cli(...)` provides `--build-only`, `--export-only`,
  `--preserve-ids`, `--notation`, `--routing-checks`, `--no-routing-checks`,
  `--skip-validate`, `--out-dir`, `--pages`, `--formats`, `--scale`, `--border`,
  `--theme`, `--embed-diagram`, `--no-embed-diagram`, `--check-no-yo`,
  `--strict-warnings`, and `--presets-file`.
- Use `p.corridor_route(...)`, `p.fan_out(...)`, and `auto_size_box(...)` for
  non-crossing multi-branch layouts. Import notation helpers directly from
  `drawio_kit` (`C4Diagram`, `SequenceDiagram`, `ERDiagram`, `ERTable`,
  `ERColumn`) or `notations.*`.
- To embed an icon or image in a node, prefer built-in stencils in
  [references/shapes-catalog.md](references/shapes-catalog.md); for custom
  rasters, pass `extra="shape=image;image=data:image/png,<base64_payload>;"`
  without `;base64`.

### Step 4. Validate before export

Run the static XML, geometry, routing (`EDGE_CROSSING`, `EDGE_THROUGH_NODE`,
`Z_ORDER_VIOLATION`), overlap, text-fit, and secret linter on every `.drawio`
file (pass `--notation c4|sequence|er` for notation checks, or
`--no-routing-checks` when validating heavily hand-edited legacy XML):

```bash
python3 "<SKILL_DIR>/scripts/validate_drawio.py" --strict-warnings path/to/diagram.drawio
# Add --check-no-yo for Russian and Cyrillic diagrams, --notation c4|sequence|er when applicable
```

Fix every reported error until the exit code is `0`.

### Step 5. Export with `<SKILL_DIR>/scripts/drawio_export.py`

Export through the native draw.io CLI wrapper, or through your project script's
`run_build_cli` and `--export-only`:

```bash
# Documentation: 2x PNG and embedded-diagram SVG for every page
python3 "<SKILL_DIR>/scripts/drawio_export.py" path/to/diagram.drawio \
  --out-dir path/to/diagrams --all-pages --formats png,svg --scale 2 --border 15 --embed-diagram

# Presentation slides: 3x PNG with embedded draw.io data and zero border
python3 "<SKILL_DIR>/scripts/drawio_export.py" path/to/slides.drawio \
  --out-dir path/to/slides-png --all-pages --formats png --scale 3 --border 0 --embed-diagram

# Confluence upload: re-save uncompressed XML through Draw.io Desktop
python3 "<SKILL_DIR>/scripts/drawio_export.py" path/to/diagram.drawio \
  --output path/to/published.drawio --formats xml --uncompressed
```

To open a diagram in Draw.io Desktop on macOS, run `open -a draw.io <file>`.

### Step 6. Inspect visually and sync

1. **Inspect every exported PNG and PDF visually before finishing.** Passing XML
   validation does not guarantee readable line wraps or even whitespace. Follow
   [references/checklist.md](references/checklist.md).
2. **Independent design review.** For client architecture documents, conference
   decks, or printouts, run an independent visual review on the rendered PNGs.
3. **Keep artifacts in sync.** When facts, topology, or copy change in
   documentation or code, update `.drawio`, re-export PNG and SVG, and rebuild
   any parent PDF or PowerPoint file in the same task.

## Examples

For a queue with a producer and two workers, or a C4 Level 2 container map, create an editable `.drawio` diagram with labeled edges and pinned ports. Validate XML, routing, and WCAG 1.4.11 contrast (`--check-contrast`), then inspect the exported PNG if Draw.io Desktop is available.

To generate a Crow's Foot ER diagram directly from SQL DDL and validate it offline:

```bash
python3 "<SKILL_DIR>/scripts/ddl_to_drawio.py" schema.sql --output schema.drawio --preset editorial-dark
python3 "<SKILL_DIR>/scripts/validate_drawio.py" --strict-warnings --notation er --check-contrast schema.drawio
```

## Limitations

- Rendering PNG, SVG, or PDF files and re-saving XML require a local Draw.io
  Desktop installation. Headless Linux environments also need `xvfb-run`.
- Without Pillow and local TTF files installed, text width checks use built-in
  character heuristics, so visual inspection of rendered images remains mandatory.
- Static validation inspects XML geometry, routing, contrast, and syntax; it
  does not evaluate visual balance, unintended line wraps, or semantic accuracy.
- The SQL DDL parser (`scripts/ddl_to_drawio.py`) handles standard relational
  `CREATE TABLE` and `ALTER TABLE` statements rather than vendor-specific stored
  procedures or dialect extensions.
- Physical L1 or L2 site network port maps, rack diagrams, Wi-Fi floor plans,
  and executable OMG BPMN 2.0 XML are outside the scope of this skill.

## Provenance and operational boundaries

- Imported from
  [websanya/drawio-diagrams](https://github.com/websanya/drawio-diagrams/tree/47f08a360803615b1f354e6a32515e5c6e505125/skills/drawio-diagrams)
  at `v1.2.2` (`47f08a360803615b1f354e6a32515e5c6e505125`) under the bundled
  [MIT license](LICENSE).
- `scripts/drawio_kit.py`, `scripts/notations/__init__.py`,
  `scripts/notations/c4.py`, `scripts/notations/sequence.py`,
  `scripts/notations/er.py`, `scripts/ddl_to_drawio.py`,
  `scripts/validate_drawio.py`, and `scripts/drawio_export.py` use only the
  Python 3.10+ standard library plus optional local Pillow. The Python scripts
  make no network calls and send no telemetry. The builder reads local TTF
  fonts and optional preset files, including
  `~/.config/drawio-diagrams/presets.json` unless `DRAWIO_IGNORE_USER_PRESETS=1`.
  `ddl_to_drawio.py` reads the user-supplied SQL DDL file and writes only the
  requested `.drawio` output path. The builder writes the requested `.drawio`
  path directly. The exporter checks local renderer paths, creates output
  directories as needed, and replaces exports atomically from temporary sibling
  files with `os.replace`. On macOS, it captures renderer logs in a temporary
  directory.
- `drawio_export.py`
  invokes local Draw.io Desktop (`open -a ... -g -n -W` with a unique
  `--drawio-launch=<uuid>` argument on macOS, optional `xvfb-run` on headless
  Linux, or `draw.io.exe` on Windows). Subprocesses use argument lists without
  a shell. On macOS, `pgrep` locates the launch by its token and app name for
  exit-status tracking. On timeout, the wrapper stops its own launcher and
  signals matching renderer processes, using `ps` to verify a cached PID
  when needed.
- Treat third-party `.drawio` XML and SQL DDL files as untrusted data. Run
  `validate_drawio.py` before using the standalone exporter. Its checks for
  secret patterns and external image URIs use static heuristics and can miss
  sensitive text.

## Copy, anti-slop, and Russian rules

- Write short, factual labels without filler, decorative badges, emojis,
  gradients, or drop shadows (`shadow=0`). Never add captions that repeat what
  the diagram already shows, and never put changelog banners on diagrams.
- Use plain terms instead of raw internal identifiers when non-authors will read
  the diagram.
- **Russian and Cyrillic diagrams.**
  - Use `е` and `Е` instead of `ё` and `Ё` across titles, nodes, edge labels, and
    legends, unless the user requests that spelling.
  - Avoid em dashes; use short noun phrases or a colon.
  - Reserve 15 to 20 percent extra horizontal margin for wide Cyrillic glyphs
    such as `Ш`, `Щ`, `Ж`, `Ю`, and `М` when estimating box widths.
