---
version: alpha
name: Metro Map
description: A to-do app drawn as one metro line. Each task is a station, the line snakes across the page and passed stations turn grey.
colors:
  primary: "#d7263d"
  on-primary: "#ffffff"
  surface: "#fdfcf8"
  ink: "#14213d"
  muted: "#525b70"
  gone: "#a9adb8"
  water: "#d6e8f4"
  progress: "#ffd23f"
typography:
  display:
    fontFamily: Overpass
    fontSize: 52px
    fontWeight: 800
    lineHeight: 1
  station:
    fontFamily: Overpass
    fontSize: 19px
    fontWeight: 800
    lineHeight: 1.2
  time:
    fontFamily: Overpass
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.3
rounded:
  bend: 44px
  pill: 21px
  full: 9999px
spacing:
  sm: 8px
  md: 12px
  lg: 32px
  track: 12px
  stations-per-row: 3
components:
  header:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-primary}"
    typography: "{typography.display}"
  map:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.station}"
  small-print:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  add-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  passed:
    backgroundColor: "{colors.gone}"
    textColor: "{colors.ink}"
  river:
    backgroundColor: "{colors.water}"
    textColor: "{colors.ink}"
  progress:
    backgroundColor: "{colors.progress}"
    textColor: "{colors.ink}"
---

## Overview

A city transit map: a thick coloured line, round stations with names under them, bends at the ends and a river behind.

Personality: clear, civic. It copies no real network.

## Colors

- **Primary `#d7263d`:** the line.
- **Gone `#a9adb8`:** track and stations already passed.
- **Ink `#14213d`:** header, station rings and names.
- **Water `#d6e8f4`:** the river.

## Typography

Overpass, a signage style sans.

## Layout

Three stations to a row, every other row running right to left, joined by half round bends. Under 720px the line runs straight down the left with names beside it.

## Shapes

A 12px track, 44px bends, circular stations, pill tags.

## Components

- **Checkbox:** the station. Done fills it grey with a tick.
- **Done row:** grey track, name struck through.
- **Filters:** one segmented pill.
- **Meter:** a yellow bar in the header.

## Do's and Don'ts

- Do keep the line unbroken between stations.
- Do run alternate rows backwards.
- Don't put stations in cards.
- Don't add logos or roundels from a real system.
