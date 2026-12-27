---
version: alpha
name: Herbarium Sheet
description: A to-do app mounted like a museum herbarium sheet. A pressed plant runs up the left side, each task is a typewritten slip glued beside it, and the collector's label sits in the bottom right corner.
colors:
  primary: "#4b3a78"
  on-primary: "#fbf8ee"
  secondary: "#9b2a1f"
  on-secondary: "#fbf8ee"
  surface: "#f3eee0"
  slip: "#fbf8ee"
  on-surface: "#2a2622"
  muted: "#5c564b"
  script-ink: "#33284f"
  leaf: "#757543"
  folder: "#56604f"
typography:
  script:
    fontFamily: Cedarville Cursive
    fontSize: 46px
    fontWeight: 400
    lineHeight: 1.25
  typed:
    fontFamily: Special Elite
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.25
  typed-small:
    fontFamily: Special Elite
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.35
  typed-caps:
    fontFamily: Special Elite
    fontSize: 12px
    fontWeight: 400
    letterSpacing: 0.3em
rounded:
  none: 0px
  stamp: 2px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  slip-gap: 9px
components:
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    width: 900px
    padding: 32px
  folder:
    backgroundColor: "{colors.folder}"
  specimen:
    backgroundColor: "{colors.leaf}"
    width: 300px
  label:
    backgroundColor: "{colors.slip}"
    textColor: "{colors.script-ink}"
    typography: "{typography.script}"
    padding: 16px
  slip:
    backgroundColor: "{colors.slip}"
    textColor: "{colors.on-surface}"
    typography: "{typography.typed}"
    height: 44px
  slip-done:
    backgroundColor: "{colors.slip}"
    textColor: "{colors.muted}"
  slip-tag:
    backgroundColor: "{colors.slip}"
    textColor: "{colors.secondary}"
    typography: "{typography.typed-small}"
  stamp-ring:
    backgroundColor: "{colors.slip}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    size: 26px
  stamp-ring-done:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
  add-stamp:
    backgroundColor: "{colors.slip}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    height: 36px
  add-stamp-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  clear-stamp:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.secondary}"
    rounded: "{rounded.stamp}"
    typography: "{typography.typed-caps}"
---

## Overview

This look follows a herbarium sheet: the stiff rag-paper sheet a botanical museum mounts a dried, pressed plant on. Such a sheet has a fixed logic. The specimen takes most of the paper and is held down with small strips of linen tape. The collector's label is always in the bottom right corner. Later notes are typed on small slips and glued wherever there is room, never quite straight. A rubber accession stamp and a scale bar finish it.

The app keeps that order instead of the usual title-then-list order: the plant is on the left, the slips are on the right, and the title, date and count live in the label at the bottom right. Personality: archival, quiet, handmade.

## Colors

- **Surface `#f3eee0`:** the mounting sheet, with three faint brown foxing spots.
- **Slip `#fbf8ee`:** whiter paper for the label and every slip.
- **On-surface `#2a2622`:** black typewriter ribbon. **Muted `#5c564b`:** row numbers, done text, small print.
- **Secondary `#9b2a1f`:** the red half of the ribbon. Used for tags, the pressed filter, the done stamp, the strike line and Clear done.
- **Primary `#4b3a78`:** violet stamp-pad ink for the accession oval, the empty stamp rings, the Add stamp and every focus ring.
- **Script-ink `#33284f`:** the handwritten name and numerals on the label.
- **Leaf `#757543`:** the drab olive of a dried leaf; never a fresh green.
- **Folder `#56604f`:** the grey-green genus folder under the sheet.

## Typography

**Special Elite**, a worn typewriter face, sets everything typed: 16px for task text, 13 to 14px for times, tags and filters, 12px spaced capitals for headings. Spacing is done the typewriter way, with letter-spacing and rows of hyphens, not with weight; there is no bold. **Cedarville Cursive** is the collector's hand and appears only on the label: the name at 46px over a dotted line, and the two count numerals at 30px.

## Layout

One sheet, 900px wide and about 850px tall, centred, with a second sheet edge showing 10px down and right. Inside is a two-column grid: a fixed 300px specimen column and a flexible slip column, 32px apart. The right column stacks the blank slip for a new task, a typed "Show:" line, a typed heading, the slips with a 9px gap, and then the label pushed to the bottom. The footer runs full width under a dashed line. The scale bar is absolutely placed at the bottom of the specimen column.

Slips are not aligned: they rotate between -0.5 and 0.6 degrees and shift 8 to 10px left or right in a three-step rhythm. On a phone the label moves to the top, the specimen column narrows to 64px so the plant runs down the left edge behind the slips, and each slip becomes two lines.

## Shapes

Paper is square-cornered. Depth comes only from a 1 to 2px contact shadow under each slip. Stamps are the round things: 26px double rings for checkboxes, a tilted oval for the accession number, a pill outline for Add. The label has a double border (1.5px line plus a 1px outline 3px outside). Each slip has one translucent tape strip across its top left corner at -32 degrees.

## Components

- **Specimen:** one inline SVG, 220 by 720: a wavy stem, nine lance leaves with midribs, two eight-petal flowers in faded violet, hair roots, and four white tape strips across the stem.
- **Scale bar (meter):** a 268px ruled bar with ten divisions. The done share fills with alternating black blocks, like the checkered scale on an imaged sheet.
- **Slip (row):** stamp ring, "n.1" number, typed text, time, a red "/ tag", and a small x.
- **Done slip:** the ring becomes a solid red stamp with a white tick, turned -12 degrees; the text is struck through with a 2px red line.
- **Label (header):** spaced capitals heading over a rule, the cursive name on a dotted line, the count at right, and "Coll." before the date.
- **Filters:** plain typed words; the pressed one is red, underlined and prefixed with a typed x.

## Do's and Don'ts

- Do keep the label in the bottom right corner on wide screens; that position is the object.
- Do leave the slips slightly crooked and let one overlap the specimen column.
- Do use only typed characters (hyphens, slashes, x) for rules and bullets.
- Don't use bold, icons, or rounded cards.
- Don't brighten the plant; dried specimens are olive and dusty violet.
- Don't put handwriting anywhere except the label.
