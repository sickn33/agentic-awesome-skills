---
version: alpha
name: Raffle Book
description: A to-do app as a book of raffle tickets. Each task is a ticket bound to its stub with the number printed on both, and a finished one is torn off.
colors:
  primary: "#a11d22"
  on-primary: "#fff8ec"
  cover: "#e9b93b"
  ink: "#23213a"
  muted: "#54485a"
  stub-pink: "#f6c8c2"
  ticket-pink: "#fbd9d3"
  stub-blue: "#c3d9ea"
  ticket-blue: "#d6e6f2"
  table: "#2f4a43"
typography:
  display:
    fontFamily: Alfa Slab One
    fontSize: 104px
    fontWeight: 400
    lineHeight: 0.92
  number:
    fontFamily: Alfa Slab One
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1
  task:
    fontFamily: Alfa Slab One
    fontSize: 21px
    fontWeight: 400
    lineHeight: 1.2
  label:
    fontFamily: Archivo Narrow
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0.14em
rounded:
  none: 0px
  staple: 3px
  full: 9999px
spacing:
  sm: 8px
  md: 14px
  lg: 36px
  cover: 340px
  stub: 200px
  row: 96px
components:
  cover:
    backgroundColor: "{colors.cover}"
    textColor: "{colors.ink}"
    typography: "{typography.display}"
    padding: 24px
  stub-odd:
    backgroundColor: "{colors.stub-pink}"
    textColor: "{colors.primary}"
    typography: "{typography.number}"
    width: 200px
  ticket-odd:
    backgroundColor: "{colors.ticket-pink}"
    textColor: "{colors.ink}"
    typography: "{typography.task}"
    height: 96px
  stub-even:
    backgroundColor: "{colors.stub-blue}"
    textColor: "{colors.primary}"
    typography: "{typography.number}"
  ticket-even:
    backgroundColor: "{colors.ticket-blue}"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
  torn-off:
    backgroundColor: "{colors.table}"
    textColor: "{colors.on-primary}"
  add-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    height: 40px
  filter:
    backgroundColor: "{colors.table}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    typography: "{typography.label}"
    height: 38px
  filter-pressed:
    backgroundColor: "{colors.cover}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
---

## Overview

This look is a stapled book of raffle tickets. **Every task is two halves**: a stub that stays in the book and a ticket that leaves it when the task is done.

## Colors

A yellow cover and pink and blue tickets in turn, on a dark green table.

- **Primary #a11d22:** serial numbers, the title and the Add button.
- **Cover #e9b93b:** the cover and the pressed filter.
- **Ink #23213a:** printing. **Muted #54485a:** small words.
- **Table #2f4a43:** the background, seen through the perforation and where a ticket has gone.

## Typography

**Alfa Slab One** for the title, serial numbers and task names. **Archivo Narrow** bold, in tracked capitals, for the printed small words.

## Layout

Desktop: the cover, entry slip, filters and footer stand in a 340px column; tickets stack on the right with an 8px gap. A ticket has a 200px stub with number and checkbox, a perforation, then the task, draw time, tag and delete. On a phone it is one column and the stub narrows to 96px.

## Shapes

Square paper. Round perforation holes, round checkboxes and pill filters. A torn edge is a row of small triangles.

## Components

- **Cover:** two metal staples, the title in two lines, the count on a dark band and a progress strip.
- **Stub:** No. and 0481 plus the row, repeated on the ticket.
- **Entry slip:** a dashed box with a line to write on.
- **Torn off ticket:** only the stub stays; the name is struck through on the bare table and the time reads Torn off.
- **Tag:** a small boxed prize label.

## Do's and Don'ts

- Do alternate pink and blue tickets.
- Do remove the ticket paper when a task is done.
- Don't round ticket corners.
- Don't put red text on the green table.
