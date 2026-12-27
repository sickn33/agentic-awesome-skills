---
version: alpha
name: Time Card
description: A to-do app as a punch clock time card in a steel rack. Each task is a ruled shift line with its time stamped under IN and a stamp under OUT when finished.
colors:
  primary: "#17523d"
  surface: "#ecdcae"
  surface-dim: "#d9c68f"
  on-surface: "#1f2420"
  stamp: "#4a2c86"
  red: "#b0221b"
  red-ink: "#8f1a14"
  hole: "#1c2123"
  rack: "#3b4448"
typography:
  display:
    fontFamily: Barlow Condensed
    fontSize: 64px
    fontWeight: 800
    lineHeight: 0.86
    letterSpacing: 0.02em
  body:
    fontFamily: Barlow Condensed
    fontSize: 19px
    fontWeight: 500
    lineHeight: 1.1
  punch:
    fontFamily: Share Tech Mono
    fontSize: 21px
    fontWeight: 400
    lineHeight: 1
  label-caps:
    fontFamily: Barlow Condensed
    fontSize: 14px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.2em
  filter-caps:
    fontFamily: Barlow Condensed
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.22em
rounded:
  none: 0px
spacing:
  xs: 4px
  sm: 8px
  md: 14px
  lg: 26px
components:
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    width: 540px
  shift-line:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body}"
    height: 56px
  punched-time:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.stamp}"
    typography: "{typography.punch}"
  add-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    height: 38px
  filter-cell:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.filter-caps}"
    height: 36px
  filter-cell-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
  clear-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.red-ink}"
    height: 36px
  clear-done-hover:
    backgroundColor: "{colors.red}"
    textColor: "{colors.surface}"
  punched-strip:
    backgroundColor: "{colors.surface}"
    width: 26px
  unpunched-mark:
    backgroundColor: "{colors.surface-dim}"
    size: 8px
  punch-hole:
    backgroundColor: "{colors.hole}"
    size: 10px
  rack:
    backgroundColor: "{colors.rack}"
---

## Overview

This look follows a buff cardboard time card hanging in a steel rack. It is tall and narrow, printed in green, and stamped in violet by the clock.

## Colors

- **Primary `#17523d`:** all printing: title, rules, column heads, numbers.
- **Surface `#ecdcae`:** buff card. **Surface-dim `#d9c68f`:** the unpunched marks on the left strip and the two other cards in the rack.
- **Stamp `#4a2c86`:** the clock ink for date, times and ticks.
- **Red `#b0221b`:** the open count, the meter end line and the border of Clear done. **Red-ink `#8f1a14`:** the darker red of the words Clear done.
- **Hole `#1c2123`**, **rack `#3b4448`**, **on-surface `#1f2420`** for task names.

## Typography

**Barlow Condensed** for the printed card and the task names. **Share Tech Mono** for what the clock stamps: date, times, count and ticks.

## Layout

One card, 540px at most, centred. Title and date on the left of the header, open count in a box on the right. Then the new task line, three filter cells, the grid with heads TASKS, IN and OUT, and a tear-off stub. Rows are number 30px, name with tag under it, time 86px, checkbox 86px, delete 30px, at least 56px tall, with alternate shading. Stamped times sit a few pixels off centre on some rows. At 1180px and wider, parts of two other cards show in the rack. Under 480px the columns narrow.

## Shapes

Square corners everywhere. The card has one clipped top right corner. A registration strip with round marks runs down the left edge.

## Components

- **Meter:** the left strip; holes are punched from the top as tasks are finished, ending in a red line.
- **Checkbox:** a dashed box in the OUT cell. Done: a violet double tick and a punched hole, slightly turned. The real input lies on top at opacity 0.
- **Done row:** name struck through in violet.
- **Filters:** three printed cells; the pressed one is solid green.

## Do's and Don'ts

- Do keep printed green and stamped violet separate.
- Do keep the card narrow with the IN and OUT columns aligned.
- Don't round any corner.
- Don't add brand names of clocks or payroll systems.
