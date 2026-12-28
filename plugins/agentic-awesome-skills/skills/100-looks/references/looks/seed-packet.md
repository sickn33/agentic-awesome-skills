---
version: alpha
name: Seed Packet
description: A to-do app printed as a paper seed packet. The front is a framed botanical drawing with a fat display name; the back is a one-ink sowing table where every finished row grows a seedling.
colors:
  primary: "#b3301b"
  on-primary: "#fff6e0"
  secondary: "#3f6b2f"
  on-secondary: "#f5ead0"
  surface: "#f5ead0"
  surface-back: "#eadbb6"
  on-surface: "#22331f"
  muted: "#55553f"
  soil: "#5a3c22"
  backdrop: "#73875f"
typography:
  display:
    fontFamily: Abril Fatface
    fontSize: 112px
    fontWeight: 400
    lineHeight: 0.9
    letterSpacing: -0.02em
  heading:
    fontFamily: Abril Fatface
    fontSize: 24px
    fontWeight: 400
    lineHeight: 1
  body:
    fontFamily: Lora
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.25
  label-caps:
    fontFamily: Lora
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.22em
  figures:
    fontFamily: Lora
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1
rounded:
  none: 0px
  stamp: 3px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  packet-gap: 40px
components:
  packet-front:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    width: 392px
    padding: 24px
  packet-back:
    backgroundColor: "{colors.surface-back}"
    textColor: "{colors.on-surface}"
    width: 560px
    padding: 32px
  count-ribbon:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-caps}"
    padding: 8px
  stamp-button:
    backgroundColor: "{colors.surface-back}"
    textColor: "{colors.primary}"
    rounded: "{rounded.stamp}"
    height: 40px
  filter-cell:
    backgroundColor: "{colors.surface-back}"
    textColor: "{colors.secondary}"
    typography: "{typography.label-caps}"
    height: 32px
  filter-cell-pressed:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
  table-row:
    backgroundColor: "{colors.surface-back}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body}"
    height: 48px
  table-row-done:
    backgroundColor: "{colors.surface-back}"
    textColor: "{colors.muted}"
  seed-hole:
    backgroundColor: "{colors.surface-back}"
    textColor: "{colors.soil}"
    rounded: "{rounded.full}"
    size: 26px
  backdrop:
    backgroundColor: "{colors.backdrop}"
---

## Overview

This look follows a real paper seed packet from a garden shop rack. A packet has two faces and they do different jobs, so the screen is split the same way: a narrow, tall **front** that sells (frame, picture, name, a ribbon), and a wider **back** that instructs (a plain, one-ink sowing table). Both faces have a pinked (zigzag) top edge where the packet was cut, and they sit side by side on a woven green shelf cloth. On a phone the front comes first and the back follows below it.

Personality: cheerful, printed, a little old. Nothing glows, nothing is glassy. It should feel like ink on uncoated paper.

## Colors

- **Primary `#b3301b` (tomato):** the frame rules, the display name, the count ribbon and the Add stamp. It is the only loud colour.
- **Secondary `#3f6b2f` (leaf):** all table furniture on the back: heading, double rule, filter cells, tags, the seedling.
- **Surface `#f5ead0`:** front paper. **Surface-back `#eadbb6`:** the back is one shade browner, as unprinted packet stock is.
- **On-surface `#22331f`:** green-black ink for body text. **Muted `#55553f`:** row numbers, done rows, small print.
- **Soil `#5a3c22`:** the seed dots and the drill line in the meter.
- **Backdrop `#73875f`:** shelf cloth behind the packet, with a fine 4px weave.

The ribbon uses `on-primary` cream on tomato; pressed filters use `on-secondary` cream on leaf.

## Typography

Two families. **Abril Fatface** is the fat, high-contrast display face a packet uses for the variety name: 112px, slightly rotated (-3deg), with a cream gap and a leaf-green drop offset like misregistered two-colour print. It also sets the table heading and the big numerals in the ribbon. **Lora** does everything else: semi-bold 17px for task names, regular tabular figures for times, italic for row numbers and fill-in placeholders, and 10 to 12px tracked capitals (0.16 to 0.22em) for labels.

## Layout

A two-column grid, `392px` and `560px` with a `40px` gap, centred in the viewport and both columns stretched to the same height (about 830px). The header lives entirely on the front; the form, filters, list and footer stack on the back with `32px` side padding. The front is a centred flex column in this order: date line, name, arched picture (takes all spare height), count ribbon that is 16px wider than the paper so it breaks the frame, then the meter. The name overlaps the top of the picture by 40px. Under 1040px everything becomes one 440px column and each task becomes two lines (name and time above, tag below).

Table rows are a six-column grid: seed hole 36px, number 20px, name, time, tag 64px, delete 28px. Rows are at least 48px tall and separated by dotted rules, the way a packet prints its sowing chart.

## Shapes

Square corners everywhere; paper is cut, not rounded. The exceptions are circles: the seed hole, the delete button on hover, and a round "No. 1" seal that overlaps the picture at a 12 degree tilt. The picture window is an arch (top corners 50% / 38%). The top edge of both faces is a 14px zigzag made with a CSS mask. The front has a triple inset frame: 10px paper, 3px tomato, 3px paper, 1px tomato. The count ribbon has notched ends cut with `clip-path`.

## Components

- **Picture:** a hand-drawn inline SVG tomato vine (stem, six leaves, four fruits with calyx stars) over a pale sky gradient with a flat yellow sun.
- **Meter:** a seed drill. One brown seed per task along a soil line; the finished share is covered left to right by a row of green seedlings. Cell width is the meter width divided by the task count.
- **Checkbox:** a dashed 26px circle with a seed in it. Done: solid leaf border, pale green fill, a two-leaf seedling. The real input lies on top at opacity 0.
- **Done row:** name drops to regular weight, muted colour, struck through in leaf green.
- **Add form:** a tracked label, a dotted fill-in line with italic placeholder, and a tomato outlined stamp button tilted -2deg that fills on hover.
- **Filters:** one ruled box cut in three equal cells; the pressed cell is solid leaf.
- **Footer:** an italic underlined "Clear done" on the left and tiny capitals small print on the right, above a darker glued strip.

## Do's and Don'ts

- Do keep the two faces different: colour and drawing on the front only, one ink on the back.
- Do let the ribbon and seal overlap the frame; the packet should not look boxed in.
- Do use dotted and double rules, never card shadows, to separate rows.
- Don't round the paper corners or add gradients to buttons.
- Don't use tomato red in the table except for the Add stamp, new-task tags and Clear done.
- Don't replace the seedling mark with a tick; growth is how this object says "done".
