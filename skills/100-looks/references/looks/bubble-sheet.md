---
version: alpha
name: Bubble Sheet
description: A machine-read multiple choice answer sheet. One printing ink draws every box and bubble, pencil fills them; each row is a strip of five lettered bubbles and done is one bubble filled in solid.
colors:
  primary: "#0d7455"
  tint: "#e2f2ea"
  paper: "#fffefb"
  lead: "#1b1b1b"
  soft-lead: "#5c5c5c"
  desk: "#c9ccc6"
  focus: "#1d3fd8"
typography:
  title:
    fontFamily: Barlow Condensed
    fontSize: 46px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.06em
  caption:
    fontFamily: Barlow Condensed
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.16em
  answer:
    fontFamily: Barlow Condensed
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: 0.03em
  comb:
    fontFamily: IBM Plex Mono
    fontSize: 16px
    fontWeight: 600
    lineHeight: 28px
  bubble-letter:
    fontFamily: IBM Plex Mono
    fontSize: 10px
    fontWeight: 600
    lineHeight: 28px
rounded:
  none: 0px
  sm: 3px
  pill: 15px
  full: 9999px
spacing:
  xs: 6px
  sm: 8px
  md: 12px
  lg: 24px
  comb-cell: 22px
  bubble-pitch: 24px
  timing-track: 64px
  row: 48px
components:
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.lead}"
  form:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    rounded: "{rounded.none}"
    padding: "{spacing.lg}"
  header-bar:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
    typography: "{typography.title}"
  field-caption:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    typography: "{typography.caption}"
  comb-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.lead}"
    typography: "{typography.comb}"
    height: 30px
  answer-row:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.lead}"
    typography: "{typography.answer}"
    height: "{spacing.row}"
  answer-row-shaded:
    backgroundColor: "{colors.tint}"
    textColor: "{colors.lead}"
  answer-row-done:
    backgroundColor: "{colors.tint}"
    textColor: "{colors.soft-lead}"
  bubble:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    typography: "{typography.bubble-letter}"
    rounded: "{rounded.full}"
    size: 19px
  bubble-filled:
    backgroundColor: "{colors.lead}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
    size: 22px
  button-add:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    height: 30px
  button-delete:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    size: 28px
  focus-ring:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.focus}"
---

## Overview

This look follows a real object: the answer sheet used for multiple choice exams, read by an optical scanner. The sheet is printed in a single ink colour so the scanner can ignore it, and the candidate marks it in soft pencil. That split is the whole design: **everything printed is green, everything the user did is graphite black.**

The mood is official, dense and exact. It should feel like a form you are slightly afraid to mark wrongly.

## Colors

- **Primary (#0d7455):** the one printing ink. Borders, bubbles, captions, header bars, the Add button.
- **Tint (#e2f2ea):** a 10% screen of the ink, used to shade every other answer row and the instruction box.
- **Paper (#fffefb):** the form.
- **Lead (#1b1b1b):** pencil. Filled bubbles, block capitals written in comb boxes, the task text, and the scanner's black timing marks.
- **Soft lead (#5c5c5c):** the lighter pencil of answered (done) rows and placeholders.
- **Desk (#c9ccc6):** the grey surface behind the form.
- **Focus (#1d3fd8):** a blue 3px focus ring, the only colour that is neither ink nor pencil.

Filled bubbles use a radial gradient from #4a4a4a to #111 so they have the sheen of graphite.

## Typography

**Barlow Condensed**, upper case and tracked, is the printed voice: 46px at weight 800 in the header bar, 11 to 14px captions at weight 700 with 0.12 to 0.16em tracking, and 18px for the answer text. **IBM Plex Mono** is used wherever a character must sit in a cell: comb fields and the letters inside bubbles. Nothing is lower case.

## Layout

A single form up to 1040px wide on a grey desk. A 64px track on the left holds a column of black timing marks (9px bars every 27px), as scanners need.

Reading order, all in 2px ink boxes with 12px gaps:

1. A header strip: solid ink bar with the title and the marking rule, then three cells: the identity fields (day, date, year as comb boxes), the score cell (one bubble per task, filled left to right, and the count in two digit boxes), and the marking instructions with one right and three wrong example marks.
2. Two boxes side by side: the new task comb field with its Add button, and the "Show" bubbles.
3. The answer area: an ink bar with the key ("A home, B family...") and then the rows in **two newspaper-style columns** separated by a 2px rule, numbered down the first column and then down the second.

Under 820px everything is one column, the timing track narrows to 26px, and the instruction cells are dropped.

## Shapes

Two shapes only: square-cornered boxes with 1 to 2px ink borders, and perfect circles. Bubbles are 19px rings on a 24px pitch. Comb fields are a row of 22px cells with hairline dividers; the input's letter spacing is set so each typed character lands in its own cell (`letter-spacing: calc(22px - 1ch)`). Buttons are pills. No shadows inside the form.

## Components

- **Comb field:** monospace capitals, one per cell, with a tiny caption above.
- **Answer row:** number, a strip of five bubbles lettered A to E, the task in bold capitals, then time and tag small beneath. Odd rows are tinted.
- **Done:** the bubble for that row's tag (A home, B family, C town, D fun, E new) is filled solid with graphite, and the text drops to soft lead at a lighter weight. The whole strip is the checkbox hit area.
- **Score row (progress):** one empty ring per task; filled rings count the done ones.
- **Filters:** three bubbles lettered A, O and D with captions. The pressed one is filled.
- **Delete:** a small square ink box with a cross, as an "office use" cell.
- **Footer:** an outlined pill for "Clear done", a small caption, and a strip of form-identification bars at the right.

## Do's and Don'ts

- Do keep to one printing ink plus pencil black. A second ink colour breaks the object.
- Do show state by filling a shape, never by changing its colour.
- Do set every label in tracked capitals.
- Do keep the timing marks down the edge; they are what makes it read as machine-scored.
- Don't round the boxes or add shadows.
- Don't use ticks or strike-through; an answer sheet only knows filled and empty.
