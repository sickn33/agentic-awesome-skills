---
version: alpha
name: Cassette J-Card
description: A to-do app as the unfolded paper insert of a cassette. A front flap, a sideways spine and a ruled back with side A and side B track lists.
colors:
  primary: "#1c2a6b"
  card: "#f6f1e3"
  black: "#1d1b19"
  muted: "#55525f"
  orange: "#b8401a"
  yellow: "#e9a21f"
  teal: "#17726a"
  shelf: "#35302c"
typography:
  title:
    fontFamily: Nanum Pen Script
    fontSize: 128px
    fontWeight: 400
    lineHeight: 0.85
  track:
    fontFamily: Nanum Pen Script
    fontSize: 30px
    fontWeight: 400
    lineHeight: 0.95
  side:
    fontFamily: Work Sans
    fontSize: 15px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.3em
  spine:
    fontFamily: Work Sans
    fontSize: 20px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.22em
  print:
    fontFamily: Work Sans
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0.14em
rounded:
  none: 0px
  window: 14px
spacing:
  sm: 8px
  md: 16px
  lg: 28px
  flap: 330px
  spine: 66px
  line: 46px
components:
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.primary}"
    typography: "{typography.track}"
  card-print:
    backgroundColor: "{colors.card}"
    textColor: "{colors.black}"
    typography: "{typography.print}"
  card-muted:
    backgroundColor: "{colors.card}"
    textColor: "{colors.muted}"
    typography: "{typography.track}"
  spine:
    backgroundColor: "{colors.black}"
    textColor: "{colors.card}"
    typography: "{typography.spine}"
    width: "{spacing.spine}"
  add-button:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.card}"
    typography: "{typography.print}"
    height: 34px
  filter-pressed:
    backgroundColor: "{colors.black}"
    textColor: "{colors.card}"
    typography: "{typography.print}"
    height: 30px
  side-a-rule:
    backgroundColor: "{colors.orange}"
  tape-counter:
    backgroundColor: "{colors.yellow}"
  side-b-rule:
    backgroundColor: "{colors.teal}"
  shelf:
    backgroundColor: "{colors.shelf}"
    textColor: "{colors.card}"
---

## Overview

A J-card folds into a cassette case: a front panel, a narrow spine, and a back with ruled lines where someone writes the tracks by hand. Unfolded, those three panels make the layout. Tasks are tracks, split into two sides.

## Colors

Cream card `#f6f1e3`, blue pen `#1c2a6b`, black print, and the orange, yellow and teal stripes of blank tape stationery on a dark shelf.

## Typography

**Nanum Pen Script** for what was written by hand: title, date and tracks. **Work Sans** bold capitals for what was printed.

## Layout

Columns `330px`, `66px` and the rest. The front holds date, title, count, stripes and the cassette window. The spine reads top to bottom. The back holds filters, tracks on 46px lines, blank lines, then the entry line and clear. Under 860px the panels stack and the spine becomes a band.

## Shapes

Flat paper, dashed fold lines, one rounded tape window with two round reels.

## Components

- **Meter:** two reels; tape leaves the left one and collects on the right as tasks are done, with a counter bar under them.
- **Tracks:** box, A1 to A4 then B1 onward, name, time, tag in brackets.
- **Done row:** highlighter pen behind and a line through.
- **Checkbox:** a printed square with an orange tick.

## Do's and Don'ts

- Do start side B at the fifth track.
- Do keep blank ruled lines.
- Don't use a real tape maker's stripes or name.
- Don't make the panels float as separate cards.
