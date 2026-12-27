---
version: alpha
name: Bowling Sheet
description: A to-do app as a bowling score sheet. Each task is a frame read across the lane, a mark goes in the corner box and a running total counts what is done.
colors:
  primary: "#173a5e"
  on-primary: "#fbf9f0"
  paper: "#fbf9f0"
  rule: "#2d5f8f"
  tint: "#dde9f2"
  pencil: "#2b2b30"
  muted: "#4d5560"
  red: "#b02a1e"
  lane: "#d9a868"
typography:
  display:
    fontFamily: Oswald
    fontSize: 76px
    fontWeight: 700
    lineHeight: 0.95
  score:
    fontFamily: Kalam
    fontSize: 34px
    fontWeight: 700
    lineHeight: 1.3
  hand:
    fontFamily: Kalam
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.35
  label:
    fontFamily: Oswald
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0.14em
rounded:
  none: 0px
  full: 9999px
spacing:
  sm: 8px
  md: 16px
  lg: 28px
  frames: 7
  frames-phone: 2
  mark-box: 36px
components:
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
  frame:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.pencil}"
    typography: "{typography.hand}"
  frame-head:
    backgroundColor: "{colors.rule}"
    textColor: "{colors.on-primary}"
    height: 26px
  frame-total:
    backgroundColor: "{colors.tint}"
    textColor: "{colors.pencil}"
    typography: "{typography.score}"
    height: 60px
  done-task:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.muted}"
  add-button:
    backgroundColor: "{colors.red}"
    textColor: "{colors.on-primary}"
    height: 38px
  add-button-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  mark:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.red}"
    size: 36px
  lane:
    backgroundColor: "{colors.lane}"
    textColor: "{colors.primary}"
---

## Overview

This look is the paper score sheet of a bowling lane. **Each task is one frame** and the bottom line keeps a running total of finished tasks.

## Colors

- **Paper #fbf9f0:** the sheet. **Rule #2d5f8f:** printed grid. **Tint #dde9f2:** total boxes.
- **Primary #173a5e:** printed words. **Pencil #2b2b30:** written words. **Muted #4d5560:** finished tasks.
- **Red #b02a1e:** the mark, pins and Add.
- **Lane #d9a868:** maple boards.

## Typography

**Oswald** capitals for the printed form, **Kalam** for what the scorer writes.

## Layout

A head with title, date line, progress bar, count box and ten pins; then the new task strip, filters and the frames: 7 across on desktop, 4 on a tablet, 2 on a phone. A frame reads number, delete and mark box, task, time, tag, total.

## Shapes

Ruled rectangles. Only the pins are round.

## Components

- **Mark box (checkbox):** top right; done draws a red cross.
- **Running total:** a CSS counter of done frames.
- **Done frame:** task struck in red.
- **Footer:** the line Final score = tasks done.

## Do's and Don'ts

- Do keep frames joined by shared rules.
- Do keep the running total.
- Don't turn frames into cards.
- Don't write task text in the printed face.
