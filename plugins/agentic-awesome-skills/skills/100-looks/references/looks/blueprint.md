---
version: alpha
name: Blueprint
description: A to-do app as an architect's floor plan. Each task is a room with a door swing and a dimension line, and the header is the drawing's title block.
colors:
  primary: "#124a7c"
  on-primary: "#e8f4ff"
  deep: "#0e3c66"
  line: "#e8f4ff"
  soft: "#b5d3ee"
  amber: "#ffd36b"
  desk: "#20262d"
typography:
  project:
    fontFamily: Architects Daughter
    fontSize: 54px
    fontWeight: 400
    lineHeight: 1.05
  room:
    fontFamily: Architects Daughter
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1.3
  dimension:
    fontFamily: Barlow Semi Condensed
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0.08em
  field:
    fontFamily: Barlow Semi Condensed
    fontSize: 11px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0.2em
rounded:
  none: 0px
  tag: 12px
  full: 9999px
spacing:
  grid: 20px
  sm: 8px
  md: 12px
  lg: 22px
  title-block: 290px
components:
  sheet:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.line}"
    padding: "{spacing.lg}"
  room:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.room}"
    rounded: "{rounded.none}"
  room-built:
    backgroundColor: "{colors.deep}"
    textColor: "{colors.soft}"
  field-label:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.soft}"
    typography: "{typography.field}"
  built-mark:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.primary}"
    size: 30px
    rounded: "{rounded.full}"
  button:
    backgroundColor: "{colors.line}"
    textColor: "{colors.primary}"
    height: 36px
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.line}"
---

## Overview

The object is a drawing sheet: a blue ground with a fine grid, one floor plan made of rooms that share walls, dimension lines, and a title block at the bottom right. The title is at the end of the sheet, not the top.

## Colors

Blueprint blue `#124a7c`, chalk white lines, pale blue for secondary notes and one amber for built rooms, progress and focus.

## Typography

Architects Daughter for hand lettering in capitals. Barlow Semi Condensed for field labels and dimensions.

## Layout

The plan fills the left on a six column grid: rooms are three or two columns wide in a repeating 2, 3, 2 pattern. The right 290px holds the request box, layer buttons and, at the bottom, the title block and footer. On a phone the title block comes first and rooms are two across.

## Shapes

4px outer walls, 2px partitions, a quarter circle door swing in each room, a survey target for the checkbox.

## Components

- **Room:** time on a dimension line, room number, name, tag, target.
- **Built room:** hatched, name struck in amber, marked BUILT.
- **Meter:** a dimension line that fills in amber.
- **Title block:** date, project name, rooms outstanding.

## Do's and Don'ts

- Do keep the rooms touching so they read as one plan.
- Do keep the title block bottom right on wide screens.
- Don't put gaps or shadows between rooms.
- Don't use amber for anything that is not progress or state.
