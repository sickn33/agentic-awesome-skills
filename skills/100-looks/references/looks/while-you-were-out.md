---
version: alpha
name: While You Were Out
description: A to-do app as a pink phone message pad. A narrow gummed pad with a heavy black heading, blanks filled in with blue pen and tasks in a two column grid with tick boxes.
colors:
  primary: "#161214"
  surface: "#f6b8c6"
  surface-deep: "#e99fb1"
  pen: "#1a3aa8"
  gum: "#7c1f2c"
  desk: "#cfc9b8"
typography:
  display:
    fontFamily: Archivo Black
    fontSize: 62px
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: 0.01em
  task:
    fontFamily: Helvetica Neue
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: 0.07em
  hand:
    fontFamily: Covered By Your Grace
    fontSize: 27px
    fontWeight: 400
    lineHeight: 1.15
rounded:
  none: 0px
spacing:
  xs: 4px
  sm: 8px
  md: 14px
  lg: 26px
components:
  pad:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    width: 600px
  task-cell:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.task}"
    height: 62px
  handwriting:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.pen}"
    typography: "{typography.hand}"
  add-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    height: 32px
  add-button-hover:
    backgroundColor: "{colors.gum}"
    textColor: "#ffffff"
  lower-sheets:
    backgroundColor: "{colors.surface-deep}"
    height: 3px
  tick-box:
    backgroundColor: "{colors.surface}"
    size: 22px
  desk:
    backgroundColor: "{colors.desk}"
---

## Overview

This look follows the pink message pad kept beside an office telephone. Printed in black, filled in with blue pen, gummed at the top, with more sheets under the first.

## Colors

- **Primary `#161214`:** printed heading, rules, captions and task names.
- **Surface `#f6b8c6`:** the pink sheet. **Surface-deep `#e99fb1`:** the sheets under it.
- **Pen `#1a3aa8`:** everything written: date, count, times, tags, ticks and the meter.
- **Gum `#7c1f2c`:** the binding strip. **Desk `#cfc9b8`:** speckled desk.

## Typography

**Archivo Black** for the heading and button labels. A plain sans for printed captions and task names in small tracked capitals. **Covered By Your Grace** for the pen.

## Layout

One pad, 600px at most. Heading between two 5px rules, then blanks for DAY, DATE and YEAR, the count blanks and the meter line. Three filter options in a ruled box, then the task grid two cells across (the last cell spans both when the number is odd), then the new task message lines, then Clear done and the note. Each cell holds the name and box on top, with time, tag and delete below. Row numbers are hidden. From 1040px a pencil and a phone cord lie on the desk. Under 480px the grid is one column.

## Shapes

Square corners. Boxes are 22px squares with a 2px black border. Depth comes from the stacked sheet edges under the pad.

## Components

- **Meter:** a blank line that fills with a blue pen squiggle.
- **Checkbox:** printed square. Done: a blue pen cross that fills the box to its edges, with the box turned slightly. The real input lies on top at opacity 0, 34px square.
- **Filters:** options with their own tick boxes; the pressed one is crossed.
- **Done cell:** name struck through in pen.
- **Add form:** ruled message lines, handwriting input and a solid black button.

## Do's and Don'ts

- Do keep one black ink for print and one blue pen for writing.
- Do keep the grid of ruled cells with no gaps.
- Don't use cards with shadows or rounded corners.
- Don't add a company name to the pad.
