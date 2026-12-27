---
version: alpha
name: Guest Check
description: A narrow green diner guest check from a carbon-copy pad, printed in one green ink, numbered in red and filled in by blue ballpoint.
colors:
  primary: "#23603F"
  on-primary: "#FFFFFF"
  secondary: "#1A2C9C"
  tertiary: "#B8241B"
  neutral: "#E6F0DC"
  pen-faded: "#4A5586"
  line: "#8FB79B"
  binding: "#7D2A22"
  copy-pink: "#F3CFD6"
  copy-yellow: "#FBF1B8"
  counter: "#CFC6B4"
  focus: "#000000"
typography:
  masthead:
    fontFamily: Barlow Condensed
    fontSize: 44px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.2em
  field-label:
    fontFamily: Barlow Condensed
    fontSize: 11px
    fontWeight: 500
    lineHeight: 1
    letterSpacing: 0.14em
  button-label:
    fontFamily: Barlow Condensed
    fontSize: 15px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.16em
  pen-item:
    fontFamily: Covered By Your Grace
    fontSize: 24px
    fontWeight: 400
    lineHeight: 1
  pen-figure:
    fontFamily: Covered By Your Grace
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1
  serial:
    fontFamily: Georgia
    fontSize: 25px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.06em
rounded:
  none: 0px
  slip: 2px
  punch: 7px
spacing:
  slip-width: 468px
  slip-padding: 16px
  row: 36px
  quantity-column: 34px
  amount-column: 62px
  gap: 8px
components:
  slip:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
    rounded: "{rounded.slip}"
    width: "{spacing.slip-width}"
    padding: "{spacing.slip-padding}"
  pad-binding:
    backgroundColor: "{colors.binding}"
    height: 12px
  carbon-copy-pink:
    backgroundColor: "{colors.copy-pink}"
  carbon-copy-yellow:
    backgroundColor: "{colors.copy-yellow}"
  counter-top:
    backgroundColor: "{colors.counter}"
  masthead:
    textColor: "{colors.primary}"
    typography: "{typography.masthead}"
  serial-number:
    textColor: "{colors.tertiary}"
    typography: "{typography.serial}"
  field-box:
    textColor: "{colors.primary}"
    typography: "{typography.field-label}"
    rounded: "{rounded.none}"
  field-entry:
    textColor: "{colors.secondary}"
    typography: "{typography.pen-figure}"
  table-head:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-label}"
  table-row:
    textColor: "{colors.secondary}"
    typography: "{typography.pen-item}"
    height: "{spacing.row}"
  table-row-done:
    textColor: "{colors.pen-faded}"
    typography: "{typography.pen-item}"
  row-rule:
    backgroundColor: "{colors.line}"
    height: 1px
  quantity-box:
    textColor: "{colors.secondary}"
    rounded: "{rounded.none}"
    size: 18px
  option-box:
    textColor: "{colors.primary}"
    typography: "{typography.button-label}"
    height: 28px
  button-add:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-label}"
    rounded: "{rounded.none}"
    height: 32px
  button-clear:
    textColor: "{colors.primary}"
    typography: "{typography.button-label}"
    rounded: "{rounded.none}"
    height: 30px
  perforation-notch:
    backgroundColor: "{colors.counter}"
    rounded: "{rounded.punch}"
    size: 14px
  focus-ring:
    backgroundColor: "{colors.focus}"
    width: 3px
---

## Overview

This look follows a real object: the guest check a diner server tears off a carbon-copy pad. It is a narrow slip of pale green paper, glued at the top, with pink and yellow copies under it. The form is printed in one green ink, the check number is stamped in red, and everything else is quick blue ballpoint. The slip lies on a speckled counter top.

The feeling is fast, cheap and exact. A form does the layout, a person fills it in.

## Colors

- **Primary (#23603F):** the form's single print ink. Rules, boxes, labels, the table head (with white **on-primary** text) and both printed buttons.
- **Secondary (#1A2C9C):** blue ballpoint. Every value a person wrote: date, counts, items, amounts, crosses and ticks.
- **Tertiary (#B8241B):** the red numbering stamp, the double rule before the amount column and the delete hover. Never for text a person wrote.
- **Neutral (#E6F0DC):** the green slip paper.
- **Pen-faded (#4A5586):** ballpoint on a line that is done.
- **Line (#8FB79B):** light rules between rows.
- **Binding (#7D2A22), copy-pink (#F3CFD6), copy-yellow (#FBF1B8):** the gummed pad edge and the two copies peeking out lower right.
- **Counter (#CFC6B4):** the laminate behind the slip, also used for the punched half circles at the perforation. **Focus (#000000):** the focus ring.

## Typography

**Barlow Condensed** is the printed form: bold 44px capitals spaced 0.2em for the masthead, 11px spaced capitals for field labels, bold 15px spaced capitals for buttons and the table head. **Covered By Your Grace** is the ballpoint: 24px for items, 32px for figures in boxes. **Georgia bold** in red is used only for the serial number. Print is always upper case. Pen is always mixed case.

## Layout

A single column 468px wide at most, centred, with 16px side padding. From the top: gummed binding strip, masthead with the red number at its right, a full-width date box, two half-width boxes for "open" and "of", a write-in line with the Add button, three printed option boxes, then the table.

The table is the heart. It has a solid green head bar and rows 36px high. Each row is split by vertical rules into a tiny printed line number, a 34px quantity column holding the tick box, the item, a slashed tag, a 62px amount column behind a red double rule, and a delete cell. Under the table sits the total line: one printed box per task. A dashed perforation with a punched half circle at each end separates the stub, which holds Clear done, the note and the red number again.

Under 480px the tag drops under the item and the rest stays as it is.

## Elevation & Depth

The slip is flat paper. Depth comes only from the two copies offset down and right as hard-edged colour layers, and one soft shadow under the whole pad.

## Shapes

Everything is square: 0px corners on boxes, buttons and the table. The only curves are the pen marks and the two 14px half circles punched at the perforation.

## Components

- **Field box:** 1.5px green border, 11px label in the top left corner, pen value below it.
- **Quantity box (checkbox):** an 18px printed square in a full-height 34px cell. Checked, a ballpoint tick overshoots the box up and to the right.
- **Row done:** item and amount struck through with a 2px pen line and faded.
- **Option boxes (filters):** a 16px printed square and a bold spaced label. The pressed one is crossed with a pen X.
- **Total line (progress):** one empty box per task in a row, with a pen X in one box for each task done, filling from the left.
- **Add button:** solid green block, white spaced capitals. **Clear done:** outlined green box that fills on hover.
- **Serial number:** red serif figures with a small "No" in front at the top, figures alone on the stub.

## Do's and Don'ts

- Do keep the slip narrow, even on a wide screen. Width is what makes it a check.
- Do print in green capitals and write in blue mixed case, and never swap them.
- Do draw every divider as a rule. Rows have no gaps, cards or shadows.
- Do put times in the amount column, right aligned behind the red double rule.
- Don't round any corner.
- Don't use red for anything but the stamp, the amount rule and the delete hover.
