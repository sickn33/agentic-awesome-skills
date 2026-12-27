---
version: alpha
name: Tide Table
description: A harbour tide table. Time is the large figure, one tide curve runs down the rows between high and low water, and progress is water rising on a gauge.
colors:
  primary: "#0D2B3A"
  surface: "#FBFAF5"
  band: "#E3EEF0"
  sea: "#14617A"
  on-sea: "#FFFFFF"
  muted: "#47606B"
  accent: "#A8291F"
  water: "#6FB3C6"
  harbour: "#7F9AA2"
  rule: "#9BB3BA"
typography:
  headline-display:
    fontFamily: IBM Plex Sans Condensed
    fontSize: 76px
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: -0.01em
  time-lg:
    fontFamily: IBM Plex Sans Condensed
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1
  count-lg:
    fontFamily: IBM Plex Sans Condensed
    fontSize: 72px
    fontWeight: 700
    lineHeight: 0.9
  body-md:
    fontFamily: IBM Plex Sans Condensed
    fontSize: 19px
    fontWeight: 500
    lineHeight: 1.25
  label-md:
    fontFamily: IBM Plex Sans Condensed
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.14em
rounded:
  none: 0px
  full: 9999px
spacing:
  row: 60px
  curve: 110px
  page: 36px
  gauge: 64px
components:
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
  row-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
  row-done:
    backgroundColor: "{colors.band}"
    textColor: "{colors.muted}"
    typography: "{typography.body-md}"
  column-head:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-sea}"
    typography: "{typography.label-md}"
  high-mark:
    backgroundColor: "{colors.sea}"
    textColor: "{colors.on-sea}"
    typography: "{typography.label-md}"
  low-mark:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.sea}"
    typography: "{typography.label-md}"
  button-primary:
    backgroundColor: "{colors.sea}"
    textColor: "{colors.on-sea}"
    typography: "{typography.label-md}"
  strike:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.accent}"
  gauge-water:
    backgroundColor: "{colors.water}"
    textColor: "{colors.primary}"
  desk:
    backgroundColor: "{colors.harbour}"
    textColor: "{colors.primary}"
  row-rule:
    backgroundColor: "{colors.rule}"
    textColor: "{colors.primary}"
---

## Overview

The object is the printed tide table posted by a harbour office: columns, banded rows, large times, and H and L beside them. Each task is one tide. A single curve drawn down the table swings to high water on odd rows and low water on even rows.

## Colors

**Primary (#0D2B3A)** ink on **surface (#FBFAF5)** paper with a **band (#E3EEF0)** on every second row. **Sea (#14617A)** is the curve, the high water dot and the Add button. **Water (#6FB3C6)** fills the gauge. **Muted (#47606B)** is for numbers, tags and passed tides. **Accent (#A8291F)** strikes a passed time and draws the focus outline. **Rule (#9BB3BA)** separates rows and **harbour (#7F9AA2)** surrounds the sheet.

## Typography

One family, **IBM Plex Sans Condensed**, with tabular figures. 76px capital title, 72px open count, 30px times, 19px task names, 13px tracked capital labels.

## Layout

One sheet, 940px at most. Masthead with title at left, open count and gauge staff at right, over a 5px rule. The add strip comes next, then the filters on the same line as the table heading, then the table: number, time, curve, task, tag, mark, delete, with column heads in a dark bar. On a phone the number and tag columns go.

## Shapes

Square corners. The only round things are the H and L dots. Rules are 1px between rows and 3px under the table.

## Components

- **Gauge (progress):** a staff with tick marks; water rises to the finished share.
- **Filters:** three joined boxes, pressed one solid ink.
- **Row:** time first and large, then the curve with its H or L dot, then the task.
- **Done:** time and text struck with a red line, box filled with a white tick.
- **Footer:** outlined Clear done and a key to H and L.

## Do's and Don'ts

- Do keep the curve continuous from row to row.
- Do set times in tabular figures, larger than the text.
- Don't box rows into cards.
- Don't use red for anything except passed tides and focus.
