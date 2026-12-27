---
version: alpha
name: Clapperboard
description: A to-do app as film slates. Each task has its own hinged striped stick, open while the shot is to do and shut once done.
colors:
  primary: "#ffcb45"
  on-primary: "#17181a"
  slate: "#17181a"
  chalk: "#f3f3ee"
  dim: "#b9bab5"
  studio: "#8d3b2c"
  floor: "#241714"
typography:
  production:
    fontFamily: Oswald
    fontSize: 54px
    fontWeight: 700
    lineHeight: 1.05
  figure:
    fontFamily: Oswald
    fontSize: 34px
    fontWeight: 500
    lineHeight: 1.1
  chalk:
    fontFamily: Gochi Hand
    fontSize: 23px
    fontWeight: 400
    lineHeight: 1.15
  field:
    fontFamily: Oswald
    fontSize: 11px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0.2em
rounded:
  none: 0px
  slate: 6px
  button: 4px
spacing:
  xs: 4px
  sm: 8px
  md: 18px
  row: 32px
  columns: 4
components:
  slate:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.chalk}"
    rounded: "{rounded.slate}"
  field-label:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.dim}"
    typography: "{typography.field}"
  stripe:
    backgroundColor: "{colors.chalk}"
    textColor: "{colors.slate}"
    height: 28px
  add-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    height: 38px
    rounded: "{rounded.button}"
  printed:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.primary}"
  filter:
    backgroundColor: "{colors.studio}"
    textColor: "{colors.chalk}"
    height: 34px
  delete-hover:
    backgroundColor: "{colors.chalk}"
    textColor: "{colors.slate}"
  floor-shadow:
    backgroundColor: "{colors.floor}"
    textColor: "{colors.chalk}"
---

## Overview

The object is the slate clapped in front of a camera: a hinged striped stick over a black board ruled into named fields. The stick is either up or down, which is exactly open or done.

## Colors

Black slate, chalk white rules and writing, a warm studio wall `#8d3b2c` behind. Amber `#ffcb45` marks progress, printed takes and the Add button.

## Typography

Oswald for the printed field names and figures. Gochi Hand for what is written on the slate in chalk marker.

## Layout

A wide master slate carries production, date, shots left and the meter. Below it the entry strip and filters, then one slate per task, four across on desktop, three on a tablet and two on a phone. Each slate is ruled: scene number and take time, the name, the unit.

## Shapes

Square fields with 2px chalk rules, slightly rounded board corners, 45 degree style stripes on the sticks.

## Components

- **Stick:** the checkbox. Raised 13 degrees while open, flat when done. It lifts a little less on hover.
- **Finished slate:** name struck in amber and marked Printed.
- **Meter:** an amber bar in the master slate.

## Do's and Don'ts

- Do let the stick show state before any text does.
- Do leave room above each slate for the raised stick.
- Don't replace the stick with a tick box.
- Don't round the fields inside the slate.
