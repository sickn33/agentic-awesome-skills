---
version: alpha
name: Postcard
description: A to-do list laid out as the back of a picture postcard, split by a centre line into a hand-written message half and a ruled address half with a stamp box.
colors:
  primary: "#2c5846"
  secondary: "#2a2622"
  tertiary: "#ad2a1c"
  neutral: "#f3ead4"
  surface: "#f3ead4"
  on-surface: "#2a2622"
  muted: "#665d52"
  focus: "#2a4a8a"
  table: "#4b3527"
typography:
  card-heading:
    fontFamily: Old Standard TT
    fontSize: 46px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.36em
  stamp-figure:
    fontFamily: Old Standard TT
    fontSize: 78px
    fontWeight: 700
    lineHeight: 0.9
  message:
    fontFamily: Caveat
    fontSize: 28px
    fontWeight: 500
    lineHeight: 1.05
  message-small:
    fontFamily: Caveat
    fontSize: 23px
    fontWeight: 500
    lineHeight: 1.05
  print-caption:
    fontFamily: Old Standard TT
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.22em
  print-note:
    fontFamily: Old Standard TT
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.2
rounded:
  none: 0px
  card: 5px
spacing:
  xs: 6px
  sm: 10px
  md: 30px
  lg: 44px
  centre-gap: 52px
  address-line: 84px
  row: 48px
components:
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.card}"
    padding: "{spacing.lg}"
  card-heading:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.card-heading}"
  stamp-box:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.stamp-figure}"
    width: 136px
    height: 164px
  message-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.secondary}"
    typography: "{typography.message}"
    height: "{spacing.row}"
  message-row-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.message}"
  checkbox:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.secondary}"
    size: 21px
  checkbox-tick:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.tertiary}"
  filter-word:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.print-caption}"
    height: 36px
  address-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.secondary}"
    typography: "{typography.message}"
    height: 40px
  print-button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.print-caption}"
    rounded: "{rounded.none}"
    height: 32px
  print-button-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.neutral}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    size: 3px
  table:
    backgroundColor: "{colors.table}"
    textColor: "{colors.neutral}"
---

## Overview

This look follows the back of a picture postcard: the side you write on. One landscape card of cream board lies on a wooden table. A printed heading runs across the top, a thin centre line splits the card, and a dashed stamp box sits in the top right corner. The left half is the message, so the tasks are written there by hand with no rules under them. The right half is the address, so it is nearly empty: three long printed lines low on the card, each carrying one control. Quiet, old, printed in one ink.

## Colors

One printing ink, one pencil, one red pencil.

- **Card (#f3ead4):** cream board with a faint darker edge.
- **Printing green (#2c5846):** everything the printer did: heading, centre line, stamp box, address lines, captions and buttons.
- **Pencil (#2a2622):** everything written by hand: tasks, checkboxes, the meter stroke.
- **Red pencil (#ad2a1c):** used twice only: the tick on a done task and the ring around the pressed filter.
- **Muted (#665d52):** done text, times, numbers and the footnote.
- **Table (#4b3527):** dark wood behind the card.

## Typography

**Old Standard TT** is the printer: small capitals with very wide spacing for captions (0.22em) and for the heading (0.36em), and a heavy 78px figure in the stamp box. **Caveat** is the writer: 28px for tasks and for the input, 23px for times and tags. Printed words are always upper case and green; written words are always lower case and pencil.

## Layout

A three-column grid: message half, a 52px centre gap, address half, both halves equal. The heading spans the full width with double rules on each side and stops under the stamp box. The date is set sideways up the centre line, like a printer's credit, with the line continuing above and below it. The message half holds the filters as a printed caption and then the tasks, one per line, with a slight alternating tilt of half a degree. The address half is empty at the top apart from the stamp box, then three ruled lines 84px apart, bottom-aligned with the last task: the add line, the meter line and the footer line. On a phone the card turns portrait: heading, date beside the stamp box, the three address lines, then the message.

## Shapes

Square printed boxes with thin 1.5px lines. The stamp box is a dashed outer line with a solid inner line. Hand-drawn things are slightly irregular: the checkbox has four different corner radii and a small tilt, the filter ring is an uneven ellipse, tags sit on a wavy underline. The card has a 5px corner and the only shadow.

## Components

- **Heading (title):** wide-spaced green capitals between two double rules.
- **Stamp box (counter):** the open count as a large figure, "open of 7" in small capitals under it.
- **Centre line (date):** vertical text between two line segments.
- **Message row (task):** drawn pencil box, number with a full stop, task text, time, tag with a wavy underline whose colour depends on the tag, a small pencil cross to delete.
- **Done row:** an oversized red tick that leaves the box, text in muted pencil with a pencil strike.
- **Filter words:** printed captions; the pressed one is ringed in red pencil and tilted 3 degrees.
- **Add line:** small printed caption, a hand-written field with no box, a printed outlined button; the address rule is the field's underline.
- **Meter line:** an address rule with one printed tick per task and a thick pencil stroke drawn along it for the done share.
- **Printed button:** green outline, fills green on hover.

## Do's and Don'ts

- Do keep the top of the address half empty. The blank space is what makes it a postcard.
- Do keep the centre line and the stamp box; without them it is only a list on cream.
- Do use red pencil only for the tick and the filter ring.
- Don't rule the message rows or put them in boxes.
- Don't print anything in the handwriting face or write anything in the serif face.
- Don't add a second printing colour.
- Do keep a 3px blue focus ring with a 3px gap on every control.
