---
version: alpha
name: Admit One
description: A roll of admit-one cinema tickets. Items stay joined in strips with a dashed perforation and two round notches at every joint, the strip unwinds from a coil beside the title, and a done item is torn across with a jagged gap.
colors:
  primary: "#1C1410"
  on-primary: "#F3C53D"
  stock-yellow: "#F3C53D"
  stock-red: "#EE6A4C"
  stock-cream: "#F6E7C1"
  stock-used: "#D9B44A"
  torn-ink: "#4A3A10"
  placeholder: "#6A5A3C"
  curtain: "#2B0A10"
  focus: "#FFFFFF"
typography:
  headline-display:
    fontFamily: Alfa Slab One
    fontSize: 112px
    fontWeight: 400
    lineHeight: 0.86
    letterSpacing: 0.01em
  count-lg:
    fontFamily: Alfa Slab One
    fontSize: 92px
    fontWeight: 400
    lineHeight: 0.8
  ticket-text:
    fontFamily: Alfa Slab One
    fontSize: 19px
    fontWeight: 400
    lineHeight: 1.14
  button-lg:
    fontFamily: Alfa Slab One
    fontSize: 24px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0.04em
  label-md:
    fontFamily: Roboto Condensed
    fontSize: 15px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.12em
  label-sm:
    fontFamily: Roboto Condensed
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.24em
rounded:
  frame: 3px
  notch: 9px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  strip-gap: 22px
  frame-inset: 8px
  ticket-height: 168px
  coil: 226px
  columns: 3
components:
  curtain:
    backgroundColor: "{colors.curtain}"
    textColor: "{colors.stock-cream}"
  head-ticket:
    backgroundColor: "{colors.stock-red}"
    textColor: "{colors.primary}"
    typography: "{typography.headline-display}"
    height: 196px
  ticket:
    backgroundColor: "{colors.stock-yellow}"
    textColor: "{colors.primary}"
    typography: "{typography.ticket-text}"
    height: "{spacing.ticket-height}"
  ticket-done:
    backgroundColor: "{colors.stock-used}"
    textColor: "{colors.torn-ink}"
  blank-ticket:
    backgroundColor: "{colors.stock-cream}"
    textColor: "{colors.primary}"
    height: 92px
  blank-ticket-placeholder:
    backgroundColor: "{colors.stock-cream}"
    textColor: "{colors.placeholder}"
  time-pill:
    textColor: "{colors.primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
  filter-ticket:
    backgroundColor: "{colors.stock-yellow}"
    textColor: "{colors.primary}"
    size: 92px
  filter-ticket-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  checkbox-checked:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    size: 28px
    rounded: "{rounded.full}"
  focus-ring:
    backgroundColor: "{colors.curtain}"
    textColor: "{colors.focus}"
---

## Overview

This look follows a real object: the roll of numbered "admit one" tickets kept in a cinema or fairground booth. The tickets are cheap, loud and cheerful: fat slab letters in black on bright coloured stock, a double frame, stars, a number up the side. The key idea is that tickets are **not separate cards**. They stay joined in strips, exactly as they come off the roll, and each joint has a dashed perforation with a round notch at the top and the bottom.

## Colors

- **Primary (#1C1410):** black ink for all printing.
- **Stock yellow (#F3C53D):** the roll the items are printed on.
- **Stock red (#EE6A4C):** a second roll, used only for the head strip with the title and the coil.
- **Stock cream (#F6E7C1):** unprinted stock for the entry form and the footer button, and for text on the curtain.
- **Stock used (#D9B44A) and torn ink (#4A3A10):** a duller yellow and a browner ink for a ticket that has been torn.
- **Curtain (#2B0A10):** dark red velvet with faint vertical folds behind everything. It shows through the notches and the tears.

## Typography

**Alfa Slab One** in capitals for everything that shouts: the title at 112px, the count, the item text at 19px and the button words. **Roboto Condensed** 700 in tracked capitals (0.12 to 0.24em) for the fine print: the kind line with a star on each side, the serial number and the time. Text on a ticket is always centred.

## Layout

A head strip runs across the top: a coil 226px across overlaps its left end and stands a little above it, then comes the title, then a perforation, then a count ticket. Under it is one row with the blank ticket (form) on the left and a strip of three small square tickets (filters) on the right.

The items are laid out as strips three tickets across on a desktop, two on a tablet. There is no horizontal gap inside a strip and 22px between strips. On a phone the strip turns: one ticket per row, joined top to bottom with no gap, so the notches fall on the left and right edges.

Inside a ticket: the serial number reads up the left side, the kind line is at the top, the text sits in the middle on up to three lines, the time is in an outlined pill at the bottom, and a narrow right end holds the tear mark and the delete cross.

## Elevation & Depth

Strips lie flat on the curtain with one short, soft drop shadow. The coil has a deeper shadow and a shaded lower right side so it reads as a solid roll.

## Shapes

Tickets are rectangles with a 9px quarter-circle bitten out of every corner, which makes a full round notch wherever two tickets meet. Draw this with four corner radial gradients so the curtain really shows through. Each ticket has a double frame: a 2px line and a 1px line inside it, inset 8px. The only pills are the time and the round tear mark.

## Components

- **Coil:** a circle of fine concentric rings in two reds with a cardboard core and a dark hole.
- **Head strip:** date line with stars, the title, and the count ticket with a big numeral and a row of tiny ticket outlines, one for each item, inked in with a tick as items are done.
- **Ticket (list item):** as described under Layout.
- **Done ticket:** a zigzag gap in the curtain colour runs from top to bottom just before the right end, as if the ticket was torn there. The stock dulls, the ink turns brown, the text is struck through, and the tear mark becomes a solid black disc with a yellow star.
- **Blank ticket (add form):** cream ticket with a small label, a slab input on a dotted line, and an "Add" end section behind a perforation.
- **Filter tickets:** three joined 92px squares with the word and a small "show" under it. The pressed one is black with yellow type.

## Do's and Don'ts

- Do keep tickets joined in strips, with a perforation and notches at every joint.
- Do show the coil once, overlapping the head strip.
- Do mark done by tearing the ticket, not by ticking a square box.
- Do centre every line of text on a ticket.
- Don't separate tickets into cards with gaps on all sides.
- Don't print "admit one" or any venue name; the object is the reference, not the wording.
- Don't use more than two stock colours in one view, besides the cream blank.
