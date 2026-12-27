---
version: alpha
name: Seven-segment
description: A red seven-segment LED clock radio in a wood case. The count is the clock face, built from real segments with unlit ghosts, and each task is an alarm line with a slide switch that turns its red number off.
colors:
  primary: "#FF3B30"
  on-primary: "#190504"
  glass: "#190504"
  fascia: "#17120F"
  deck: "#221A15"
  groove: "#0B0807"
  silk: "#EFE6D2"
  silk-dim: "#B3A995"
  chrome: "#CFCABF"
  on-chrome: "#1A1512"
  dial: "#F1E7CC"
  on-dial: "#2A1D10"
  needle: "#D81E12"
  wood: "#5A3A22"
  room: "#14151A"
typography:
  silkscreen:
    fontFamily: Michroma
    fontSize: 10px
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: 0.24em
  badge:
    fontFamily: Michroma
    fontSize: 19px
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: 0.3em
  time:
    fontFamily: Michroma
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0.08em
  body:
    fontFamily: Archivo
    fontSize: 18px
    fontWeight: 500
    lineHeight: 1.3
  input:
    fontFamily: Archivo
    fontSize: 17px
    fontWeight: 500
    lineHeight: 1
rounded:
  sm: 2px
  md: 4px
  lg: 6px
  panel: 8px
  case: 14px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  panel-pad: 24px
  case-pad: 22px
  row-pad: 9px
  digit-width: 78px
  digit-height: 142px
  segment: 15px
  case-max: 980px
components:
  case:
    backgroundColor: "{colors.wood}"
    textColor: "{colors.silk}"
    rounded: "{rounded.case}"
    padding: "{spacing.case-pad}"
  fascia:
    backgroundColor: "{colors.fascia}"
    textColor: "{colors.silk}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel-pad}"
  display-window:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.primary}"
    rounded: "{rounded.lg}"
    height: 226px
  display-lit:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  control-deck:
    backgroundColor: "{colors.deck}"
    textColor: "{colors.silk}"
    typography: "{typography.body}"
    padding: "{spacing.panel-pad}"
  deck-label:
    backgroundColor: "{colors.deck}"
    textColor: "{colors.silk-dim}"
    typography: "{typography.silkscreen}"
  badge:
    backgroundColor: "{colors.chrome}"
    textColor: "{colors.on-chrome}"
    typography: "{typography.badge}"
    rounded: "{rounded.sm}"
  snooze-bar:
    backgroundColor: "{colors.chrome}"
    textColor: "{colors.on-chrome}"
    typography: "{typography.silkscreen}"
    rounded: "{rounded.md}"
    height: 46px
    width: 230px
  label-window:
    backgroundColor: "{colors.dial}"
    textColor: "{colors.on-dial}"
    typography: "{typography.input}"
    rounded: "{rounded.sm}"
    height: 46px
  tuning-scale:
    backgroundColor: "{colors.dial}"
    textColor: "{colors.on-dial}"
    height: 46px
  tuning-needle:
    backgroundColor: "{colors.needle}"
    width: 4px
  slide-switch:
    backgroundColor: "{colors.groove}"
    textColor: "{colors.silk}"
    rounded: "{rounded.md}"
    width: 58px
    height: 28px
  row-number-window:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    width: 52px
    height: 42px
  delete-knob:
    backgroundColor: "{colors.groove}"
    textColor: "{colors.silk-dim}"
    rounded: "{rounded.full}"
    size: 30px
  room:
    backgroundColor: "{colors.room}"
    textColor: "{colors.silk}"
---

# Seven-segment

## Overview

This look follows a real object: a bedside clock radio from the late 1970s, with a wood case, a black fascia, a red LED clock behind tinted glass, a speaker grille and a paper tuning scale. The app is the front of that radio. The top third is the fascia, everything under it is the control deck with silkscreened labels and physical switches.

The clock is the point of the object, so the count is the clock: "open" plays the hours and "all" plays the minutes, read as 5:07 for five open of seven. The digits are not a font. Each digit is seven rectangles, and the segments that are off stay faintly visible, which is what makes a real LED display look real.

## Colors

- **LED red (#FF3B30)** is the only light source. It is used for lit segments, the colon, the "open" indicator and the label of the active switch position. Nothing printed is red.
- **Display glass (#190504)** is the dark red-black behind every segment. Unlit segments are the LED red at about 8% opacity.
- **Fascia (#17120F)** and **deck (#221A15)** are the two warm blacks of the front panel. **Groove (#0B0807)** is the recess a switch slides in.
- **Silkscreen cream (#EFE6D2)** is all printed text; **dim cream (#B3A995)** is for section labels and finished rows.
- **Chrome (#CFCABF)** with near-black text is for the badge, the snooze bar and every switch thumb.
- **Dial cream (#F1E7CC)** with brown ink (#2A1D10) is the tuning scale and the label window you type in. The needle is a deeper red (#D81E12).
- **Walnut (#5A3A22)** is the case, on a dark room (#14151A).

## Typography

Michroma, a wide square sans, is the silkscreen: always upper case, 10px to 12px, tracked 0.2em to 0.3em. It labels controls and prints the time of each row. Archivo Medium at 18px is the task text, because a task has to be read fast and Michroma is too wide for sentences. Numbers that the app counts (open, all, row number) are never typed: they are drawn as segments.

## Layout

The case is at most 980px wide with a 22px wood border. The fascia is a two-column grid, 1.5 to 1: badge and date on the first line, the display window (226px tall) beside the speaker grille on the second, the tuning scale across the full width on the third. The deck below stacks: label window with the wide snooze bar to its right, the three-way slide switch, then the alarm lines.

A row is a six-column grid: slide switch 58px, number window 52px, text (flexible), time, tag (64px), delete 30px, with 16px between columns and a double hairline (black over a faint highlight) under each row, like a groove pressed into the panel. On a phone the grille is dropped, digits shrink to 46 by 86px and the time and tag move under the text.

## Elevation & Depth

Depth is physical. Windows are sunk: a 2px black inner edge and a dark inner shadow from the top. Buttons and switch thumbs are raised: a hard 2px to 3px black drop under them and a 1px white top edge. Pressing a button moves it down by its drop. Lit segments have a soft red bloom of about 0.7 of their thickness. The display window has two faint diagonal reflections.

## Shapes

Rectangles with small radii: 2px for printed plates, 4px for switches and windows, 8px for panels, 14px for the case. Segments are plain rectangles skewed 6 degrees to the right. Switch thumbs carry three or four vertical grip lines. The only circle is the delete knob.

## Components

- **Segment digit**: a box of 78 by 142px with seven background rectangles 15px thick and a 3px gap at each corner. A digit value picks which segments are lit by a bit mask per segment (A 1005, B 927, C 1019, D 877, E 325, F 881, G 892, bit n set means lit for digit n). A leading zero is left unlit.
- **Display window**: two digits, a colon of two square dots with "of" between them, two digits, and a small round "open" indicator at the bottom left.
- **Tuning scale (meter)**: a cream strip printed 0 to 10 with tick marks. A red needle sits at the done share and the band it has passed is tinted red.
- **Badge**: the title on a small brushed-metal plate at the top left of the fascia.
- **Label window (input)**: a sunk cream slot with brown text.
- **Snooze bar (Add)**: a wide chrome bar, 230 by 46px, with grip lines at both ends.
- **Band switch (filters)**: three printed positions over one groove. The thumb sits under the pressed position and its label turns red.
- **Alarm switch (checkbox)**: a 58 by 28px groove with a chrome thumb. Left is open. Right is done: the row's red number goes dark, the text gets a thin strike and dims.
- **Tag**: a small outlined plate in Michroma, like a band label.
- **Delete**: a 30px round black knob with a multiplication sign.
- **Focus**: a 3px pale amber outline (#FFE2A8), 3px away.

## Do's and Don'ts

- Do draw digits from seven rectangles and keep the unlit segments faintly visible.
- Do keep red for light only: segments, colon, indicators, the active switch label.
- Do make every control a physical part: a groove with a thumb, a bar that presses down.
- Do print labels small, wide and upper case.
- Don't set numbers in a "digital" font, the ghost segments will be missing.
- Don't light anything in a second colour.
- Don't put task text in the display. The display is for counts.
- Don't use soft blurred shadows on controls. Drops are hard and black.
