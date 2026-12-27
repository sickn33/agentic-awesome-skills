---
version: alpha
name: E-Reader
description: An e-reader page with ghosting. The list is a book's contents page with dotted leaders to the time, and a finished line is highlighted.
colors:
  surface: "#dcdcd4"
  primary: "#1c1c1a"
  field: "#e8e8e1"
  muted: "#4a4a45"
  highlight: "#b9b9b0"
  bezel: "#2b2c2e"
  table: "#6d655a"
typography:
  display:
    fontFamily: Literata
    fontSize: 46px
    fontWeight: 600
    lineHeight: 1.1
  body:
    fontFamily: Literata
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.45
  small:
    fontFamily: Literata
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.2
  head:
    fontFamily: Literata
    fontSize: 13px
    fontWeight: 400
    lineHeight: 2.6
    letterSpacing: 0.36em
rounded:
  sm: 2px
  device: 34px
spacing:
  xs: 4px
  sm: 8px
  md: 18px
  margin: 40px
  device: 640px
components:
  page:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.body}"
    padding: 40px
  chapter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.display}"
  running-head:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.head}"
  highlight:
    backgroundColor: "{colors.highlight}"
    textColor: "{colors.primary}"
    typography: "{typography.body}"
  category:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.small}"
  field:
    backgroundColor: "{colors.field}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    height: 42px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.field}"
    rounded: "{rounded.sm}"
    height: 42px
  bezel:
    backgroundColor: "{colors.bezel}"
    textColor: "{colors.field}"
    rounded: "{rounded.device}"
  table:
    backgroundColor: "{colors.table}"
    textColor: "{colors.field}"
---

## Overview

This look follows an electronic paper reader left on a table. One narrow page, book type, no colour at all. The tasks are set like a contents page: number, name, a dotted leader, and the time where the page number would be. The previous page still shows faintly, as e-ink does before it refreshes.

## Colors

Greys only. Paper grey page, near black ink, a mid grey highlight for finished lines, a dark bezel and a warm table behind it.

## Typography

**Literata**, a face made for reading on screens. Small capitals for the running head, spaced capitals for "CHAPTER ONE", italics for the category under each entry.

## Layout

A device 640px wide at most. Running head with day and date, chapter opening, a reading progress line, a short rule, the note field, three text tabs, then the entries with generous leading. Two page buttons sit on the bottom bezel.

## Shapes

Almost square paper and fields, a large radius only on the device. Lines are 1 to 2px. No shadows on the page.

## Components

- **Checkbox:** a small open circle, filled with a ring when done.
- **Done entry:** the name gets a grey highlighter bar and a thin strike, and loses its leader.
- **Filters:** plain words with a bar under the pressed one.
- **Progress:** a thin line under the count, like reading position.

## Do's and Don'ts

- Do keep it to greys.
- Do align times at the right edge like page numbers.
- Don't animate page changes or add colour accents.
- Don't box the entries.
