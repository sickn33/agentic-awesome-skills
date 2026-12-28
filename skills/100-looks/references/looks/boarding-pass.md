---
version: alpha
name: Boarding Pass
description: An airline boarding pass with a tear-off stub. The title is printed as two airport codes joined by a flight line, every value sits under a tiny field label, done items get an inked gate stamp, and the stub holds the count, a barcode and the form.
colors:
  primary: "#0D5C66"
  on-primary: "#FFFFFF"
  surface: "#FBFAF6"
  on-surface: "#15202D"
  muted: "#56616E"
  accent: "#F2A900"
  stamp: "#3B3AA6"
  rule: "#B9C0C6"
  desk: "#16232B"
typography:
  headline-display:
    fontFamily: B612
    fontSize: 104px
    fontWeight: 700
    lineHeight: 0.9
    letterSpacing: 0.02em
  count-lg:
    fontFamily: B612 Mono
    fontSize: 100px
    fontWeight: 700
    lineHeight: 0.78
    letterSpacing: -0.04em
  body-md:
    fontFamily: B612
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1.25
  data-md:
    fontFamily: B612 Mono
    fontSize: 19px
    fontWeight: 700
    lineHeight: 1
  label-md:
    fontFamily: B612 Mono
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.08em
  field-label:
    fontFamily: B612
    fontSize: 9px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0.18em
  small-print:
    fontFamily: B612
    fontSize: 11px
    fontWeight: 400
    lineHeight: 1.4
rounded:
  sm: 4px
  md: 8px
  pass: 20px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  edge: 36px
  band: 56px
  stub: 312px
  row: 54px
  notch: 28px
components:
  pass:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.pass}"
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.on-primary}"
  band:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    height: "{spacing.band}"
  day-chip:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.sm}"
  title:
    textColor: "{colors.on-surface}"
    typography: "{typography.headline-display}"
  row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    height: "{spacing.row}"
  row-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  row-divider:
    backgroundColor: "{colors.rule}"
    height: 1px
  field-label:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.field-label}"
  stamp:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.stamp}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
  checkbox:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    size: 32px
    rounded: "{rounded.full}"
  filter-box:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    height: 44px
  filter-box-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    height: 44px
  button-primary-hover:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.on-primary}"
---

## Overview

This look follows a real object: a paper airline boarding pass, with no airline on it. It is one wide rounded card lying on a dark counter, split by a perforation into a main part and a stub. A boarding pass is a form: every value has a tiny grey label above it and the values themselves are bold. The feeling is clear, technical and slightly exciting, like standing at a gate.

## Colors

- **Primary (#0D5C66):** deep teal. The band across the top, the flight line and plane, the pressed filter and the main button.
- **Surface (#FBFAF6):** warm white card with a very faint diagonal security print.
- **On-surface (#15202D):** near-black ink for every value.
- **Muted (#56616E):** field labels, sequence numbers and anything already boarded.
- **Accent (#F2A900):** amber, used only for the thin line under the band and the weekday chip.
- **Stamp (#3B3AA6):** violet stamp-pad ink, used only for done marks.
- **Rule (#B9C0C6):** dashed row dividers and the unprinted bars of the barcode.
- **Desk (#16232B):** the dark counter, also seen through the two notches of the perforation.

## Typography

**B612** and **B612 Mono**, a family drawn for aircraft cockpit displays. B612 Bold in capitals sets the title at 104px and the task text at 17px. B612 Mono Bold sets every piece of data: times, zones, the count, the button words. Field labels are B612 Regular at 9px, capitals, tracked 0.18em, in the muted colour. Never make a label larger than its value.

## Layout

The pass is at most 1128px wide. A 56px teal band with a 5px amber line runs across the top of both parts. A dashed vertical perforation sits 312px from the right edge, with a 28px half-round notch cut out at each end.

The main part holds the title as two codes with a dashed flight line and a plane between them, the three filter boxes beside it, and then the itinerary: one row per item with the columns done, sequence, task, time, zone and delete. Column labels are printed once above the first row. Rows are 54px high and divided by dashed hairlines.

The stub holds the count as a 100px numeral with "open of 7" beside it, the barcode, the form and the small print. On a phone the stub moves under the main part and the perforation turns horizontal, with the notches on the left and right edges.

## Elevation & Depth

The pass is one flat sheet with a single wide soft shadow on the counter. Nothing inside it is raised. Depth comes only from the notches, which show the counter through the card.

## Shapes

The pass has 20px corners. Boxes on it (filters, buttons) have 8px corners, tags and stamps 4px. The done mark and the notches are circles.

## Components

- **Title:** two words treated as origin and destination, joined by a dashed line with a small plane in the middle.
- **Filter boxes:** outlined 44px boxes with a 9px "Show" label inside the top left and the value in mono capitals. The pressed one is solid teal.
- **Row:** dotted 32px ring, sequence number with leading zeros in muted mono, task in bold, time in bold mono, zone in an outlined tag.
- **Done row:** the ring becomes a double violet ring with a tick, rotated 14 degrees, a rotated "BOARDED" stamp is inked before the time, and the row's text turns muted. No strike-through.
- **Barcode (progress):** a full-width strip of pale bars between two ink rules. The same bars are printed in ink from the left for the share that is done.
- **Form:** a field label, an underlined mono input with no box, and a full-width teal button with an arrow.
- **Small print:** an outlined "Clear done" box and one line of 11px text.

## Do's and Don'ts

- Do keep the perforation and its two notches; without them it is just a card.
- Do put a tiny label above every value and print the label once per column.
- Do mark done with a stamp in the stamp colour, slightly rotated.
- Do put the summary and the main action on the stub.
- Don't name an airline, draw a logo or invent a flight number.
- Don't use amber for buttons or text; it is a trim colour.
- Don't strike through done rows; a boarded passenger is stamped, not crossed out.
