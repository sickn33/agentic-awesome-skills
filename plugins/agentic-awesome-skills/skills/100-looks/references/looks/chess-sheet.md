---
version: alpha
name: Chess Score Sheet
description: A to-do app as a tournament score sheet. Tasks are moves written two to a numbered line in White and Black columns.
colors:
  primary: "#1f5a46"
  paper: "#fbf9f0"
  tint: "#e8f0e4"
  ink: "#17327a"
  muted: "#4a5670"
  focus: "#c2410c"
  table: "#6b4a33"
typography:
  title:
    fontFamily: Libre Franklin
    fontSize: 30px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.12em
  column:
    fontFamily: Libre Franklin
    fontSize: 13px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.16em
  field:
    fontFamily: Libre Franklin
    fontSize: 11px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0.14em
  move:
    fontFamily: Caveat
    fontSize: 23px
    fontWeight: 700
    lineHeight: 1
  count:
    fontFamily: Caveat
    fontSize: 48px
    fontWeight: 700
    lineHeight: 1
rounded:
  none: 0px
  mark: 999px
spacing:
  xs: 6px
  sm: 8px
  md: 12px
  lg: 36px
  number-column: 44px
  row: 62px
components:
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.move}"
  sheet-muted:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.muted}"
    typography: "{typography.move}"
  form-print:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    typography: "{typography.field}"
  count-box:
    backgroundColor: "{colors.tint}"
    textColor: "{colors.primary}"
    typography: "{typography.field}"
  column-head:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
    typography: "{typography.column}"
    height: 30px
  filter-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
    typography: "{typography.field}"
    height: 28px
  add-button-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.field}"
  focus-ring:
    backgroundColor: "{colors.focus}"
  table:
    backgroundColor: "{colors.table}"
---

## Overview

Chess players write each move by hand in a printed grid: a numbered line, White on the left, Black on the right. The list is written the same way, so two tasks share a number. Empty lines stay ruled because a sheet is printed before the game.

## Colors

Print is one green `#1f5a46`. Handwriting is ballpoint blue `#17327a`, with `#4a5670` for finished moves. The sheet is `#fbf9f0` on a wooden table.

## Typography

**Libre Franklin** in spaced capitals for everything preprinted. **Caveat** for everything a player would write: date, count, moves and times.

## Layout

A header of boxed fields, a filter strip, then the grid with a 44px number column and two equal move columns of 62px lines. The new task line closes the grid, with signature lines below. On a phone the two columns remain and each cell stacks name, time, then box, tag and delete.

## Shapes

Square boxes and hairline rules. The only circle is the mark beside a move.

## Components

- **Count:** a box headed moves left to play.
- **Meter:** a strip divided into one cell per task.
- **Checkbox:** a small circle; done gets a pen tick and a tick after the name.
- **Filters:** three ruled cells, pressed is solid green.
- **Numbering:** counts visible pairs, so filtering renumbers the sheet.

## Do's and Don'ts

- Do keep two tasks to a line.
- Do keep the blank rules.
- Don't strike finished moves through; a score sheet records them.
- Don't add shading to rows.
