---
version: alpha
name: Sealed Letter
description: A to-do app written as a folded letter. Tasks run on as sentences across three folded panels, adding is the postscript, the count is the sign-off and a wax seal holds a ribbon.
colors:
  primary: "#8e1b1b"
  on_primary: "#f0cfc0"
  surface: "#f3ead6"
  ink: "#2d2016"
  muted: "#655440"
  ribbon: "#6d1f33"
  wood: "#3b2a1f"
  focus: "#1d4f8c"
typography:
  salutation:
    fontFamily: Dancing Script
    fontSize: 60px
    fontWeight: 700
    lineHeight: 1.1
  script:
    fontFamily: Dancing Script
    fontSize: 29px
    fontWeight: 600
    lineHeight: 1.9
  serif:
    fontFamily: EB Garamond
    fontSize: 19px
    fontWeight: 500
    lineHeight: 1.4
  small:
    fontFamily: EB Garamond
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.3
rounded:
  none: 0px
  sm: 2px
  md: 17px
  full: 9999px
spacing:
  sm: 8px
  md: 16px
  lg: 40px
  side: 72px
components:
  letter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.script}"
    width: 700px
  aside:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.serif}"
  seal:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on_primary}"
    rounded: "{rounded.full}"
    size: 104px
  ribbon:
    backgroundColor: "{colors.ribbon}"
    textColor: "{colors.surface}"
    typography: "{typography.serif}"
    height: 62px
  filter-pressed:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ribbon}"
    rounded: "{rounded.md}"
    height: 34px
  add-button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: 36px
  clear-link:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
  table:
    backgroundColor: "{colors.wood}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.surface}"
---

## Overview

This look is a letter that was folded in three and tied. A letter is prose, so the list is not a table: each task is a sentence ("Call Grandma back at 09:30, for family.") and the sentences follow one another in a paragraph.

Personality: warm, unhurried, personal.

## Colors

- **Surface `#f3ead6`** cream paper on **wood `#3b2a1f`**.
- **Ink `#2d2016`** writing, **muted `#655440`** for times, tags and struck text.
- **Primary `#8e1b1b`** wax: seal, done mark, strike line. **On primary `#f0cfc0`** the seal stamp.
- **Ribbon `#6d1f33`** and **focus `#1d4f8c`**.

## Typography

**Dancing Script** for the greeting and the task text. **EB Garamond** italic for date, times, tags, controls and small print.

## Layout

A single 700px sheet with two creases at one third and two thirds. Date top right, title as greeting, opening line, the paragraph of tasks, sign-off on the right holding the count and meter, then "P.S." with the input. The ribbon crosses the full width and carries the filters; the seal sits on its right end.

## Shapes

Paper is square. Wax is an uneven circle. Ribbon tails are notched with `clip-path`.

## Components

- **Checkbox:** a thin ink ring before each sentence; done is a small drop of wax.
- **Done sentence:** struck through in wax red.
- **Delete:** a faint cross after the full stop.
- **Seal and ribbon:** drawn with radial gradients and clipped strips.

## Do's and Don'ts

- Do let sentences wrap like prose.
- Do keep the creases faint enough to read across.
- Don't turn the sentences into table rows.
- Don't add icons.
