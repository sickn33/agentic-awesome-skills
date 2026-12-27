---
version: alpha
name: Report Card
description: A school report card. One buff card printed in navy with a ruled subject table and a Mark column on the left and boxed sections for standing, teacher's remarks and the office on the right; done is a grade written in red ink.
colors:
  primary: "#1d2a4d"
  card: "#f1e3c4"
  muted: "#4b5370"
  red-ink: "#b3202a"
  fountain-pen: "#26357a"
  felt: "#24402f"
typography:
  title:
    fontFamily: Old Standard TT
    fontSize: 58px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.2em
  box-caption:
    fontFamily: Old Standard TT
    fontSize: 11px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0.2em
  subject:
    fontFamily: Old Standard TT
    fontSize: 19px
    fontWeight: 400
    lineHeight: 1.15
  cell:
    fontFamily: Old Standard TT
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1
  remark:
    fontFamily: Cedarville Cursive
    fontSize: 25px
    fontWeight: 400
    lineHeight: 40px
  grade:
    fontFamily: Cedarville Cursive
    fontSize: 34px
    fontWeight: 400
    lineHeight: 1
rounded:
  none: 0px
  sm: 2px
  frame: 6px
  card: 14px
spacing:
  xs: 4px
  sm: 10px
  md: 16px
  lg: 24px
  xl: 40px
  row: 48px
  remark-line: 40px
  mark-column: 76px
components:
  desk:
    backgroundColor: "{colors.felt}"
    textColor: "{colors.card}"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.primary}"
    typography: "{typography.title}"
    rounded: "{rounded.card}"
    padding: "{spacing.xl}"
  table-head:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.card}"
    typography: "{typography.box-caption}"
  subject-row:
    backgroundColor: "{colors.card}"
    textColor: "{colors.primary}"
    typography: "{typography.subject}"
    height: "{spacing.row}"
  subject-row-done:
    backgroundColor: "{colors.card}"
    textColor: "{colors.muted}"
    typography: "{typography.cell}"
  mark-cell-done:
    backgroundColor: "{colors.card}"
    textColor: "{colors.red-ink}"
    typography: "{typography.grade}"
    width: "{spacing.mark-column}"
  remarks-box:
    backgroundColor: "{colors.card}"
    textColor: "{colors.fountain-pen}"
    typography: "{typography.remark}"
    padding: "{spacing.md}"
  button-add:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.card}"
    rounded: "{rounded.sm}"
    height: 36px
  button-clear:
    backgroundColor: "{colors.card}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    height: 34px
  printed-frame:
    backgroundColor: "{colors.card}"
    textColor: "{colors.primary}"
    rounded: "{rounded.frame}"
---

## Overview

This look follows a real object: the printed card a school sends home at the end of term. It is one piece of buff card with rounded corners, lying on green desk felt, printed in a single navy ink with a ruled frame. The school printed the form; the teacher filled it in by hand, in fountain pen for remarks and in red ink for grades.

The mood is formal, a little old-fashioned, and quietly judging. Every piece of information lives in a labelled box.

## Colors

- **Primary (#1d2a4d):** navy printing ink. The frame, every rule, all printed type, the table head and the Add button.
- **Card (#f1e3c4):** buff card stock. The only surface.
- **Muted (#4b5370):** printed text on rows already marked.
- **Red ink (#b3202a):** the teacher's marking pen: grades, the shading on the standing scale, the underline of the chosen filter, the office stamp, and focus rings.
- **Fountain pen (#26357a):** handwriting in the remarks box and the new task line.
- **Felt (#24402f):** the desk behind the card.

## Typography

**Old Standard TT** is the printed voice, used three ways: bold capitals with 0.2em tracking for the title (58px) and the 11px box captions; roman 19px for subject names; italic for row numbers, tags, dates and fine print. **Cedarville Cursive** is the teacher's hand: 25px on 40px ruled lines for remarks, 34px for grades. Handwriting never appears in navy and print never appears in red.

## Layout

A landscape card up to 1080px wide, centred on the desk, 40px padding, with a printed double frame 14px inside the edge.

- **Head band, full width:** a small shield top left, the title centred in spaced capitals, "Term ending" and the date stacked top right; a double rule beneath.
- **Left, 63%:** the subject table. A navy caption bar, a row of small column heads (No., Subject, Period, Dept., Mark), then 48px rows ruled both ways. When the table is shorter than the right column, the blank printed rows continue to the bottom.
- **Right, 37%:** a stack of boxes that share their borders: Standing, Teacher's remarks, New task, Show, Office. Each box has an 11px caption strip with a hairline under it.

On a phone the order is: head, standing, remarks, new task, show, table, office. Rows keep the Mark column at the right and move time and tag under the subject.

## Shapes

Rectangles with square corners and 1 to 1.5px navy rules. Only the card itself (14px) and its frame (6px) are rounded. No shadows inside the card. The one round thing is the office rubber stamp: an 84px red ring with a dotted inner ring, turned 14 degrees.

## Components

- **Mark cell (the checkbox):** a 76px column with a dotted write-on line. Done means a grade is written there in red cursive, tilted 7 degrees: A, A- or B+ by row position. The row's printed text turns muted italic. No strike-through.
- **Standing (progress):** a five-cell scale lettered F, D, C, B, A. Red pencil hatching fills it from the left to the share of tasks done, ending in a 3px red line.
- **Teacher's remarks:** the count ("5 open of 7") written in fountain pen on the first ruled line, a short remark on the second.
- **New task:** a write-on line (bottom border only) with cursive text and a small navy Add button.
- **Show:** three italic words; the chosen one turns bold and gets a hand-drawn red double underline that draws in from the left.
- **Delete:** a narrow last column with a cross that fills red on hover.
- **Office:** an outlined "Clear done" button, the fine print in italic, and the stamp.

## Do's and Don'ts

- Do put every section in a ruled box with a small tracked caption.
- Do keep grades in red handwriting and remarks in blue-black handwriting.
- Do rule the table both ways and continue blank rows to the foot of the card.
- Don't strike through done rows; a report card marks, it does not cross out.
- Don't use more than one printing ink.
- Don't use pills, cards with shadows or any icon set.
