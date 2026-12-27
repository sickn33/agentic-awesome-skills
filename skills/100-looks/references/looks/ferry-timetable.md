---
version: alpha
name: Ferry Timetable
description: A printed ferry timetable. Every item is one sailing set as a column and read downwards, rows are banded across all columns, and a small boat on a dashed route line shows progress.
colors:
  primary: "#11264A"
  on-primary: "#FCFBF6"
  surface: "#F4F1E7"
  surface-raised: "#FCFBF6"
  band: "#D8E3ED"
  muted: "#3F4F69"
  accent: "#B3261E"
  desk: "#B9C7CF"
  focus: "#FFD23F"
typography:
  headline-display:
    fontFamily: Barlow Condensed
    fontSize: 124px
    fontWeight: 700
    lineHeight: 0.82
    letterSpacing: -0.01em
  time-lg:
    fontFamily: Barlow Condensed
    fontSize: 44px
    fontWeight: 700
    lineHeight: 1
  count-lg:
    fontFamily: Barlow Condensed
    fontSize: 88px
    fontWeight: 700
    lineHeight: 0.8
  body-md:
    fontFamily: Barlow
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.3
  label-md:
    fontFamily: Barlow Condensed
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.14em
  label-sm:
    fontFamily: Barlow Condensed
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.12em
  footnote:
    fontFamily: Barlow
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.3
rounded:
  none: 0px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  cell: 10px
  md: 16px
  lg: 24px
  page: 40px
  gutter: 84px
  columns: 7
  columns-phone: 2
components:
  masthead:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.headline-display}"
    padding: 40px
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    padding: "{spacing.page}"
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.primary}"
  column-head:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    padding: "{spacing.cell}"
  cell-time:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.primary}"
    typography: "{typography.time-lg}"
    padding: "{spacing.cell}"
  cell-text:
    backgroundColor: "{colors.band}"
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
    padding: "{spacing.cell}"
  cell-text-done:
    backgroundColor: "{colors.band}"
    textColor: "{colors.muted}"
  cell-pier:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.muted}"
    typography: "{typography.label-sm}"
  checkbox:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.primary}"
    size: 26px
    rounded: "{rounded.none}"
  checkbox-checked:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  tab:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.none}"
    height: 36px
  tab-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.primary}"
    height: 48px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.none}"
    height: 48px
  button-primary-hover:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-primary}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.primary}"
  footnote:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.footnote}"
---

## Overview

This look follows a real object: the folded paper timetable handed out at a ferry pier. It is printed in one ink on cream paper, dense, exact and calm. The page reads like a notice, not like an app. The single most important idea is that **every item is a column, not a row**. A sailing is read downwards: its number, its departure time, where it goes, its pier, and whether it has sailed. Row names are printed once, in a gutter on the left.

## Colors

One ink and one paper, with a pale tint for banding and a red used only for cancellations and footnote marks.

- **Primary (#11264A):** navy ink. The masthead band, every rule, all type, pressed tabs and the main button.
- **On-primary (#FCFBF6):** paper white for type reversed out of the ink, and for the white rows of the table.
- **Surface (#F4F1E7):** the cream sheet.
- **Band (#D8E3ED):** the pale blue tint behind every second row, so the eye can travel across columns.
- **Muted (#3F4F69):** lighter ink for pier codes, footnotes and sailings that have gone.
- **Accent (#B3261E):** signal red. Only the strike through a departed time, the footnote dagger and the hover of the main button.
- **Desk (#B9C7CF):** the grey-blue surface the sheet lies on.
- **Focus (#FFD23F):** a yellow halo outside a navy outline, visible on both ink and paper.

## Typography

Two families from one design: **Barlow Condensed** for anything a timetable prints large or in capitals, and **Barlow** for running text.

- **Title:** Barlow Condensed 700 at 124px, capitals, line height 0.82, sitting on the masthead band.
- **Departure times:** Barlow Condensed 700 at 44px with tabular figures. Times are the largest thing in the table.
- **Labels:** Barlow Condensed 600, 13 to 15px, capitals, tracked 0.12 to 0.14em. Used for row names, tabs, pier codes and buttons.
- **Body:** Barlow 500 at 15px for the destination text inside a column.

## Layout

The sheet is 1104px wide at most and has a full-bleed masthead band on top. Under it, from top to bottom: a caption with day tabs on the right, the table, the request box (the add form), and footnotes.

The table is a grid with a fixed 84px gutter for row names and then 7 equal columns on a desktop, 4 on a tablet and 2 on a phone. Each item spans five shared rows (use CSS subgrid) so the bands line up across columns: sailing number, departs, for, pier, sailed. When there are more items than columns the table starts a new band of columns below, with the row names printed again. Columns are divided by 1px ink rules. There is no gap between columns.

## Shapes

Everything is square. Corners are 0px on the sheet, tabs, inputs and buttons. The only round shapes are the two pier dots at the ends of the route line and the scalloped wave edge under the masthead. Rules do the work that shadows and cards do elsewhere: 4px above the table, 2px under it, 1px between columns.

## Components

- **Masthead:** navy band with the date line (the weekday reversed in a small paper box), the title, and the count as one huge numeral with "open of 7" stacked beside it. The bottom edge is a row of small scallops, like water.
- **Route line (progress):** a dashed line from one pier dot to the other. The part already sailed is solid, and a small ferry drawn as an inline SVG sits at the end of the solid part.
- **Tabs (filters):** three joined boxes with 2px ink borders and no bottom border, standing on the table's top rule. The pressed tab is solid ink.
- **Column:** head cell in solid ink with the number, then the time on white, the text on the band tint with a minimum height so columns stay even, the pier code on white, and a 26px square checkbox on the tint with a small delete cross on the right.
- **Done column:** a fine diagonal hatch over the whole column, the time struck through with a 3px red line, the text struck with a thin line, and the checkbox filled with ink and a paper tick.
- **Request box (add form):** one bordered strip under the table: a tinted label cell, a borderless input, and a solid ink button.
- **Footnotes:** small text with a red dagger, and an outlined "Clear done" button.

## Do's and Don'ts

- Do set each item as a column and keep the row bands aligned across all columns.
- Do print row names once per band of columns, in the left gutter.
- Do keep times in tabular figures and make them the biggest thing in the table.
- Do mark a finished item by hatching its whole column and striking the time in red.
- Don't round any corner or add drop shadows to cells.
- Don't use red for anything except cancellations and footnote marks.
- Don't turn the columns into cards with gaps between them: a timetable is one ruled table.
