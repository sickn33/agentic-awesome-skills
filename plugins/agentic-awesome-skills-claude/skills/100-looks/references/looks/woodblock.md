---
version: alpha
name: Woodblock Print
description: A to-do app as a two colour woodblock print. A sun rises out of a patterned sea as tasks are finished and the list is cut as a stack of planks.
colors:
  primary: "#b83a22"
  on-primary: "#efe6d0"
  paper: "#efe6d0"
  indigo: "#1f3661"
  muted: "#3f4f74"
  desk: "#2c2620"
typography:
  display:
    fontFamily: Shippori Mincho B1
    fontSize: 44px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.04em
  body:
    fontFamily: Shippori Mincho B1
    fontSize: 20px
    fontWeight: 800
    lineHeight: 1.2
  small:
    fontFamily: Shippori Mincho B1
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: 0.18em
rounded:
  none: 0px
  carved: 4px
spacing:
  sm: 7px
  md: 16px
  lg: 32px
  picture: 420px
  row: 76px
components:
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.indigo}"
    typography: "{typography.body}"
  plank-inked:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.carved}"
    height: 76px
  plank-pale:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.indigo}"
    rounded: "{rounded.carved}"
    height: 76px
  seal:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    size: 34px
  add-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    height: 46px
  edition:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.muted}"
    typography: "{typography.small}"
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.on-primary}"
---

## Overview

This look is a hand pulled print. **Two blocks only**, indigo and vermilion, on warm paper with visible wood grain. The picture is not decoration: the height of the sun is the progress.

## Colors

- **Indigo #1f3661:** key block, sea, mountains and all text.
- **Primary #b83a22:** vermilion for the sun, the seals and the Add block.
- **Paper #efe6d0:** left bare wherever something is white.
- **Muted #3f4f74:** pencilled edition line. **Desk #2c2620:** behind the sheet.

## Typography

**Shippori Mincho B1**, a sharp mincho serif, 800 for names and titles. The title and date are set vertically in cartouches, as on a print.

## Layout

Desktop: the picture fills a 420px column; entry, filters and planks sit to its right; the edition line and Clear done run under both like a signature. Planks alternate inked and pale. On a phone the picture becomes a 330px band above the list.

## Shapes

Slightly uneven corners, as a knife would cut them. 3px borders. Waves are concentric arcs.

## Components

- **Picture:** graded sky, mountain block, wave block, sun, red seal.
- **Checkbox:** an empty carved square. Done: a red seal with the character for finished.
- **Done plank:** struck with a red line.
- **Grain:** an inline SVG noise stretched sideways, lighter on planks so text stays clear.
- **Filters:** uneven outlined blocks; the pressed one is inked.

## Do's and Don'ts

- Do keep to two inks and paper.
- Do let grain show in the large areas.
- Don't put heavy grain under small text.
- Don't add soft shadows or a third colour.
