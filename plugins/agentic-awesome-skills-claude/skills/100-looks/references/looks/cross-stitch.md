---
version: alpha
name: Cross-stitch Sampler
description: A to-do app as an embroidered sampler on linen, with a stitched border, an alphabet band and a stitched heart on finished tasks.
colors:
  primary: "#9e2a2f"
  on-primary: "#ece4d0"
  linen: "#ece4d0"
  thread: "#2e2a3a"
  green: "#3e6b45"
  blue: "#2f4f7f"
  faded: "#5b5570"
  hoop: "#4a3427"
typography:
  display:
    fontFamily: Jersey 15
    fontSize: 108px
    fontWeight: 400
    lineHeight: 0.9
  alphabet:
    fontFamily: Jacquard 12
    fontSize: 30px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0.14em
  body:
    fontFamily: Jersey 15
    fontSize: 25px
    fontWeight: 400
    lineHeight: 1.15
  small:
    fontFamily: Jersey 15
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.3
rounded:
  none: 0px
spacing:
  stitch: 14px
  sm: 8px
  md: 16px
  lg: 44px
  page: 880px
components:
  sampler:
    backgroundColor: "{colors.linen}"
    textColor: "{colors.thread}"
    typography: "{typography.body}"
  title:
    backgroundColor: "{colors.linen}"
    textColor: "{colors.primary}"
    typography: "{typography.display}"
  motto-done:
    backgroundColor: "{colors.linen}"
    textColor: "{colors.faded}"
  tag:
    backgroundColor: "{colors.linen}"
    textColor: "{colors.green}"
    typography: "{typography.small}"
  time:
    backgroundColor: "{colors.linen}"
    textColor: "{colors.blue}"
  add-button-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    height: 34px
  clear-hover:
    backgroundColor: "{colors.thread}"
    textColor: "{colors.on-primary}"
    height: 30px
  table:
    backgroundColor: "{colors.hoop}"
    textColor: "{colors.on-primary}"
---

## Overview

This look is a schoolroom sampler. It is **symmetrical**: border, alphabet, numerals, name, then each task as a centred motto between bands of crosses.

## Colors

Embroidery floss on unbleached linen: red, green, blue and a near black thread. **Faded #5b5570** is for finished mottos. **Hoop #4a3427** is the wood around the cloth.

## Typography

**Jacquard 12** for the alphabet and numeral bands, which are a real stitched blackletter. **Jersey 15**, a clear pixel face, for the name, tasks and controls.

## Layout

One centred panel up to 880px. Everything is centred on the middle axis. A row has the check square and time on the left, the task and tag in the middle, delete on the right, closed by a band of crosses that alternates red and green. On a phone the alphabet bands are hidden and the time sits under the tag.

## Shapes

Every ornament is made of crosses on a square grid. No curves and no solid filled boxes.

## Components

- **Border:** a tiled cross stitch with a dashed inner line.
- **Checkbox:** a small square of aida cloth. Done: a stitched heart.
- **Meter:** empty squares filling with crosses.
- **Done row:** faded thread with a red line through it.
- **Filters:** words; the pressed one is underlined with crosses.

## Do's and Don'ts

- Do keep the centre axis.
- Do separate rows with stitched bands.
- Don't left align the mottos on desktop.
- Don't use smooth fonts or soft shadows inside the sampler.
