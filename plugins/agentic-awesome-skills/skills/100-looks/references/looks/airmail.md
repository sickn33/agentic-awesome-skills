---
version: alpha
name: Airmail
description: A to-do list laid out as the front of an airmail envelope, with a red and blue striped border, a stamp that counts, a postmark that dates and hand-written address lines.
colors:
  primary: "#1b2c66"
  secondary: "#c41f2e"
  tertiary: "#1d3f94"
  neutral: "#f2f5fa"
  surface: "#f2f5fa"
  on-surface: "#1b2c66"
  muted: "#55618a"
  stamp-paper: "#fffdf4"
  postmark: "#2b2d3f"
  handstamp: "#6a2d86"
  tag-green: "#1f6b45"
  rule: "#aebcd6"
  desk: "#27313f"
  on-accent: "#ffffff"
typography:
  label-title:
    fontFamily: Barlow Condensed
    fontSize: 36px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.14em
  stamp-figure:
    fontFamily: Barlow Condensed
    fontSize: 84px
    fontWeight: 700
    lineHeight: 0.92
  address-line:
    fontFamily: Patrick Hand
    fontSize: 28px
    fontWeight: 400
    lineHeight: 1.05
  input:
    fontFamily: Patrick Hand
    fontSize: 26px
    fontWeight: 400
    lineHeight: 1.2
  print-label:
    fontFamily: Barlow Condensed
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.16em
  print-small:
    fontFamily: Barlow Condensed
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.16em
rounded:
  none: 0px
  full: 9999px
spacing:
  xs: 4px
  sm: 10px
  md: 28px
  lg: 44px
  border-stripe: 18px
  row: 50px
  side-column: 230px
components:
  envelope:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    padding: "{spacing.lg}"
    rounded: "{rounded.none}"
  airmail-label:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label-title}"
    padding: 10px
  stamp:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-accent}"
    typography: "{typography.stamp-figure}"
    width: 160px
  stamp-edge:
    backgroundColor: "{colors.stamp-paper}"
    textColor: "{colors.postmark}"
  address-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.address-line}"
    height: "{spacing.row}"
  address-row-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  checkbox:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    size: 26px
  checkbox-checked:
    backgroundColor: "{colors.postmark}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.full}"
  filter-box:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.secondary}"
    typography: "{typography.print-label}"
    height: 42px
  filter-box-pressed:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-accent}"
  input-line:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.input}"
    height: 44px
  handstamp-button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.handstamp}"
    typography: "{typography.print-label}"
  tag-green:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.tag-green}"
    typography: "{typography.print-small}"
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.neutral}"
  address-rule:
    backgroundColor: "{colors.rule}"
    height: 2px
---

## Overview

This look follows the front of an airmail envelope. The whole app is one wide, landscape envelope lying on a dark desk. Nothing is a card or a panel: every part sits where it would sit on a real envelope. The blue airmail label top left is the title. The stamp top right is the counter. The round postmark next to it carries the date, and its wavy cancel lines grow across the stamp as tasks get done. The tasks are the address, written by hand, right of centre. The feeling is light, personal and a little official.

## Colors

Three inks on thin, cool paper.

- **Paper (#f2f5fa):** the envelope. Cool and almost white, like lightweight airmail paper.
- **Ink blue (#1b2c66):** the handwriting and the checkbox rings.
- **Signal red (#c41f2e):** one stripe of the border, the stamp, the printed labels, the filter boxes and the strike through a done line.
- **Label blue (#1d3f94):** the other stripe of the border and the airmail label.
- **Postmark black (#2b2d3f):** the date circle, the cancel lines and a done checkbox.
- **Hand-stamp violet (#6a2d86):** only the "Clear done" rubber stamp and one tag.
- **Muted (#55618a):** done text, row numbers and the small print.
- **Desk (#27313f):** the dark surface behind the envelope.

## Typography

Two voices: print and hand. **Barlow Condensed** bold, upper case and widely spaced, is everything the post office printed or stamped: the label, the stamp figure, the postmark, tags, buttons. **Patrick Hand** is everything the sender wrote: the task text and the input. Handwriting is large (28px) so that it reads as an address and not as body text. Never set handwriting in upper case and never set print in lower case.

## Layout

A four-column grid on a landscape envelope, about 1060px wide: a 230px left column, a free column, the postmark column and the stamp column. The first row holds the label (left), the postmark with cancel lines and the stamp (right). The address block starts under the postmark and takes the three right columns. Each address line starts 10px further right than the line above it, the way a hand-written address steps. The left column stays mostly empty, with one tilted hand stamp in the middle and three code boxes at the bottom. The blank line for a new task sits under the address. The border stripe is 18px and runs at 45 degrees in the order red, paper, blue, paper. On a phone the label and postmark stack on the left of the stamp, and each row puts its time and tag on a second small line.

## Shapes

Square corners everywhere except two circles: the postmark and the checkbox. The stamp has a perforated edge made of half circles of paper colour. Printed things are slightly tilted (label minus 3 degrees, stamp 2 degrees, postmark minus 9, hand stamp minus 7); written things are straight. There are no shadows inside the envelope; only the envelope itself casts one on the desk.

## Components

- **Airmail label (title):** white condensed capitals on label blue, with a white inner keyline and a small paper plane.
- **Stamp (counter):** red engraved panel inside a perforated cream edge. The open count is the denomination, 84px. "Open of 7" is the small line under it.
- **Postmark (date):** a double ring, 106px, with the date between two rules.
- **Cancel lines (progress meter):** five wavy lines that start at the postmark and run onto the stamp. Pale lines show the full length, dark lines cover the done share.
- **Address row (task):** ring checkbox, small number, hand-written text, red time, tag drawn as a small tilted rubber stamp, delete cross. A dotted rule under each row.
- **Done row:** the ring fills postmark black with a white tick and gets a second ring; the text turns muted with a thin red pencil strike.
- **New line (add form):** a solid ink underline to write on, a small red printed caption, and a red outlined "Add" box.
- **Code boxes (filters):** three equal red outlined boxes. The pressed one is solid red with white text.
- **Hand stamp (clear):** violet double border, tilted.

## Do's and Don'ts

- Do keep the striped border as the only frame; no other borders around groups.
- Do keep the left column nearly empty. An envelope is mostly blank paper.
- Do make the count the largest figure on the page, inside the stamp.
- Don't put handwriting in the label, stamp or buttons.
- Don't add cards, rounded panels or drop shadows inside the envelope.
- Don't use red for body text; it is for print, stamps and strikes only.
- Do keep a 3px red focus ring with a 3px gap on every control.
