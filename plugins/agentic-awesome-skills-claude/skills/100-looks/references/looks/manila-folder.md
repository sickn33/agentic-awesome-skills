---
version: alpha
name: Manila Folder
description: A to-do app as one manila folder. The filters are its cut tabs, the name is on a gummed label and the tasks are a typed sheet held by a paper clip.
colors:
  primary: "#24211c"
  on-primary: "#fbfaf4"
  folder: "#e3c488"
  folder-back: "#d3ae6c"
  sheet: "#fbfaf4"
  note: "#f6e27a"
  red: "#94211a"
  blue: "#2b4c7e"
  muted: "#55504a"
  desk: "#4b5a52"
typography:
  display:
    fontFamily: Special Elite
    fontSize: 58px
    fontWeight: 400
    lineHeight: 1
  task:
    fontFamily: Special Elite
    fontSize: 19px
    fontWeight: 400
    lineHeight: 1.3
  tab:
    fontFamily: Special Elite
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.3
  record:
    fontFamily: Courier Prime
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1.6
rounded:
  none: 0px
  label: 4px
  folder: 10px
spacing:
  sm: 8px
  md: 16px
  lg: 28px
  cover: 330px
  row: 58px
components:
  folder:
    backgroundColor: "{colors.folder}"
    textColor: "{colors.primary}"
    rounded: "{rounded.folder}"
  tab:
    backgroundColor: "{colors.folder-back}"
    textColor: "{colors.primary}"
    typography: "{typography.tab}"
    height: 36px
  tab-pressed:
    backgroundColor: "{colors.folder}"
    textColor: "{colors.primary}"
    height: 44px
  label:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.primary}"
    typography: "{typography.display}"
    rounded: "{rounded.label}"
  typed-sheet:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.primary}"
    typography: "{typography.task}"
  done-row:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.muted}"
  count-stamp:
    backgroundColor: "{colors.folder}"
    textColor: "{colors.red}"
    typography: "{typography.tab}"
  sticky-note:
    backgroundColor: "{colors.note}"
    textColor: "{colors.primary}"
  add-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    height: 36px
  tag:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.blue}"
    typography: "{typography.record}"
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.on-primary}"
---

## Overview

This look is **one open folder**, not a set of cards. The left side is the folder cover and the right side is a single typed sheet clipped inside it.

## Colors

- **Folder #e3c488 and back #d3ae6c:** card stock.
- **Sheet #fbfaf4:** the typed page. **Note #f6e27a:** the sticky note used to add a task.
- **Primary #24211c:** typewriter ink. **Red #94211a:** label stripe, stamp and X marks. **Blue #2b4c7e:** file codes for tags.
- **Desk #4b5a52:** behind the folder.

## Typography

**Special Elite** for typed and stamped words, **Courier Prime** for the record lines, times and codes.

## Layout

The filters are tabs cut along the top edge at the right. Inside, a 330px column holds the date line, title label, count stamp, progress bar and sticky note; the sheet fills the rest with columns headed Item, Matter and Time. On a phone everything stacks and each task takes two lines.

## Shapes

Trapezoid tabs, a folder with 10px lower corners, slips turned about one degree, a drawn wire paper clip.

## Components

- **Checkbox:** typed [ ] and [x].
- **Done row:** struck through in ink and muted.
- **Count:** a red double-ruled rubber stamp turned 7 degrees.
- **Meter:** typed blocks in a ruled box.
- **Tag:** a file code after a slash.

## Do's and Don'ts

- Do keep all tasks on one sheet.
- Do keep the tabs as the only filters.
- Don't give each task its own box.
- Don't use smooth sans type.
