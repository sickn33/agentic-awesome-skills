# Style presets and custom overrides

`<SKILL_DIR>/scripts/drawio_kit.py` defines three built-in presets with neutral
semantic palettes. Pick one per deliverable and keep one color for one meaning
across all pages.

## 1. `pastel-technical`, default preset

Use this preset for technical guides, observability documentation, runbooks,
system overviews, and architecture diagrams.

- **Font.** `Arial`, falling back to sans-serif when unavailable on Linux.
- **Canvas.**
  - Vertical documentation pages use an 800 px width fitted vertically to
    content, white `#FFFFFF` background, `page=True`, `grid=True`, `grid_size=10`,
    and `--border 15`.
  - Wide horizontal maps use a 1320 px width on `#FFFFFF`.
  - For standalone 16:9 dark-hero slides, for example 1600 by 900 px on `#F3F6FC`
    with navy accent cards, define a custom override in `presets.json`.
- **`card()` defaults.** `rounded=1;arcSize=12;absoluteArcSize=1;html=1;whiteSpace=wrap;overflow=hidden;strokeWidth=1.4;align=left;verticalAlign=middle;spacing=16;shadow=0;`
- **Typography defaults in `drawio_kit.py`.** `header()` uses 12 px bold
  `#64748B` for eyebrows, 26 px bold `#12213A` for page titles, and 15 px
  `#56657B` for subtitles. `card()` uses 19 px bold accent titles and 15 px
  `#12213A` body text. `edge()` and `edge_label()` default to 12 px; increase
  edge labels to 14 to 16 px on wide or slide canvases.
- **Semantic palette in `roles`.**

| Role | Fill | Stroke | Accent or heading | Suggested meaning |
|---|---|---|---|---|
| `blue` | `#EFF6FF` | `#93B4ED` | `#1D4ED8` | Primary services, core apps, main flow |
| `teal` | `#ECFDF5` | `#82C7B4` | `#0F766E` | Healthy path, gateways, storage, verified state |
| `purple` | `#F5F3FF` | `#BAA5EC` | `#6D28D9` | Clients, user interfaces, control plane |
| `amber` | `#FFFBEB` | `#E9C879` | `#A16207` | Alerts, queues, external boundaries, edge cases |
| `slate` | `#F1F5F9` | `#CBD5E1` | `#334155` | Neutral components, infrastructure, notes |
| `zone` | `#F8FAFC` | `#CBD5E1` | `#334155` | Dashed grouping boundary with `dashed: true` |

- **Edges in `edges`.** `flow` uses `#64748B`, `blue` uses `#2563EB`, `teal` uses
  `#0F766E`, `purple` uses `#7C3AED`, `amber` uses `#B45309`, and `dash` uses
  `#64748B` with a `6 4` dash pattern.
- **Recommended export.** `--formats png,svg --scale 2 --border 15 --embed-diagram`.
  SVG disables `--embed-svg-fonts` by default.

---

## 2. `architecture-classic`

Use this preset for client HLD and DFD diagrams, UML sequence diagrams,
Confluence attachments, and integration specifications.

- **Font.** `Arial`.
- **Canvas.** White `#FFFFFF`, `grid=False`, `shadow=0`. `DiagramPage` defaults
  to `page=True` for bounded canvas checks with `check_bounds=True`; pass
  `page=False` for an unbounded canvas.
- **Shapes.** `box()` uses rounded rectangles with `radius=8` and
  `absoluteArcSize=1`; pass `radius=6` for tighter corners. Databases and object
  storage use `shape=cylinder3;boundedLbl=1;size=9`, grouping zones use
  `dashed=1;dashPattern=4 4`, and message brokers use elongated `bus()` bars.
- **Semantic palette in `roles`.**

| Role | Fill | Stroke | Font | Default size and shape | Meaning |
|---|---|---|---|---|---|
| `user` | `#91B601` | `#6E8A00` | `#1A1A1A` | `13px`, rect | End user, mobile or web client |
| `core` | `#1F4E78` | `#16395A` | `#FFFFFF` | `14px` bold, rect | Primary backend or core system |
| `comp` | `#2F5F8C` | `#1F4E78` | `#FFFFFF` | `13px`, rect | Internal service, broker, or bus |
| `db` | `#2F5F8C` | `#1F4E78` | `#FFFFFF` | `13px`, `cylinder` | Database, keystore, or object storage |
| `ext` | `#F2F2F2` | `#7F7F7F` | `#262626` | `13px`, rect | External or third-party system |
| `note` | `#FFFFFF` | `#1F4E78` | `#1F4E78` | `12px`, left-aligned | Processing rule, guard, or step note |
| `highlight` | `#D9E7F3` | `#1F4E78` | `#1F4E78` | `13px`, rect | Alt-frame tab or callout tag |
| `zone` | `#F7F9FB` | `#8EA9C1` | `#1F4E78` | `14px`, dashed | Service boundary |
| `zone-green` | `#F6FAEC` | `#91B601` | `#4D6100` | `14px`, dashed | Client device or trust boundary |
| `zone-grey` | `#FAFAFA` | `#A6A6A6` | `#404040` | `14px`, dashed | Corporate, external, or internet zone |

- **Edges in `edges`.** `flow` uses solid `#4F6272`, `dash` uses `#4F6272` with
  a `6 4` dash pattern for replies, object storage, or optional paths, and
  `accent` uses solid `#6E8A00` for Kafka or event buses.
- **Recommended export.** `--formats png --scale 2 --border 10`. Add
  `--formats xml --uncompressed --output published.drawio` for Confluence uploads.

---

## 3. `slide-clean`

Use this preset for conference talks and slide diagrams in PowerPoint, Keynote,
or Google Slides.

- **Font.** `Montserrat`. When `Montserrat` TTF is not installed locally,
  `drawio_kit.py` falls back to `Arial` with a 1.08 width multiplier.
- **Canvas.** The 1120 by 440 px canvas fits inside a 16:9 slide body and keeps
  slide titles and deck chrome in the presentation tool. Set `grid=True`,
  `grid_size=4`, and `explicit_bg_rect=True` on `#FFFFFF`.
- **Typography.** Role defaults use 20 to 24 px text and `shadow=0`. Pass
  `stroke_width=2.0` on `box()` and `stroke_width=2.5` on `edge()` for projection
  readability.
- **Semantic palette in `roles`.**

| Role | Fill | Stroke | Font | Meaning |
|---|---|---|---|---|
| `accent` | `#F3F9EA` | `#78BE21` | `#111111` | Highlighted stage, outcome, or key block |
| `card` | `#FFFFFF` | `#CFCFCF` | `#111111` | Standard step or option |
| `muted` | `#FAFAFA` | `#CFCFCF` | `#111111` | Context, header, or secondary row |
| `plain` | `none` | `none` | `#111111` | Annotations and callouts |
| `zone` | `#FAFAFA` | `#CFCFCF` | `#444444` | Dashed grouping frame at 20 px |

- **Edges in `edges`.** `flow` uses solid `#444444`, `accent` uses solid
  `#78BE21`, and `dash` uses `#78BE21` with a `6 4` dash pattern for feedback
  loops or optional branches.
- **Recommended export.** `--formats png --scale 3 --border 0 --embed-diagram`.

---

## Local brand overrides for private or team palettes

Never hardcode private client or corporate palettes in the public skill. Store
local overrides outside git at:

```text
~/.config/drawio-diagrams/presets.json
```

You can also pass `--presets-file /path/to/brand-presets.json` to your build
script. `drawio_kit.py` merges partial overrides into built-in presets while
keeping sibling roles intact. Set `DRAWIO_IGNORE_USER_PRESETS=1` or
`include_user_config=False` for isolated builds that ignore
`~/.config/drawio-diagrams/presets.json`.

Supported JSON schema:

```json
{
  "my-brand": {
    "font": "Montserrat",
    "background": "#FFFFFF",
    "title_color": "#111111",
    "subtitle_color": "#444444",
    "eyebrow_color": "#64748B",
    "grid": true,
    "grid_size": 10,
    "roles": {
      "primary": {
        "fill": "#F3F9EA",
        "stroke": "#78BE21",
        "accent": "#4D7C0F",
        "font": "#111111",
        "font_size": 14,
        "bold": false,
        "align": "center",
        "shape": "rect",
        "dashed": false
      }
    },
    "edges": {
      "flow": {"stroke": "#444444", "font": "#444444", "dashed": false}
    }
  }
}
```
