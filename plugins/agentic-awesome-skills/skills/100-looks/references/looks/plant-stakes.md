---
version: alpha
name: Plant Stakes
description: A to-do app planted as a garden bed. Tasks are upright wooden marker stakes standing side by side in soil, lettered bottom to top in marker pen, with a paint-dipped tip for the tag; a finished stake is pushed deeper and a seedling comes up beside it.
colors:
  primary: "#3c7a34"
  on-primary: "#ffffff"
  secondary: "#a8502a"
  on-secondary: "#ffffff"
  surface: "#e6c591"
  on-surface: "#2a1d12"
  on-surface-muted: "#5b4024"
  fence: "#2b4637"
  on-fence: "#f4ecd6"
  highlight: "#ffd98a"
  soil: "#3a281b"
  on-soil: "#e6d8bd"
  pebble: "#b9b1a2"
  dip-home: "#2e6f4e"
  dip-family: "#a23a5e"
  dip-town: "#2c5f96"
  dip-fun: "#b5541a"
  dip-new: "#6a4fa0"
typography:
  marker-display:
    fontFamily: Permanent Marker
    fontSize: 76px
    fontWeight: 400
    lineHeight: 1.1
  marker-body:
    fontFamily: Permanent Marker
    fontSize: 24px
    fontWeight: 400
    lineHeight: 1.15
  slab-label:
    fontFamily: Zilla Slab
    fontSize: 13px
    fontWeight: 700
    letterSpacing: 0.16em
  slab-figures:
    fontFamily: Zilla Slab
    fontSize: 15px
    fontWeight: 700
    letterSpacing: 0.06em
rounded:
  plank: 5px
  stake-top: 16px
  pill: 17px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  stake-gap: 34px
  soil-depth: 76px
components:
  fence:
    backgroundColor: "{colors.fence}"
    textColor: "{colors.on-fence}"
  count-figure:
    backgroundColor: "{colors.fence}"
    textColor: "{colors.highlight}"
  title-plank:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.marker-display}"
    rounded: "{rounded.plank}"
    padding: 44px
  stake:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.marker-body}"
    rounded: "{rounded.stake-top}"
    width: 118px
    height: 510px
  stake-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface-muted}"
  dip-home:
    backgroundColor: "{colors.dip-home}"
    textColor: "{colors.on-primary}"
    typography: "{typography.slab-label}"
    height: 36px
  dip-family:
    backgroundColor: "{colors.dip-family}"
    textColor: "{colors.on-primary}"
  dip-town:
    backgroundColor: "{colors.dip-town}"
    textColor: "{colors.on-primary}"
  dip-fun:
    backgroundColor: "{colors.dip-fun}"
    textColor: "{colors.on-primary}"
  dip-new:
    backgroundColor: "{colors.dip-new}"
    textColor: "{colors.on-primary}"
  hole-done:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    size: 26px
  pot-button:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    width: 84px
    height: 64px
  filter-stick:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.slab-label}"
    rounded: "{rounded.pill}"
    height: 34px
  soil-bed:
    backgroundColor: "{colors.soil}"
    textColor: "{colors.on-soil}"
  pebble-delete:
    backgroundColor: "{colors.pebble}"
    textColor: "{colors.on-surface}"
    size: 30px
---

## Overview

This look follows the flat wooden marker stakes a gardener pushes into a bed to remember what was sown where. The object decides everything: stakes stand upright, side by side, half buried; the name is written along the stake, bottom to top, in fat marker pen; the tip is often dipped in paint to colour-code the row.

So the task list is **not a stack of rows**. It is a line of vertical stakes along a strip of soil at the bottom of the screen, in front of a dark green fence. A new task is written on a blank stake lying on its side and planted by pressing a terracotta pot. Personality: hands-on, sunny, a bit scruffy.

## Colors

- **Fence `#2b4637`:** the background, with a darker 2px board gap every 150px. Text on it is cream `#f4ecd6`; the count numerals and small heading are straw yellow `#ffd98a`.
- **Surface `#e6c591`:** raw pine for every wooden thing (title plank, stakes, ruler, filter sticks, Clear done), with faint vertical grain lines. Ink on wood is `#2a1d12`; faded ink is `#5b4024`.
- **Primary `#3c7a34`:** leaf green, used only for "grown": the done hole, the painted part of the ruler, the pressed filter's dipped end.
- **Secondary `#a8502a`:** terracotta for the pot button and the label end of the blank stake.
- **Soil `#3a281b`** with a lighter crust line and mounds; **pebble `#b9b1a2`** for delete.
- **Dip colours** (one per tag, all dark enough for white capitals): home `#2e6f4e`, family `#a23a5e`, town `#2c5f96`, fun `#b5541a`, new `#6a4fa0`.

## Typography

**Permanent Marker** is the gardener's pen: the title at 76px on the plank, task text at 24px running up the stake (`writing-mode: vertical-rl` turned 180 degrees so it reads from the soil upward), and the Add label on the pot. **Zilla Slab** bold is the stamped, sturdy face for everything small: tracked capitals on paint dips and filter sticks, times, the count.

## Layout

Top band: a two-column grid, 400px and the rest. Left: date line, the title plank (rotated -2 degrees, two nail heads), the count, and a 380px planting ruler. Right: the blank stake with its pot, and under it three filter sticks.

Bottom band: the bed. The list is a centred, wrapping flex row with a 34px gap. Every stake is 118px wide and 510px tall, and the lowest 76px is behind soil. Inside a stake, top to bottom: paint dip with the tag (36px), a drilled hole (the checkbox) with the number beside it, the vertical text, the time above a pen line. The delete pebble lies on the soil in front of each stake. If stakes wrap, each row gets its own strip of soil. On a phone stakes are 100px wide, three to a row.

## Shapes

Stakes have a 16px rounded top and a square buried bottom. The blank stake in the form is the only pointed one, cut with `clip-path`. Wood parts are pills or 5px planks with a 2px darker bottom edge instead of a soft shadow. The pot is a trapezoid with a rim, drawn with `clip-path` on a pseudo-element so the focus ring is not clipped. Holes and pebbles are round, pebbles slightly uneven.

## Components

- **Done stake:** its top drops 44px (pushed deeper), the hole fills green with a white tick, the text fades and is struck with a green pen line, and a two-leaf seedling appears in the gap on its right.
- **Ruler (meter):** pine bar, tick every 2%, long tick every 10%, painted green from the left by the done share.
- **Filter sticks:** pine pills; the pressed one is pushed down 3px and has a green dipped left end.
- **Footer:** sits in the soil: a pine Clear done stick, a pale note, and a pink earthworm at the far right.

## Do's and Don'ts

- Do keep tasks vertical and side by side; horizontal rows would lose the object.
- Do write task text bottom to top and keep it in marker pen.
- Do use paint-dip colour as the only tag signal and leaf green as the only done signal.
- Don't add drop-shadowed cards or gradients; wood has a hard lower edge and grain.
- Don't let the fence be lighter than the stakes; pale wood on dark boards is the contrast.
- Don't show more than one seedling per stake.
