---
version: alpha
name: Nutrition Panel
description: A to-do app set as the nutrition facts panel on the side of a food box. Open tasks are the calorie figure and the share done is the daily value.
colors:
  primary: "#0d0d0d"
  surface: "#fffef9"
  muted: "#4a4a4a"
  pack: "#e8a81c"
  hover: "#8f1d12"
typography:
  title:
    fontFamily: Archivo
    fontSize: 80px
    fontWeight: 900
    lineHeight: 1
    letterSpacing: -0.05em
  figure:
    fontFamily: Archivo
    fontSize: 84px
    fontWeight: 900
    lineHeight: 0.85
  heading:
    fontFamily: Archivo
    fontSize: 34px
    fontWeight: 900
    lineHeight: 1
    letterSpacing: -0.03em
  row:
    fontFamily: Archivo
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.2
  fine:
    fontFamily: Archivo Narrow
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.35
rounded:
  none: 0px
spacing:
  hair: 1px
  rule: 7px
  bar: 14px
  md: 16px
  panel: 500px
  side: 320px
components:
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.row}"
    width: "{spacing.panel}"
  panel-muted:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.fine}"
  black-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    typography: "{typography.row}"
    height: 42px
  black-button-hover:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.surface}"
    typography: "{typography.row}"
    height: 42px
  filter-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    typography: "{typography.row}"
    height: 44px
  filter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.row}"
    height: 44px
  package:
    backgroundColor: "{colors.pack}"
    textColor: "{colors.primary}"
---

## Overview

The facts panel is a fixed reading order: a huge name, a serving line, a thick bar, one very large figure, a percentage, then ruled lines. The app fills that order with its own numbers. The controls sit in separate boxes on the same side of the package.

## Colors

Black `#0d0d0d` on warm white `#fffef9` carries everything. **Muted `#4a4a4a`** marks tags and done rows. **Pack `#e8a81c`** is the striped carton around the panel and **hover `#8f1d12`** appears only on the Add button.

## Typography

**Archivo** at 900 for the title, figure and headings; **Archivo Narrow** for tags and the footnote. Weight and size do all the ranking.

## Layout

A `500px` panel and a `320px` column of side boxes. In the panel: title, date, serving size, 14px bar, open count with an 84px figure, 7px rule, percent done, then the task table. Under 900px everything is one column.

## Shapes

Square corners. Rules come in three weights: 1px between rows, 7px under the main figure, 14px to open and close the table.

## Components

- **Meter:** a solid black bar with a percentage counted from the done share.
- **Rows:** box, name, time in bold, tag in brackets, delete.
- **Done row:** regular weight, muted, struck through, box filled with a white slash.
- **Side boxes:** entry field, three-part filter strip, clear button, footnote and a drawn bar code with invented digits.

## Do's and Don'ts

- Do keep it black on white inside the panel.
- Do let the figure be larger than any label.
- Don't round corners or add shadows.
- Don't copy a real product package.
