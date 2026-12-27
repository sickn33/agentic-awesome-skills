---
version: alpha
name: Queue Ticket
description: A to-do app as a post office queue. A paper ticket shows how many are waiting and a counter display serves the first open task large.
colors:
  primary: "#17181a"
  on-primary: "#fdfcf8"
  wall: "#d9d5cc"
  slip: "#fdfcf8"
  panel: "#121314"
  led: "#ffb31f"
  served: "#a9a9a9"
  red: "#b4231b"
  sign: "#f2c200"
  ok: "#6fdc8c"
typography:
  ticket-number:
    fontFamily: Archivo Narrow
    fontSize: 150px
    fontWeight: 700
    lineHeight: 0.95
  serving:
    fontFamily: Doto
    fontSize: 80px
    fontWeight: 900
    lineHeight: 1
  serving-task:
    fontFamily: Archivo Narrow
    fontSize: 34px
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: Archivo Narrow
    fontSize: 20px
    fontWeight: 500
    lineHeight: 1.3
  label:
    fontFamily: Archivo Narrow
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0.14em
rounded:
  sm: 4px
  md: 8px
  lg: 12px
  full: 9999px
spacing:
  sm: 8px
  md: 16px
  lg: 40px
  slip: 320px
  row: 48px
components:
  wall:
    backgroundColor: "{colors.wall}"
    textColor: "{colors.primary}"
  ticket:
    backgroundColor: "{colors.slip}"
    textColor: "{colors.primary}"
    typography: "{typography.ticket-number}"
  display:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.led}"
    typography: "{typography.serving}"
  queue-row:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body}"
    height: 48px
  served-row:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.served}"
  dispenser:
    backgroundColor: "{colors.red}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.lg}"
  filter:
    backgroundColor: "{colors.slip}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    height: 40px
  filter-pressed:
    backgroundColor: "{colors.sign}"
    textColor: "{colors.primary}"
  checked:
    backgroundColor: "{colors.ok}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    size: 24px
---

## Overview

This look is a post office counter. **The list is a queue**: the first open task is being served and takes over the display, the other open tasks wait under it in order, and served ones drop to the bottom.

## Colors

- **Panel #121314 with LED #ffb31f:** the counter display.
- **Slip #fdfcf8:** thermal ticket paper.
- **Red #b4231b:** the ticket dispenser, which is the add form.
- **Sign #f2c200:** the yellow of the queue signage and the pressed window button.
- **Served #a9a9a9:** finished entries. **Ok #6fdc8c:** the served tick.
- **Wall #d9d5cc:** tiled wall.

## Typography

**Doto** dotted digits for queue numbers and times. **Archivo Narrow** for everything printed, with a very large open count on the ticket.

## Layout

Desktop: the ticket, dispenser and footer in a 320px column, the window filters and display on the right. The first open row is re-ordered to the top and laid out as a centred block: number, Now serving, task, time and tag. Served rows are ordered last. On a phone the ticket shrinks and queue rows show only the tick, task, time and delete.

## Shapes

The ticket has a zigzag torn bottom edge. The display is a box with an 8px bezel. Ticks are circles.

## Components

- **Ticket:** date, name, the letter A with the open count, and a barcode that fills as progress.
- **Now serving:** number A0 plus row, glowing, with a 44px round tick.
- **Queue row:** tick, number, task, time, tag, delete, split by faint rules.
- **Served row:** green tick, grey and struck through.
- **Dispenser:** red block with a field and a pill button reading Press: Add.

## Do's and Don'ts

- Do show only one task large.
- Do move finished tasks to the end of the queue.
- Don't put LED colour on the paper ticket.
- Don't give queue rows their own cards.
