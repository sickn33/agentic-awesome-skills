---
version: alpha
name: Lift Panel
description: A brushed steel lift panel. Floors count up from the bottom, an open item is a lit button, and the indicator shows how many calls are left.
colors:
  primary: "#16191C"
  steel: "#C3C7CA"
  glass: "#0E1112"
  lamp: "#FFB000"
  on-glass: "#FFFFFF"
  on-glass-dim: "#FFC55C"
  dead: "#989DA1"
  stop: "#8F1D16"
  key: "#ECEEEF"
typography:
  headline:
    fontFamily: Jost
    fontSize: 34px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.34em
  indicator:
    fontFamily: Share Tech Mono
    fontSize: 84px
    fontWeight: 400
    lineHeight: 1
  floor:
    fontFamily: Jost
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1
  body-md:
    fontFamily: Jost
    fontSize: 19px
    fontWeight: 600
    lineHeight: 1.25
  readout:
    fontFamily: Share Tech Mono
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.35
rounded:
  plate: 6px
  panel: 14px
  full: 9999px
spacing:
  button: 78px
  row-gap: 12px
  control-column: 270px
  gap: 34px
components:
  panel:
    backgroundColor: "{colors.steel}"
    textColor: "{colors.primary}"
    typography: "{typography.headline}"
  indicator:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.lamp}"
    typography: "{typography.indicator}"
  name-plate:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.on-glass}"
    typography: "{typography.body-md}"
  name-plate-time:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.on-glass-dim}"
    typography: "{typography.readout}"
  name-plate-done:
    backgroundColor: "{colors.dead}"
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
  floor-button-lit:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.lamp}"
    typography: "{typography.floor}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-glass}"
    typography: "{typography.body-md}"
  clear-key:
    backgroundColor: "{colors.key}"
    textColor: "{colors.stop}"
    typography: "{typography.readout}"
---

## Overview

The object is the button panel inside a lift. Each task is a floor: a large round button with its number, and an engraved plate beside it. A lit button is a call still waiting. When the floor has been served the light goes out. Floor 1 is at the bottom, as in a real lift.

## Colors

**Steel (#C3C7CA)** brushed panel, **primary (#16191C)** engraving. **Glass (#0E1112)** for the indicator and plates, lit in **lamp (#FFB000)**; **on-glass** white for task text and **on-glass-dim (#FFC55C)** for times. **Dead (#989DA1)** is a served plate. **Stop (#8F1D16)** on **key (#ECEEEF)** is the Clear done button.

## Typography

**Jost**, a geometric sans, for engraving and floor numbers. **Share Tech Mono** for the indicator and times.

## Layout

One panel, 900px at most. A 270px control column (title, indicator, lamp meter, date, round filter buttons, add box, footer) and the floor column, ordered bottom to top with column-reverse. On a phone controls stack above the floors.

## Shapes

Circles for every button, 6px plates, a 14px panel with screws in the top corners.

## Components

- **Indicator:** up arrow, large open count, calls open of total.
- **Meter:** a strip of lamp segments.
- **Filters:** three round keys; the pressed one is lit.
- **Floor button:** the checkbox itself, amber ring and glow when open, plain steel when done.
- **Done:** dark light off, plate greyed and struck.
- **Add box:** a framed service panel with a dark readout input.

## Do's and Don'ts

- Do number floors from the bottom.
- Do let light mean waiting and no light mean served.
- Don't use a square checkbox.
- Don't colour the lamps anything but amber.
