---
version: alpha
name: Desk Blotter
description: A to-do app as a large desk blotter calendar. Every task is a day square in one ruled grid, finished days are crossed off, and new tasks and controls are jotted in the right margin.
colors:
  primary: "#22303a"
  surface: "#e9e6d3"
  ink_blue: "#1f4590"
  red: "#a5281f"
  muted: "#4c5450"
  leather: "#4a2c1d"
  wood: "#8a6844"
  rule: "#5d6b63"
  tape: "#d8c98f"
typography:
  display:
    fontFamily: Oswald
    fontSize: 92px
    fontWeight: 600
    lineHeight: 0.9
    letterSpacing: -0.01em
  date:
    fontFamily: Oswald
    fontSize: 34px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.3em
  day-number:
    fontFamily: Oswald
    fontSize: 30px
    fontWeight: 600
    lineHeight: 1
  handwriting:
    fontFamily: Caveat
    fontSize: 27px
    fontWeight: 700
    lineHeight: 1.02
  label-caps:
    fontFamily: Oswald
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0.18em
rounded:
  none: 0px
  box: 4px
spacing:
  sm: 8px
  md: 16px
  lg: 34px
  margin: 270px
  cell: 246px
components:
  blotter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.display}"
    padding: 34px
  day-cell:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink_blue}"
    typography: "{typography.handwriting}"
    height: 246px
  day-cell-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  date-line:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.red}"
    typography: "{typography.date}"
  margin-button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    height: 36px
  margin-button-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
  corner:
    backgroundColor: "{colors.leather}"
    textColor: "{colors.surface}"
    size: 78px
  desk:
    backgroundColor: "{colors.wood}"
  grid-rule:
    backgroundColor: "{colors.rule}"
  tape:
    backgroundColor: "{colors.tape}"
    textColor: "{colors.primary}"
---

## Overview

This look follows the big paper pad that lies on a writing desk, held by leather corners, with a month of boxes to write in and a margin that fills with notes. Here each task takes one box. You cross a day off a blotter calendar, so a finished task gets two red strokes corner to corner.

Personality: busy, handwritten, practical. It should look used, not designed.

## Colors

- **Primary `#22303a`:** printed ink for the title, day numbers and the heavy head rule.
- **Ink blue `#1f4590`:** everything written by hand, task names, the count, doodles.
- **Red `#a5281f`:** the date, times, the tick and the crossing-off strokes.
- **Surface `#e9e6d3`:** greenish blotter paper. **Rule `#5d6b63`:** grid lines.
- **Leather `#4a2c1d`** corners, **wood `#8a6844`** desk, **tape `#d8c98f`**, **muted `#4c5450`** for tags and done text.

## Typography

**Oswald** is the printed part of the pad: title 92px, date 34px widely tracked, day numbers 30px. **Caveat** is the owner's hand: task names 27px bold, times, the margin notes and buttons.

## Layout

The pad is up to 1150px wide. A full-width head (title, date, progress line, circled count) sits above two columns: a four-across grid of day squares at least 246px tall, and a 270px margin separated by a red double line. Empty squares stay ruled. The margin holds the add line, filters, clear button, small print and a column of doodles. Under 900px the margin moves above the grid and the grid drops to two across.

## Shapes

Printed things are square. Handwritten things are uneven: the count and the Add button are lopsided ovals, the pressed filter is circled in red at a slight angle. Leather corners are triangles cut with `clip-path`; one strip of tape crosses the top right.

## Components

- **Day square:** number top left, time top right in red, name in blue hand, checkbox, tag and delete along the bottom.
- **Done:** red tick in the box, red strokes across the square, name struck and greyed.
- **Meter:** a thin hand-drawn bar shaded with blue pen strokes.
- **Doodles:** spiral, star, house and pencil drawn as one inline SVG.

## Do's and Don'ts

- Do keep every task the same box size; it is a calendar.
- Do keep doodles in the margin, never over tasks.
- Don't use card shadows or rounded panels inside the pad.
- Don't replace the crossing-off with a tick alone.
