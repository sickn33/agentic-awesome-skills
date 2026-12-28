---
version: alpha
name: Stamp Sheet
description: A to-do list laid out as a perforated sheet of postage stamps, one stamp per task in a grid, with cancelled stamps for done tasks and a blank stamp for adding one.
colors:
  primary: "#1c1a20"
  secondary: "#a32638"
  tertiary: "#24508f"
  neutral: "#f6f1e2"
  surface: "#f6f1e2"
  on-surface: "#1c1a20"
  muted: "#5a5650"
  desk: "#2c2933"
  on-stamp: "#ffffff"
  stamp-home: "#2f6b4a"
  stamp-family: "#a32638"
  stamp-town: "#24508f"
  stamp-fun: "#a8501a"
  stamp-new: "#5b3a87"
typography:
  sheet-title:
    fontFamily: Cinzel
    fontSize: 60px
    fontWeight: 900
    lineHeight: 1
    letterSpacing: 0.16em
  face-value:
    fontFamily: Cinzel
    fontSize: 38px
    fontWeight: 900
    lineHeight: 1
  sheet-value:
    fontFamily: Cinzel
    fontSize: 50px
    fontWeight: 900
    lineHeight: 1
  inscription:
    fontFamily: Cinzel
    fontSize: 11px
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: 0.2em
  stamp-time:
    fontFamily: Cinzel
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.14em
  stamp-caption:
    fontFamily: EB Garamond
    fontSize: 21px
    fontWeight: 500
    lineHeight: 1.12
  input:
    fontFamily: EB Garamond
    fontSize: 20px
    fontWeight: 500
    lineHeight: 1
rounded:
  none: 0px
  cartouche: 3px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 20px
  lg: 38px
  perforation-pitch: 12px
  stamp-inset: 13px
  stamp-height: 240px
  columns: 4
  columns-phone: 2
components:
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    padding: "{spacing.lg}"
  sheet-title:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.sheet-title}"
  sheet-value:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.secondary}"
    typography: "{typography.sheet-value}"
  stamp-home:
    backgroundColor: "{colors.stamp-home}"
    textColor: "{colors.on-stamp}"
    typography: "{typography.face-value}"
    height: "{spacing.stamp-height}"
  stamp-family:
    backgroundColor: "{colors.stamp-family}"
    textColor: "{colors.on-stamp}"
  stamp-town:
    backgroundColor: "{colors.stamp-town}"
    textColor: "{colors.on-stamp}"
  stamp-fun:
    backgroundColor: "{colors.stamp-fun}"
    textColor: "{colors.on-stamp}"
  stamp-new:
    backgroundColor: "{colors.stamp-new}"
    textColor: "{colors.on-stamp}"
  stamp-cartouche:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.stamp-caption}"
    rounded: "{rounded.cartouche}"
  stamp-cartouche-cancelled:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  cancel-ring:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    size: 20px
  blank-stamp-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.input}"
    height: 44px
  button-solid:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.neutral}"
    typography: "{typography.inscription}"
    height: 36px
  button-solid-hover:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.neutral}"
  coil-filter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.inscription}"
    height: 34px
  coil-filter-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.neutral}"
  perforation:
    backgroundColor: "{colors.desk}"
    size: 7px
  stamp-time:
    textColor: "{colors.on-stamp}"
    typography: "{typography.stamp-time}"
---

## Overview

This look follows a small sheet of postage stamps as it comes from the post office counter: gummed cream paper, a grid of stamps separated by rows of punched holes, and a margin with the printer's inscriptions. The list is not a list. Each task is one stamp in a four-column grid, and the form for a new task is the blank stamp in the last position. Finishing a task cancels its stamp: the ink fades and a round postmark with wavy lines lands across its top corner. Formal, engraved, collectable.

## Colors

- **Gummed paper (#f6f1e2):** the sheet, the cartouche inside each stamp and the blank stamp.
- **Engraver's black (#1c1a20):** title, inscriptions, postmarks, solid buttons.
- **Carmine (#a32638):** the sheet value figure, the filled colour dots, and the family stamp.
- **Stamp inks, one per tag:** home green (#2f6b4a), family carmine (#a32638), town blue (#24508f), fun orange brown (#a8501a), new violet (#5b3a87). Each carries white text at 4.5 to 1 or better.
- **Cancelled:** the stamp field drops to 24 percent of its ink mixed into paper, its text turns black, and the caption turns muted (#5a5650).
- **Desk (#2c2933):** flat dark slate. The perforation holes are this exact colour, so they read as holes.

## Typography

**Cinzel** (700 and 900) is the engraved lettering: the 60px title with 0.16em spacing between two double rules, the face value on each stamp at 38px, and all small inscriptions at 11px with 0.2em spacing, upper case. **EB Garamond** medium is used only inside the cartouche for the task text, 21px, centred, and in italic for the blank stamp's input.

## Layout

The sheet is 1010px wide with a 38px side margin. The top margin holds three things on one line: date inscription with a row of colour dots under it (left), title (centre), sheet value (right). The filters sit centred under the title as a short strip of three joined labels. Then the stamps: a grid of four equal columns with no gap; each cell is 240px tall and draws half holes on all four edges at a 12px pitch, so neighbours form full holes. The add form is a grid cell like any stamp and always comes last. The bottom margin holds the clear button (left) and the note (right). On a phone the grid has two columns and the title moves above the inscriptions.

## Shapes

Stamps are rectangles with a 13px paper border, then a coloured field with a double keyline (ink, white). The cartouche for the text is the one curved shape: an arched top and a flat bottom with 3px corners. Rings are used for the cancel control, the colour dots and the postmark. Buttons and filters are square. No shadows except the sheet on the desk.

## Components

- **Stamp (task):** face value (task number) top left, delete cross top right, cartouche with the task text in the middle, and a bottom line with the cancel ring (20px, in a 32px target), the time and the tag in small capitals. The field has fine horizontal engraving lines.
- **Cancelled stamp (done):** faded field, black lettering, the ring filled, and a postmark drawn over the top right corner at minus 8 degrees, reaching past the stamp edge into the perforations. The postmark never covers the task text.
- **Blank stamp (add):** dashed inner frame, small inscription, centred italic input on a single rule, solid black button across the bottom.
- **Coil filters:** three joined labels with dotted joins; the pressed one is solid black.
- **Colour dots (meter):** one ring per task, filled carmine for each done task.
- **Sheet value (counter):** the open count as a large carmine figure with "open of 7" under it.

## Do's and Don'ts

- Do lay items out as a grid of equal stamps; never as rows.
- Do keep the holes the same colour as the background behind the sheet.
- Do let the tag choose the ink colour of the whole stamp.
- Don't put a postmark over the text of the task.
- Don't add gaps or shadows between stamps; perforations separate them.
- Don't use more than one ink colour inside one stamp.
- Do show focus with a 3px ring in the current text colour.
