---
version: alpha
name: Fax Page
description: A thermal fax with a header line and smudges. A cover sheet of fields sits above a transmission report whose last column prints OK when a task is done.
colors:
  primary: "#22201c"
  surface: "#f3efe2"
  muted: "#55524a"
  desk: "#4c5358"
  focus: "#ffe14a"
typography:
  display:
    fontFamily: VT323
    fontSize: 110px
    fontWeight: 400
    lineHeight: 0.85
  figure:
    fontFamily: VT323
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1.2
  task:
    fontFamily: Courier Prime
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1.35
  body:
    fontFamily: Courier Prime
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.35
rounded:
  none: 0px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  margin: 44px
  sheet: 760px
components:
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.body}"
    padding: 44px
    width: 760px
  title:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.display}"
  row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.task}"
  category:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.body}"
  time:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.figure}"
  result-ok:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    typography: "{typography.figure}"
    rounded: "{rounded.none}"
    height: 32px
  result-open:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.figure}"
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.surface}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.primary}"
---

## Overview

This look follows a page out of a thermal fax machine: a torn roll edge, a header line with date and page number, grey smudges, and typed forms. The top is a cover sheet, the list is a transmission report.

## Colors

One black ink on off white thermal paper, a grey for secondary print, a slate desk, and one exception for focus: a yellow halo around a 3px dashed black outline. The outline is what shows on the paper (14.1 to 1).

## Typography

**VT323** for machine printed parts: header line, title, numbers, times and results. **Courier Prime** for the typed form and task names.

## Layout

Header line, very large title, then cover fields stacked between rules: pages (the count), sending (progress), new task. Report type is chosen with bracket boxes. The report is a table of number, time, task over category, result and remove.

## Shapes

Square everything. Dashed rules around the column heads, dotted rules between rows, a double rule to close the cover sheet, zigzag torn edges top and bottom.

## Components

- **Result box (checkbox):** shows four dashes, then OK reversed out in black.
- **Filters:** "[X] ALL" style brackets.
- **Progress:** a row of black transmission blocks.
- **Done line:** grey and struck through.

## Do's and Don'ts

- Do keep the columns aligned as a report.
- Do end the page with the end of transmission line.
- Don't use any colour on the paper except the yellow focus halo.
- Don't round corners or draw cards.
