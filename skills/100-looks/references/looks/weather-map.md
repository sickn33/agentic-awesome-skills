---
version: alpha
name: Weather Map
description: A to-do app as a newspaper weather map. Tasks are weather stations plotted over isobars and fronts, with the time as the big reading.
colors:
  primary: "#1b1b19"
  on-primary: "#ece9df"
  surface: "#ece9df"
  land: "#f4f1e4"
  sea: "#d6e1e2"
  muted: "#46453f"
  warm: "#b3301c"
  cold: "#1d4f91"
  sun: "#f0b31e"
  desk: "#8d8a80"
typography:
  masthead:
    fontFamily: Libre Caslon Text
    fontSize: 60px
    fontWeight: 700
    lineHeight: 1
  reading:
    fontFamily: Libre Caslon Text
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1.3
  item:
    fontFamily: Libre Caslon Text
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.3
  kicker:
    fontFamily: Libre Franklin
    fontSize: 12px
    fontWeight: 900
    lineHeight: 1.3
    letterSpacing: 0.18em
rounded:
  none: 0px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  sidebar: 250px
components:
  paper:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    padding: "{spacing.lg}"
  station:
    backgroundColor: "{colors.land}"
    textColor: "{colors.primary}"
    typography: "{typography.item}"
  station-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  map-sea:
    backgroundColor: "{colors.sea}"
    textColor: "{colors.primary}"
  map-label:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.kicker}"
  warm-front:
    backgroundColor: "{colors.land}"
    textColor: "{colors.warm}"
  cold-front:
    backgroundColor: "{colors.land}"
    textColor: "{colors.cold}"
  done-ring:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.primary}"
    size: 26px
    rounded: "{rounded.full}"
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.primary}"
---

## Overview

The object is the weather panel in a daily paper: a map with isobars, two fronts, pressure centres and small station reports, with a forecast column beside it. The map is the page, and tasks are reports placed on it.

## Colors

Newsprint `#ece9df` and black `#1b1b19`. The map keeps the usual chart colours: pale sea, cream land, a red warm front, a blue cold front. A yellow ring marks a settled station.

## Typography

Libre Caslon Text for the masthead, readings and reports, as a newspaper sets them. Libre Franklin in heavy tracked capitals for map furniture.

## Layout

A masthead with date, meter and count, then the map at the left taking most of the width and a 250px column with the form, filters, key and footer. Stations sit three across with staggered offsets so they read as scattered points. On a phone the form comes first and stations are two across.

## Shapes

Ruled rectangles with 1px borders, circles for station symbols. Finished stations have dashed borders.

## Components

- **Station circle:** the checkbox. Empty with a wind barb while open, filled with a yellow ring when done. The barb angle changes with the row number.
- **Reading:** the time, set large like a temperature.
- **Meter:** a hatched rainfall bar under the date.
- **Key:** explains the two symbols.

## Do's and Don'ts

- Do keep the drawn map visible between stations.
- Do stagger the stations.
- Don't line the tasks up as a plain list.
- Don't add weather icons that carry no meaning.
