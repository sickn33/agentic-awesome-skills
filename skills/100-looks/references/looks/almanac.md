---
version: alpha
name: Almanac
description: A to-do app as a farmer's almanac page. Tasks are lines of a ruled table with a moon for each, and a large moon waxes with progress.
colors:
  primary: "#2b2014"
  on-primary: "#efe4c6"
  paper: "#efe4c6"
  muted: "#54442c"
  red: "#8c2a17"
  night: "#22263a"
  moon: "#f3e7b8"
  board: "#3b2d20"
typography:
  display:
    fontFamily: IM Fell English SC
    fontSize: 76px
    fontWeight: 400
    lineHeight: 1
  task:
    fontFamily: IM Fell English
    fontSize: 21px
    fontWeight: 400
    lineHeight: 1.2
  head:
    fontFamily: IM Fell English SC
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.35
  aside:
    fontFamily: IM Fell English
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.35
rounded:
  none: 0px
  full: 9999px
spacing:
  sm: 8px
  md: 14px
  lg: 24px
  margin-column: 236px
  row: 56px
components:
  page:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    typography: "{typography.task}"
  day-number:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.red}"
    typography: "{typography.head}"
  done-line:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.muted}"
  add-button:
    backgroundColor: "{colors.red}"
    textColor: "{colors.on-primary}"
    height: 34px
  filter:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    typography: "{typography.head}"
    height: 34px
  filter-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  moon-open:
    backgroundColor: "{colors.night}"
    textColor: "{colors.moon}"
    rounded: "{rounded.full}"
    size: 32px
  moon-full:
    backgroundColor: "{colors.moon}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    size: 32px
  board:
    backgroundColor: "{colors.board}"
    textColor: "{colors.moon}"
---

## Overview

This look is a month page from an old almanack: a **ruled table with a margin column**. A young moon is an open task and a full moon is a finished one.

## Colors

- **Paper #efe4c6** and **Primary #2b2014:** rag paper and black ink.
- **Red #8c2a17:** the second ink, day numbers and Add.
- **Muted #54442c:** finished lines.
- **Night #22263a and Moon #f3e7b8:** moon drawings.
- **Board #3b2d20:** the table under the book.

## Typography

**IM Fell English SC** for titles and heads, **IM Fell English** roman and italic for the lines and the margin counsel.

## Layout

The head has the great moon on the left, the title in the middle and the count on the right. Below, the table takes the wide column and a 236px margin column holds the filters, new task, a line of counsel and the footer. On a phone the margin moves above and below the table.

## Shapes

Single and double rules, a layered double frame. Only moons are round.

## Components

- **Great moon (meter):** lit from the right by the share done.
- **Row moon (checkbox):** crescent when open, full when done.
- **Done line:** italic, muted, struck thinly.
- **Filters:** a ruled list headed Shew, with a pointing hand on the pressed one.

## Do's and Don'ts

- Do keep the rules between columns.
- Do use the moon for state.
- Don't add cards or shadows to rows.
- Don't add a third ink.
