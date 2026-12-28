---
version: alpha
name: Carbon Copy
description: A to-do app as a triplicate order form. One wide printed sheet with full-height column rules and ballpoint handwriting; the three filters are the white, pink and yellow copies.
colors:
  primary: "#1b2a5c"
  on-primary: "#ffffff"
  surface: "#f8f7f1"
  pink-copy: "#f5c6cf"
  yellow-copy: "#f4e58a"
  pen: "#1f3cae"
  rule: "#7c8cc0"
  red: "#b3201a"
  desk: "#59606b"
typography:
  display:
    fontFamily: Archivo Narrow
    fontSize: 68px
    fontWeight: 700
    lineHeight: 0.9
  label-caps:
    fontFamily: Archivo Narrow
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.2em
  hand:
    fontFamily: Reenie Beanie
    fontSize: 30px
    fontWeight: 400
    lineHeight: 1
  serial:
    fontFamily: Georgia
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.02em
rounded:
  none: 0px
  tab: 3px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 24px
components:
  sheet-white:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    width: 940px
  table-head:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-caps}"
    height: 26px
  table-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.pen}"
    typography: "{typography.hand}"
    height: 46px
  copy-tab-pink:
    backgroundColor: "{colors.pink-copy}"
    textColor: "{colors.primary}"
    rounded: "{rounded.tab}"
    width: 108px
    height: 32px
  copy-tab-yellow:
    backgroundColor: "{colors.yellow-copy}"
    textColor: "{colors.primary}"
    rounded: "{rounded.tab}"
    width: 108px
    height: 32px
  form-number:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.red}"
    typography: "{typography.serial}"
  clear-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.red}"
    height: 44px
  column-rule:
    backgroundColor: "{colors.rule}"
    height: 1px
  desk:
    backgroundColor: "{colors.desk}"
---

## Overview

This look follows a triplicate order form from a shop counter. The form is printed in one blue ink and filled in by ballpoint. Three sheets sit on top of each other and their edges show at the right and bottom.

## Colors

- **Primary `#1b2a5c`:** all printed matter: rules, headings, the table head, the Add button.
- **Surface `#f8f7f1`, pink `#f5c6cf`, yellow `#f4e58a`:** the three copies. All shows white on top, Open brings pink to the top, Done brings yellow.
- **Pen `#1f3cae`:** everything a person would write. It shifts to a duller violet blue on the pink and yellow copies.
- **Red `#b3201a`:** the form number (the count), focus rings and Clear done.
- **Rule `#7c8cc0`:** horizontal writing lines. **Desk `#59606b`:** grey counter behind.

## Typography

**Archivo Narrow** is the printed form: title in 68px capitals and small tracked labels. **Reenie Beanie** is the handwriting: date, task names, row numbers, times and tags, 25 to 30px. The count uses **Georgia** at 30px bold, like a printed serial number.

## Layout

One column up to 940px wide. From top: three copy tabs aligned right, a stub with one feed hole per task, a header of three boxes (title, DATE, No.), the new task line, the ruled table, and a totals strip with the note on the left and Clear done on the right. The table columns are number 60px, task, time 96px, tag 104px, check 56px, delete 40px, with vertical rules running the full height. Two empty ruled lines follow the last task. Under 720px each task becomes two lines.

## Shapes

Square corners, except 3px on the top of the copy tabs. Depth comes from the offset edges of the lower two sheets. Heavy 3px rules divide the parts of the form.

## Components

- **Meter:** feed holes along a dashed tear line, one per task. A finished task punches one dark.
- **Checkbox:** a 24px printed square. Done: a ballpoint tick drawn to the edges of the box and cut off there. The real input lies on top at opacity 0.
- **Done row:** name and time struck through in pen, faint diagonal shading across the row.
- **Filters:** paper tabs in the three copy colours. The pressed tab is taller and underlined.
- **Add form:** a small printed label, a ruled writing line and a solid blue button.

## Do's and Don'ts

- Do keep printing and handwriting apart: printed things are Archivo Narrow in blue-black, written things are the pen face.
- Do change the paper colour when the filter changes.
- Don't turn rows into cards or add rounded boxes.
- Don't add brand names or logos to the form.
