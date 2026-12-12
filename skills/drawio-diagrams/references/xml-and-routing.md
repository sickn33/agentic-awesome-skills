# Native XML, orthogonal routing, and layering rules

## 1. Native desktop-compatible XML

Write `.drawio` files with these properties so they open in Draw.io Desktop, web
diagrams.net, and Confluence macros without synthetic artifacts:

- **Root element.** `<mxfile host="Electron" compressed="false">`.
- **Diagram ID.** A random 20-character URL-safe string matching
  `[A-Za-z0-9_-]{20}`, not `"page-1"`.
- **Cell IDs.** One random 20-character prefix per diagram (`<prefix>-1`,
  `<prefix>-2`, and so on) matching Draw.io Desktop's ID pattern. IDs `0` and `1`
  remain the root and default layer cells.
- **Uncompressed plain XML.** Set `compressed="false"` so git diffs stay
  readable, `validate_drawio.py` can inspect geometry, and files avoid base64 or
  deflate corruption.
- **Confluence uploads.** Run a final pass through
  `python3 "<SKILL_DIR>/scripts/drawio_export.py" --formats xml --uncompressed --output published.drawio <input.drawio>`
  so Draw.io Desktop writes the canonical XML header.

## 2. Four-layer z-order

In draw.io XML, later `<mxCell>` elements paint on top of earlier ones. Append
cells in this order:

1. **Background and zones.** Add any full-canvas background rectangle, then
   dashed zone containers with `value=""` so lines crossing the top edge never
   strike through the zone title.
2. **Edges.** Add all connectors, arrows, and lifelines.
3. **Nodes.** Add boxes, cylinders, bus bars, and alt-frame headers.
4. **Labels and zone titles.** Add standalone edge labels on opaque white fill
   and zone titles on opaque zone fill centered at `y + 6`.

## 3. Orthogonal routing without crossings

- Style baseline:
  `edgeStyle=orthogonalEdgeStyle;rounded=1;arcSize=12;html=1;endArrow=block;endFill=1;strokeWidth=2;labelBackgroundColor=#FFFFFF;`
- Pin ports whenever multiple edges leave or enter a box:
  `exitX=...;exitY=...;exitPerimeter=0;entryX=...;entryY=...;entryPerimeter=0;`
- Supply intermediate waypoints in `<Array as="points">` whenever a route turns
  in a corridor between zones or loops around nodes. Never leave multi-bend
  routes to draw.io's automatic router.

### Parallel fan-out turn ordering without crossings

When one box connects to multiple stacked targets on the right (`T1`, `T2`, `T3`
from top to bottom) through a vertical corridor between `x_left` and `x_right`:

- Space exit ports vertically in the same order as targets (`y1 < y2 < y3`).
- Give the lowest branch the leftmost turn `x` coordinate and step right as
  targets move upward, or reverse consistently when branching upward:
  ```text
  Source ─(y1)───────────────────────┐──▶ T1 (top)
         ─(y2)─────────────────┐     │
         ─(y3)───────────┐     └────────▶ T2 (middle)
                         └──────────────▶ T3 (bottom)
  ```
- Keep at least 10 to 14 px spacing between parallel vertical or horizontal
  segments.

### Bus bars for brokers and shared backbones

For Kafka, event buses, or shared gateways connected to four or more systems:
- Draw the broker as an elongated vertical or horizontal rectangle with the
  `comp` role.
- Connect each upstream and downstream system with a short straight horizontal or
  vertical edge to the matching center coordinate on the bus.
- Never route six overlapping diagonal or stepped lines into a small square box.

## 4. Arrow direction and line-style semantics

Keep arrow direction consistent across the diagram:

- **Write or action call (`POST`, publish, command).** Point the arrow from
  caller to target.
- **Read-only fetch (`GET`, `OData`, pull).** On DFDs, point the arrow from data
  source to consumer to show data flow, and state that rule in the legend.
- **Bidirectional exchange.** For database read and write or synchronous request
  and response pairs, set `startArrow=block;startFill=1;endArrow=block;endFill=1`.
- **Dashed line (`dashed=1;dashPattern=6 4`).** Use dashed lines for return
  paths, sequence replies with `endArrow=open`, secondary APIs, or unconfirmed
  hypotheses. Never mix dashed and solid lines without a legend rule.
- **Decision or branching.** Fork from a shared decision or goal node instead of
  chaining alternatives sequentially.

## 5. Readable sequence diagrams

- Split flows with more than 15 to 20 steps or 6 to 8 unrelated phases into
  separate pages or files so top actors do not float over empty vertical space.
- Compute actor column spacing from the widest message label spanning each
  interval `[a, b]` plus 30 px horizontal margin.
- Render `alt` and `else` frames behind arrows with `fillColor=none` and a small
  header tab such as `alt: <condition>`. Place backend processing rules in
  right-hand note boxes beside the relevant lifeline.

## 6. Text wrapping and sizing

- Estimate every line width against the TTF font using Pillow
  `ImageFont.truetype` when available, or `drawio_kit.measure_text()` otherwise.
- Leave at least `2 * spacing + 8` px horizontal margin inside boxes and
  `line_height` from 1.2 to 1.25 vertically.
- For Cyrillic text, add 15 to 20 percent horizontal margin when relying on
  heuristic sizing because bold Cyrillic letters such as `Ш`, `Щ`, `Ж`, `Ю`, `Д`,
  and `Ф` are wider than Latin averages.
- Use explicit `<br>` line breaks instead of automatic wrapping so headings and
  edge labels break at natural phrase boundaries.
