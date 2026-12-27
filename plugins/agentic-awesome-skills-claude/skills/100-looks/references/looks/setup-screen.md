---
version: alpha
name: Setup Screen
description: A to-do app as a text mode first-run set-up screen. A side column names the steps and counts progress, the list is ticked off in one ruled box and the working keys are written under it.
colors:
  primary: "#ffac5a"
  on-primary: "#2b1733"
  ground: "#2b1733"
  raised: "#43254f"
  cream: "#f3e9d8"
  mint: "#9fe0bd"
  faded: "#c0acc6"
typography:
  title:
    fontFamily: Red Hat Mono
    fontSize: 44px
    fontWeight: 700
    lineHeight: 1.1
  body:
    fontFamily: Red Hat Mono
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: Red Hat Mono
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.4
rounded:
  none: 0px
spacing:
  sm: 8px
  md: 16px
  lg: 40px
  side: 240px
  row: 44px
components:
  screen:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.cream}"
    typography: "{typography.body}"
  title:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.primary}"
    typography: "{typography.title}"
  steps:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.faded}"
    typography: "{typography.small}"
  progress:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.mint}"
    height: 24px
  row-current:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.cream}"
    height: 44px
  row-ready:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.faded}"
  add-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.none}"
    height: 38px
  tab-pressed:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ground}"
    height: 34px
---

## Overview

This look is a first-run set-up screen drawn in characters. It belongs to no particular system: a dark plum ground, cream text, one ruled box and a side column that says where you are.

## Colors

- **Ground #2b1733** with **cream #f3e9d8** text. **Raised #43254f** marks the row under the pointer or focus and the entry line.
- **Primary #ffac5a:** the name, times, the Add button and focus.
- **Mint #9fe0bd:** progress, finished marks and the lines that guide.
- **Faded #c0acc6:** numbers, tags, steps and finished items.

## Typography

**Red Hat Mono** throughout, in two weights.

## Layout

Desktop: a 240px side column (name, date, open count, block bar, three steps) divided by a dashed rule, then the filter tabs, the list box and the entry line on the right. Clear done, the key line and the note run across the bottom. On a phone it is one column, the steps are hidden and each item takes two lines.

## Shapes

Square corners. 1px solid and dashed rules. No shadows.

## Components

- **Item row:** ( ) or (*), number, name, time, tag, delete.
- **Ready:** a finished item is faded and marked ready.
- **Progress:** mint blocks in a ruled slot with "2 of 7 set up" under it.
- **Filters:** three tabs on the top edge of the box; the pressed one is cream.
- **Key line:** Tab moves, Space ticks, Enter adds.

## Do's and Don'ts

- Do keep the whole list in one box.
- Do say progress as a count of items.
- Don't add shadows, rounded corners or icons.
- Don't copy the screen of any real installer.
