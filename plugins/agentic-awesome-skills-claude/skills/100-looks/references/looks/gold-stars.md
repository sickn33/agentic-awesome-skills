---
version: alpha
name: Gold Stars
description: A child's reward chart taped to the wall. Jobs are ruled rows with one star square each, and every finished job earns a gold star sticker.
colors:
  primary: "#1d2a5c"
  surface: "#fffdf4"
  wall: "#e8ecea"
  red: "#b42a20"
  blue: "#2456b8"
  green: "#1d6f5c"
  sun: "#ffd34d"
  stripe: "#eef3fc"
  muted: "#4f587d"
typography:
  display:
    fontFamily: Chewy
    fontSize: 92px
    fontWeight: 400
    lineHeight: 0.95
  heading:
    fontFamily: Chewy
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1
  job:
    fontFamily: Andika
    fontSize: 21px
    fontWeight: 700
    lineHeight: 1.2
  small:
    fontFamily: Andika
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.3
rounded:
  sm: 8px
  tab: 14px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 36px
  row: 76px
  star: 92px
components:
  chart:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.job}"
    padding: 36px
  wall:
    backgroundColor: "{colors.wall}"
    textColor: "{colors.primary}"
  column-head:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.primary}"
    typography: "{typography.heading}"
  row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.job}"
    height: 76px
  row-even:
    backgroundColor: "{colors.stripe}"
    textColor: "{colors.primary}"
  row-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  number-red:
    backgroundColor: "{colors.red}"
    textColor: "{colors.surface}"
    rounded: "{rounded.full}"
    size: 34px
  number-blue:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.surface}"
    rounded: "{rounded.full}"
  add-button:
    backgroundColor: "{colors.green}"
    textColor: "{colors.surface}"
    typography: "{typography.heading}"
    rounded: "{rounded.full}"
    height: 48px
  tab:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.heading}"
    rounded: "{rounded.tab}"
  tab-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
  footnote:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.small}"
  title:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.red}"
    typography: "{typography.display}"
---

## Overview

This look follows a reward chart for a child: a sheet of card taped to a wall, a ruled table of jobs, and a column where stickers go. It is large, plain and cheerful. A finished job is not ticked, it is rewarded.

## Colors

Felt pen colours on off white card: navy for rules and text, red, blue and green taken in turn for the number dots, yellow for the column header, and a pale blue stripe on every second row. Muted is for the category word and done jobs.

## Typography

**Chewy** for the title, headings, times and buttons, as if written with a fat marker. **Andika**, a face made for early readers, for the job names.

## Layout

Title with the count in a hand drawn circle, then a line of empty star outlines, one per job, then a write-in line, folder tabs and the chart. The chart has two columns: the job and a 92px star square. The star square is the largest target in the row. On a phone the square narrows to 74px and the time moves under the name.

## Shapes

Ruled table with 3px outer rules, round number dots, two strips of paper tape at the top corners, dashed star outlines where stickers will go.

## Components

- **Star square (checkbox):** a dashed outline that becomes a gold sticker with a white edge, turned a little differently in each row.
- **Progress:** the row of stars at the top fills from the left as jobs are done.
- **Done job:** muted and crossed through in red.
- **Tabs (filters):** folder tabs sitting on the table; the pressed tab is solid navy.

## Do's and Don'ts

- Do give the sticker its own ruled column.
- Do rotate stickers so they look placed by hand.
- Don't replace the star with a tick.
- Don't add soft shadows to rows.
