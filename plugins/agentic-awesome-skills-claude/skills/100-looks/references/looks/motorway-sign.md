---
version: alpha
name: Motorway Sign
description: A green motorway direction sign. Items are destinations in large white letters, times sit where distances go, and done ones are crossed off in yellow.
colors:
  primary: "#00633F"
  on-primary: "#FFFFFF"
  yellow: "#FFD200"
  services: "#0A4E9B"
  ink: "#14181A"
  closed: "#B9D6C9"
  stop: "#A5121B"
  route: "#56616A"
typography:
  headline:
    fontFamily: Overpass
    fontSize: 62px
    fontWeight: 900
    lineHeight: 1
  distance:
    fontFamily: Overpass
    fontSize: 32px
    fontWeight: 900
    lineHeight: 1
  destination:
    fontFamily: Overpass
    fontSize: 27px
    fontWeight: 800
    lineHeight: 1.2
  label-md:
    fontFamily: Overpass
    fontSize: 15px
    fontWeight: 700
    lineHeight: 1.3
rounded:
  patch: 6px
  panel: 14px
spacing:
  panel: 980px
  row: 62px
  border: 5px
components:
  sign-panel:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.destination}"
  closed-row:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.closed}"
    typography: "{typography.destination}"
  count-plate:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
  lane-sign-pressed:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
  route-patch:
    backgroundColor: "{colors.services}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
  route-patch-closed:
    backgroundColor: "{colors.route}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
  services-panel:
    backgroundColor: "{colors.services}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
  clear-button:
    backgroundColor: "{colors.stop}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
---

## Overview

The object is the direction sign over a motorway: a green panel with a white inset border, big mixed case place names and distances on the right. Each task is a destination. The page is a stack of such signs against sky and road.

## Colors

**Primary (#00633F)** sign green with **on-primary** white. **Yellow (#FFD200)** for the count plate, the pressed lane and closures. **Services (#0A4E9B)** blue for route number patches and the add panel. **Closed (#B9D6C9)** greyed lettering, **route (#56616A)** a shut route patch, **ink (#14181A)** the road and dark type, **stop (#A5121B)** the Clear done button.

## Typography

**Overpass**, drawn from road lettering, in mixed case: 62px title, 32px tabular times, 27px destinations.

## Layout

One 980px column: overhead header panel, three lane signs at the right, the main direction panel, then the blue add panel and a white footer plate. On a phone each destination takes two lines.

## Shapes

14px panels with a double edge (green then white), 6px patches, white 2px lane rules, down arrows on the filters.

## Components

- **Header panel:** title, date, yellow count plate and a road shaped meter.
- **Lane signs (filters):** arrow signs; the pressed one is yellow.
- **Destination row:** checkbox, route patch, name, tag, time with an up arrow.
- **Done:** name struck in yellow, time covered by a yellow cross, patch greyed.
- **Services panel (add):** blue with a white input.

## Do's and Don'ts

- Do keep names large and in mixed case.
- Do align times in one right hand column.
- Don't use any country's route shield shapes.
- Don't thin the white inset border.
