---
version: alpha
name: Split-flap
description: A railway station split-flap departure board. Every character sits on its own hinged flap, rows are departures led by their time, and a finished row gets a yellow flap.
colors:
  primary: "#FFD21F"
  on-primary: "#111111"
  surface: "#0A0A0C"
  flap: "#26272C"
  flap-spent: "#17181B"
  on-surface: "#F3F0E6"
  on-surface-dim: "#A8A59B"
  rule: "#2A2B30"
  frame: "#3B3E44"
  hall: "#2C3036"
typography:
  display:
    fontFamily: Overpass Mono
    fontSize: 104px
    fontWeight: 700
    lineHeight: 136px
    letterSpacing: 0.32em
  flap-row:
    fontFamily: Overpass Mono
    fontSize: 22px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: 0.32em
  flap-small:
    fontFamily: Overpass Mono
    fontSize: 17px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0.32em
  button:
    fontFamily: Overpass Mono
    fontSize: 16px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: 0.2em
  input:
    fontFamily: Overpass Mono
    fontSize: 17px
    fontWeight: 500
    lineHeight: 1
    letterSpacing: 0.06em
  label:
    fontFamily: Barlow Condensed
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.16em
rounded:
  none: 0px
  sm: 2px
  housing: 4px
spacing:
  flap-gap: 2px
  line-gap: 3px
  row-pad: 5px
  column-gap: 18px
  section: 26px
  housing-pad: 30px
  board-max: 1080px
components:
  housing:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.housing}"
    padding: "{spacing.housing-pad}"
  flap-cell:
    backgroundColor: "{colors.flap}"
    textColor: "{colors.on-surface}"
    typography: "{typography.flap-row}"
    rounded: "{rounded.none}"
  flap-cell-time:
    backgroundColor: "{colors.flap}"
    textColor: "{colors.primary}"
    typography: "{typography.flap-row}"
  flap-cell-done:
    backgroundColor: "{colors.flap-spent}"
    textColor: "{colors.on-surface-dim}"
  title-flap:
    backgroundColor: "{colors.flap}"
    textColor: "{colors.on-surface}"
    typography: "{typography.display}"
  date-flap:
    backgroundColor: "{colors.flap}"
    textColor: "{colors.on-surface}"
    typography: "{typography.flap-small}"
  status-flap-done:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    width: 60px
    height: 37px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.sm}"
    height: 44px
  filter-tab:
    backgroundColor: "{colors.flap}"
    textColor: "{colors.on-surface}"
    typography: "{typography.button}"
    height: 44px
  filter-tab-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  input-slot:
    backgroundColor: "#000000"
    textColor: "{colors.on-surface}"
    typography: "{typography.input}"
    rounded: "{rounded.sm}"
    height: 44px
  field-label:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface-dim}"
    typography: "{typography.label}"
  hall-wall:
    backgroundColor: "{colors.hall}"
    textColor: "{colors.on-surface}"
  frame-edge:
    backgroundColor: "{colors.frame}"
    textColor: "{colors.on-surface}"
  divider:
    backgroundColor: "{colors.rule}"
    height: 1px
---

# Split-flap

## Overview

This look follows a real object: the split-flap departure board that hangs in a railway station hall. The whole app is one black housing hung from two steel rods. Nothing is typeset as running text. Every character sits alone on its own small flap, each flap has a hinge line across its middle, and empty positions still show a blank flap. The mood is public, exact and a little mechanical: white letters, one signal yellow, no decoration apart from a station clock.

The board's own logic sets the order. The time comes first in every row because a traveller scans the time column. The name of the board is the largest thing on it. A finished row does not get crossed out: its flaps go grey and its status flap turns yellow with a tick.

## Colors

- **Signal yellow (#FFD21F)** is the only accent. It marks the time column, the numbers in the count, the pressed filter, the Add button, the filled part of the meter and the status flap of a finished row. Text on yellow is near black (#111111).
- **Board black (#0A0A0C)** is the housing. It shows through the 2px gaps between flaps.
- **Flap grey (#26272C)** is the face of every flap. A finished row drops to the darker **spent flap (#17181B)**.
- **Flap white (#F3F0E6)** is the lettering, slightly warm like old painted flaps. Finished rows and small labels use **dim (#A8A59B)**, which still passes 4.5 to 1 on the flap.
- **Rule (#2A2B30)** and **frame (#3B3E44)** draw the hairlines and the housing edge. The **hall (#2C3036)** is the wall behind the board.

## Typography

One monospace family, Overpass Mono, carries everything on the flaps: bold, upper case, tracked out by 0.32em so that each character lands in the middle of its own cell. The monospace advance is what makes the cells line up, so never swap it for a proportional face. The title runs at 104px on 136px flaps (50px on a phone), rows at 22px on 40px flaps (15px on 30px on a phone), the date line and count at 17px. Barlow Condensed at 13px, upper case and tracked, is used only for the small enamel labels around the board ("New task", "Tasks", the footer note).

## Layout

The housing is at most 1080px wide with 30px of padding and sits on the hall wall with two rods above it. The head of the board is one row: the title in five big flaps on the left, the date line and the count stacked on the right, a round station clock in the corner. Under it runs the meter. Then a desk strip: the entry slot on the left half, three filter tabs pushed to the right.

Each task is one board row on a six-column grid: time (5 cells), text (all remaining whole cells, the width is rounded down to a whole number of cells), number (2 cells, right aligned), tag (6 cells), status flap (60px), delete (36px). Columns are 18px apart, rows 5px. Blank cells are always drawn, so every column is a solid block of flaps. Below 760px the time, number, tag and status move to a first line and the text takes a full line of flaps under it.

## Elevation & Depth

The board is flat. Depth comes only from the housing: a 3px frame, a 1px inner line and one long soft shadow on the wall. Flaps have no shadow. The hinge is a 1px dark line across the middle of each cell, with the upper half 4% lighter than the lower half.

## Shapes

Everything is rectangular. Flaps have square corners; buttons and the input have a 2px radius, the housing 4px. The only circles are the station clock and the small ring inside an open status flap.

## Components

- **Flap text**: a block with a monospace face and a tiled background. One tile is one character advance wide (1ch plus the letter spacing) and paints the flap colour up to a 2px gap. A second layer cuts a 3px gap under each line, and an overlay draws the hinge line. Pad fixed columns to a set number of cells.
- **Title**: "TO DO" as five large flaps, the space is a blank flap.
- **Count**: "5 OPEN OF 7" in small flaps with the two numbers in yellow.
- **Meter**: a row of blank flaps, one per task, as wide as the board. Finished tasks fill from the left in yellow.
- **Station clock**: a white face with twelve ticks and two black hands, drawn in CSS. It is an ornament and does not tell the time.
- **Entry slot**: a black inset field with a hairline border, mono text and a yellow caret. The Add button is a yellow flap.
- **Filter tabs**: three flaps side by side. The pressed one is yellow with black text.
- **Status flap (checkbox)**: a blank flap with a small grey ring when open, a yellow flap with a black tick when done. The real checkbox lies over it at opacity 0.
- **Delete**: a 36px outlined square with a multiplication sign, yellow on hover.
- **Focus**: a 3px white outline, 3px away from the control.
- **Motion**: when the list is redrawn each row tips down from its top edge in 120ms, 16ms apart. Nothing else moves. All motion stops under reduced motion.

## Do's and Don'ts

- Do put every character on its own cell and keep blank cells visible.
- Do lead each row with the time in yellow.
- Do keep yellow for the time, counts, the active state and the done flap only.
- Do mark done by greying the row and turning its status flap yellow.
- Don't strike text through, the hinge line already crosses every flap.
- Don't use a proportional font on flaps or let text run between cells.
- Don't round the flaps or add shadows, gradients or glow to them.
- Don't add a second accent colour.
