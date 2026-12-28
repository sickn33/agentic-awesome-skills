---
version: alpha
name: Star Chart
description: A to-do app as a rotating star chart. Tasks are stars set round one sky disc with a line back to the pole, finished stars light up gold, and the controls sit on the card holder beside it.
colors:
  primary: "#14213d"
  card: "#d9d3bd"
  sky: "#0f1d40"
  star: "#f2f0e6"
  gold: "#ffd465"
  dim: "#b4c0e0"
  red: "#8c2b1d"
  night: "#060a18"
  field: "#f1ecda"
typography:
  display:
    fontFamily: Cormorant SC
    fontSize: 68px
    fontWeight: 700
    lineHeight: 1
  heading:
    fontFamily: Cormorant SC
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.1
  body:
    fontFamily: Alegreya Sans
    fontSize: 18px
    fontWeight: 500
    lineHeight: 1.15
  meta:
    fontFamily: Alegreya Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.2
rounded:
  none: 0px
  sm: 2px
  md: 24px
  full: 9999px
spacing:
  xs: 6px
  sm: 8px
  md: 16px
  lg: 32px
  disc: 752px
  orbit: 254px
components:
  sky-disc:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.star}"
    typography: "{typography.body}"
    rounded: "{rounded.full}"
    size: 752px
  star-done:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.gold}"
  star-meta:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.dim}"
    typography: "{typography.meta}"
  holder:
    backgroundColor: "{colors.card}"
    textColor: "{colors.primary}"
    typography: "{typography.display}"
    width: 320px
  filter-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.star}"
    rounded: "{rounded.full}"
    size: 76px
  add-field:
    backgroundColor: "{colors.field}"
    textColor: "{colors.primary}"
    height: 40px
    rounded: "{rounded.sm}"
  clear-button:
    backgroundColor: "{colors.card}"
    textColor: "{colors.red}"
    rounded: "{rounded.md}"
    height: 32px
  night:
    backgroundColor: "{colors.night}"
    textColor: "{colors.star}"
---

## Overview

This look is the paper planisphere used to find constellations: a round sky turning inside a card holder, with a scale round the rim. Tasks are fixed points in that sky, spread evenly by angle, each joined to the middle by a fine line. Finishing one lights it.

Personality: quiet, exact, a little wondering.

## Colors

- **Sky `#0f1d40`** disc on **night `#060a18`**. **Card `#d9d3bd`** for the holder and rim.
- **Primary `#14213d`:** ink on card. **Star `#f2f0e6`** task names. **Dim `#b4c0e0`** unlit stars and details.
- **Gold `#ffd465`:** only for finished stars and the heading at the pole.
- **Red `#8c2b1d`:** clear button. **Field `#f1ecda`:** input.

## Typography

**Cormorant SC** small capitals for chart lettering. **Alegreya Sans** for task names at 18px and times at 14px.

## Layout

A 320px holder column beside a 752px disc. Each row is placed with `cos` and `sin` of `--i / --all` at a 254px radius. With nine or more tasks, or under 1180px, the chart turns into a star catalogue: a single ruled column, inside a rounded arch on small screens.

## Shapes

Circles throughout: disc, rings, filters. Stars are four-point shapes cut with `clip-path`. The holder has a domed top with a brass-pin drawing.

## Components

- **Star:** the checkbox. Unlit 30px pale; done 40px gold, its line to the pole turns gold.
- **Rim:** a tick scale from a repeating conic gradient.
- **Meter:** a row of one dot per task covered by a solid line.
- **Pole:** the list heading sits at the centre.

## Do's and Don'ts

- Do keep the stars evenly spread; position comes from order.
- Do switch to the catalogue before labels collide.
- Don't put panels or cards on the sky.
- Don't use gold for anything unfinished.
