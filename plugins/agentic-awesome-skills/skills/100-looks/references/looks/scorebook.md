---
version: alpha
name: Baseball Scorebook
description: A to-do app as a baseball scorebook page. Tasks are the batting order, each with a diamond in an inning column that fills when done.
colors:
  primary: "#276244"
  on-primary: "#f4f6ea"
  surface: "#f4f6ea"
  band: "#dfe9d6"
  ink: "#1d2b22"
  pencil: "#2c2f36"
  muted: "#4d5b50"
  accent: "#a8301f"
  cover: "#5a3420"
typography:
  title:
    fontFamily: Roboto Condensed
    fontSize: 46px
    fontWeight: 700
    lineHeight: 1
  column-head:
    fontFamily: Roboto Condensed
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0.14em
  handwriting:
    fontFamily: Shadows Into Light Two
    fontSize: 19px
    fontWeight: 400
    lineHeight: 1.2
  body:
    fontFamily: Roboto Condensed
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.3
rounded:
  none: 0px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  row: 54px
  inning: 52px
components:
  page:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    padding: "{spacing.md}"
  row-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.pencil}"
    height: "{spacing.row}"
  batter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.pencil}"
    typography: "{typography.handwriting}"
  batter-done:
    backgroundColor: "{colors.band}"
    textColor: "{colors.muted}"
  header-row:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.column-head}"
    height: 28px
    rounded: "{rounded.none}"
  run-mark:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-primary}"
    size: 28px
  cover:
    backgroundColor: "{colors.cover}"
    textColor: "{colors.on-primary}"
---

## Overview

The object is a ruled scoring page. Down the left is the batting order, across the page are nine innings of empty diamonds, and a run is marked by filling a diamond in. The grid is the design.

## Colors

Pale green-white paper, printed green `#276244` rules, pencil for handwriting and one red `#a8301f` for runs and strikes. A brown cover shows around the page.

## Typography

Roboto Condensed for printed headings and figures. Shadows Into Light Two for what the scorer writes: names, date and totals.

## Layout

A boxed game header with a runs box, the entry line, filter cells, then the grid: number, batter, tag, nine inning columns, time, delete. Each task's live diamond moves one inning to the right of the one above, so the order makes a diagonal. Under 980px the innings are dropped and each row keeps only its own diamond.

## Shapes

Square ruled cells with 1px green rules, 2px around blocks. The only other shape is the diamond.

## Components

- **Diamond:** the checkbox. Dark outline while open, hatched red when done.
- **Runs box:** counts finished tasks.
- **Meter:** a plain green bar in the game header.
- **Legend:** one line explaining empty and filled diamonds.

## Do's and Don'ts

- Do keep the empty diamonds on every row; they make the page.
- Do stagger the live diamond by row.
- Don't replace the diamond with a square checkbox.
- Don't round any cell.
