---
version: alpha
name: Library Slip
description: A to-do list laid out as a library due-date slip tipped into the back of a book, with inked time stamps and a kraft card pocket.
colors:
  primary: "#47277A"
  secondary: "#17505A"
  tertiary: "#A3231C"
  neutral: "#F5ECD2"
  surface: "#FBF6E6"
  on-surface: "#27211C"
  muted: "#574D3C"
  rule: "#9A8E70"
  flyleaf: "#E4D7B6"
  pastedown: "#D2C098"
  kraft: "#B98D52"
  board: "#33261E"
  on-primary: "#FFF8E6"
typography:
  headline-display:
    fontFamily: Old Standard TT
    fontSize: 46px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.26em
  stamp-lg:
    fontFamily: Cutive
    fontSize: 23px
    fontWeight: 400
    lineHeight: 1
  body-md:
    fontFamily: Old Standard TT
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.2
  label-sm:
    fontFamily: Old Standard TT
    fontSize: 11px
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: 0.18em
  label-stamp:
    fontFamily: Cutive
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0.12em
rounded:
  none: 0px
  stamp: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 20px
  lg: 40px
  row: 66px
  stamp-column: 104px
  slip-width: 440px
  gutter: 88px
components:
  slip:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
    width: "{spacing.slip-width}"
    padding: "{spacing.md}"
    rounded: "{rounded.none}"
  slip-row:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    height: "{spacing.row}"
  time-stamp:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
    typography: "{typography.stamp-lg}"
  time-stamp-alt:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.secondary}"
    typography: "{typography.stamp-lg}"
  return-stamp:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.tertiary}"
    rounded: "{rounded.stamp}"
    size: 30px
  row-caption:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.muted}"
    typography: "{typography.label-sm}"
  checkout-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    padding: 24px
  filter-band:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-stamp}"
    height: 40px
  filter-band-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  page-left:
    backgroundColor: "{colors.flyleaf}"
    textColor: "{colors.on-surface}"
  page-right:
    backgroundColor: "{colors.pastedown}"
    textColor: "{colors.on-surface}"
  pocket:
    backgroundColor: "{colors.kraft}"
    textColor: "{colors.on-surface}"
  book-board:
    backgroundColor: "{colors.board}"
    textColor: "{colors.neutral}"
  ruling:
    backgroundColor: "{colors.rule}"
    textColor: "{colors.on-surface}"
    height: 1px
---

# Library Slip

## Overview

This look follows a real object: the due-date slip glued inside the back cover of a library book, with the kraft card pocket on the facing page. The screen is the open back of the book. The slip is the list, the pocket holds the entry form, and nothing looks like a software card or panel. The mood is quiet, institutional and slightly worn. The eye goes first to the slanted ink stamps, then to the heading, then to the pocket.

## Colors

- **Stamp violet (#47277A):** the main stamp ink. Used for times, the counter figures, the meter ink and the pressed filter.
- **Stamp teal (#17505A):** the second ink pad. Every third stamp uses it, and it is the focus ring colour.
- **Return red (#A3231C):** only for the finished mark, the strike through a finished row and the stamp on the pocket.
- **Slip cream (#F5ECD2):** the slip paper. The checkout card is a lighter cream (#FBF6E6).
- **Flyleaf and pastedown (#E4D7B6, #D2C098):** the two book pages. The pocket is kraft (#B98D52) and the cover board is dark brown (#33261E).
- **Ink (#27211C) and soft ink (#574D3C):** printed text and small captions. Rules are a tan grey (#9A8E70).

## Typography

Two families. **Old Standard TT** is the printer's face: bold spaced capitals for the heading, italic for the written task, tiny spaced capitals for captions. **Cutive** is the rubber stamp: it is used only where ink was pressed on by hand, which is the times, the counter figures, the filter bands and the add stamp. Stamps get a slight text shadow so the ink looks soaked in, and they never sit straight.

## Layout

Two facing pages with a dark gutter between them. The left page carries one narrow slip, 440px wide, that is taller than it is wide. The heading block and the ruled rows are one piece of paper with no gap. Each row is 66px high and has a fixed 104px stamp column on the left, divided from the text by one vertical rule that runs the whole height of the list. The right page carries the pocket at the top, the filter below it and a small boxed notice. On a phone the pages stack: slip first, pocket second.

## Elevation & Depth

Paper on paper. The slip has a soft shadow only at its bottom edge, because it is glued at the top, and one turned corner. The pocket front overlaps the card and has a V notch cut in its top edge. No blurred floating cards.

## Shapes

Everything printed is square cornered. The only round shape is the return stamp, a 30px circle. Stamps are tilted between 1 and 4 degrees, each row differently. Rules are 1px; the heading has a double rule under it.

## Components

- **Time stamp:** the time, 23px Cutive, with a 2px bar above and below, rotated and nudged per row. Three inks rotate through the rows.
- **Return stamp (checkbox):** an empty dashed circle while open. When done it becomes a double red ring with a tick, tilted 14 degrees, and the row's time and text are struck through in red.
- **Meter:** one printed cell per task under the heading, hatched with violet ink from the left.
- **Checkout card (add form):** a ruled card with a red head rule rising out of the pocket. The field is a single ruled line. The submit button is a double-bordered red stamp pressed onto the pocket front.
- **Filter:** three joined bands like the wheels of a date stamp. The pressed band is solid violet with cream type.
- **Notice (footer):** a small double-ruled box, like the printed rules on a pocket.

## Do's and Don'ts

- Do keep the slip narrow and tall; widen the page around it, never the slip.
- Do tilt each stamp a different amount and let it cross the row rules.
- Do use red only for returned items.
- Don't use rounded cards, drop shadows that float, or gradient buttons.
- Don't set stamps in the print face or print in the stamp face.
- Don't fade finished rows below a 4.5 to 1 contrast.
