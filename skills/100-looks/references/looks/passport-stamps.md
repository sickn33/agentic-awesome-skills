---
version: alpha
name: Passport Stamps
description: A passport open at a visa page. The photo page holds the header and each item is a slot that is pencilled in while open and inked as a crooked stamp once done.
colors:
  primary: "#2A2733"
  surface: "#F3ECDC"
  muted: "#58525F"
  cover: "#5C1F2C"
  on-cover: "#FFFFFF"
  blue: "#23468C"
  red: "#A12B36"
  green: "#1D6650"
  violet: "#5D2F7C"
  focus: "#F2C14E"
typography:
  headline-display:
    fontFamily: Oswald
    fontSize: 58px
    fontWeight: 700
    lineHeight: 0.95
  date-lg:
    fontFamily: Oswald
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: 0.06em
  label-md:
    fontFamily: Oswald
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.24em
  body-md:
    fontFamily: Courier Prime
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.3
  footnote:
    fontFamily: Courier Prime
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.35
rounded:
  slot: 8px
  page: 16px
  stamp: 28px
  full: 9999px
spacing:
  data-page: 380px
  gap: 24px
  slot-min: 192px
  columns: 3
components:
  data-page:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
  data-title:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.cover}"
    typography: "{typography.headline-display}"
  slot:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.date-lg}"
  stamp-blue:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.blue}"
    typography: "{typography.body-md}"
  stamp-red:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.red}"
    typography: "{typography.body-md}"
  stamp-green:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.green}"
    typography: "{typography.body-md}"
  stamp-violet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.violet}"
    typography: "{typography.body-md}"
  filter-pressed:
    backgroundColor: "{colors.cover}"
    textColor: "{colors.on-cover}"
    typography: "{typography.label-md}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.primary}"
---

## Overview

The object is a passport lying open inside its burgundy cover. The left page identifies the holder: a photo box, a surname field that carries the title, and two lines of machine readable text. The right page is for visas. An open task is a dashed slot waiting for ink; a done task has been stamped.

## Colors

**Surface (#F3ECDC)** security paper printed with fine wavy lines. **Primary (#2A2733)** for type, **muted (#58525F)** for empty slots and small print. **Cover (#5C1F2C)** is the booklet and the title ink. Stamps use four inks: **blue (#23468C)**, **red (#A12B36)**, **green (#1D6650)** and **violet (#5D2F7C)**. **Focus (#F2C14E)** is the halo around a 3px outline in primary (12.4 to 1 on the paper).

## Typography

**Oswald** for stamp lettering and dates (30px times, tracked capital port names). **Courier Prime** for typed fields, task text and the machine readable strip.

## Layout

A spread: 380px data page at left with title, count, meter, add form, filters and footer; visa page at right with slots three across. Slots sit slightly off square. Below 900px the two pages stack and slots go two across.

## Shapes

Open slots are plain 8px rectangles with a dashed edge. Stamps have a double edge and change shape with position: oval, rectangle, rounded block.

## Components

- **Data page:** photo box, field label, stacked title, count.
- **Meter:** a hatched bar in cover ink.
- **Add form:** a typed line and a double ruled blue button.
- **Filters:** rounded outline buttons, pressed one filled.
- **Slot:** tag as port, time as date, text, stamp control and delete.
- **Done:** coloured double edge, all text in that ink, rotated a few degrees.

## Do's and Don'ts

- Do keep open slots grey and dashed so ink reads as the reward.
- Do vary shape, ink and angle between stamps.
- Don't copy any country's emblem or layout.
- Don't strike out stamped text.
