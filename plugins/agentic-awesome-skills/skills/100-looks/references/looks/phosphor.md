---
version: alpha
name: Phosphor
description: A green phosphor terminal. One glowing colour on a curved dark glass tube inside a beige plastic case, with scan lines, inverse-video status bars, a typed prompt and items printed as plain lines with dot leaders.
colors:
  primary: "#4dff73"
  on-primary: "#031104"
  tube: "#031104"
  dim: "#27a546"
  hot: "#d2ffdb"
  case: "#c9c1a9"
  case-shadow: "#8f8770"
  lip: "#1b1a15"
  room: "#0d0c0a"
typography:
  display:
    fontFamily: VT323
    fontSize: 132px
    fontWeight: 400
    lineHeight: 0.78
    letterSpacing: -0.01em
  body:
    fontFamily: VT323
    fontSize: 26px
    fontWeight: 400
    lineHeight: 1.2
  body-phone:
    fontFamily: VT323
    fontSize: 21px
    fontWeight: 400
    lineHeight: 1.33
rounded:
  none: 0px
  glass: 34px
  light: 9999px
spacing:
  cell: 1ch
  line: 32px
  screen-pad: 36px
  bezel: 46px
  sm: 12px
components:
  room:
    backgroundColor: "{colors.room}"
    textColor: "{colors.primary}"
  screen:
    backgroundColor: "{colors.tube}"
    textColor: "{colors.primary}"
    typography: "{typography.body}"
    rounded: "{rounded.glass}"
    padding: 36px
  case:
    backgroundColor: "{colors.case}"
    textColor: "{colors.lip}"
    width: 46px
  case-vent:
    backgroundColor: "{colors.case-shadow}"
    textColor: "{colors.lip}"
    height: 8px
  title:
    backgroundColor: "{colors.tube}"
    textColor: "{colors.primary}"
    typography: "{typography.display}"
  status-bar:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
  line:
    backgroundColor: "{colors.tube}"
    textColor: "{colors.primary}"
    height: 32px
  line-done:
    backgroundColor: "{colors.tube}"
    textColor: "{colors.dim}"
  word-button:
    backgroundColor: "{colors.tube}"
    textColor: "{colors.primary}"
    height: 32px
  word-button-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  focus-ring:
    backgroundColor: "{colors.hot}"
    textColor: "{colors.on-primary}"
    width: 2px
---

## Overview

This look follows a real object: a monochrome computer terminal with a green phosphor tube. The app is not a page, it is a picture tube. A beige plastic case surrounds a dark, slightly rounded glass screen; a small power light and a vent sit on the case. Inside, there is exactly one ink: green light, at two brightness levels. Emphasis is made the only way such a terminal could: inverse video (a solid green bar with dark characters). Items are printed as plain lines: number, `[ ]` or `[x]`, text, a run of dots, time, tag.

## Colors

- **Primary (#4dff73):** the phosphor at full intensity. All live text, with a soft green text-shadow glow.
- **Dim (#27a546):** half intensity. Done lines, leaders, dashed rules, numbers, tags, the note.
- **Tube (#031104)** and **on-primary (#031104):** the unlit glass, and the colour of characters inside an inverse bar. A faint radial lift in the centre makes the glass look curved.
- **Hot (#d2ffdb):** the focus outline only.
- **Case (#c9c1a9)**, **case-shadow (#8f8770)**, **lip (#1b1a15)**, **room (#0d0c0a):** the plastic housing, its edge, the dark rim round the glass, and the dark room. These never appear inside the screen.

No second hue. No white, no red for delete, no blue for links.

## Typography

One face, **VT323**, a terminal bitmap face. Body is 26px on a 32px line (21px on phones). The title is the same face at 132px in capitals with a wider glow, like characters drawn large by a banner program. Labels and buttons are capitals; task text keeps normal case. All widths are counted in `ch`.

## Layout

The glass is one centred panel up to 900px wide with a 36px inner margin. From the top: an inverse status bar with the date on the left and the counter on the right; the giant title with a bracketed cell meter beside it; a dashed rule; the prompt line `NEW TASK >` with a block cursor that blinks; the view words; the listing; a dashed rule; the note and the clear command. A listing line is a fixed grid: 3ch number, 5ch tick, text, a dot leader that fills the free space, 6ch time, 7ch tag, 3ch delete. On phones the time and tag move to a second line and the leader is dropped.

## Elevation & Depth

Depth is only in the hardware. The case is built from stacked hard box-shadow rings (rim, case, case edge, a 6px lower lip) plus one large soft shadow into the room. On the glass, a full-size overlay draws 1px dark scan lines every 3px and a faint diagonal reflection, and a slow soft band rolls down the tube (removed under reduced motion). Nothing inside the screen has a shadow other than glow.

## Shapes

Inside the screen everything is square: radius 0. Only the glass (34px by 40px elliptical corners) and the power light are round. Rules are 2px dashed lines, like a row of hyphens.

## Components

- **Status bar:** solid green bar, dark capitals, 1ch side padding, soft glow around the bar.
- **Line (row):** plain text on the tube; hover adds an 8% green wash. Done lines print at dim intensity with `[x]`; no strike-through.
- **Tick (checkbox):** the characters `[ ]` and `[x]`, with the real checkbox laid over them.
- **Meter:** square brackets holding green character cells, one cell wide each, filled left to right by the done share over a dotted track.
- **Prompt (add form):** label ending in `>`, a borderless input with a block cursor, and the command `<ADD>`.
- **Word buttons:** capitals with no box. Commands are wrapped in angle brackets. Hover is a 16% wash; pressed or chosen is inverse video.
- **Focus:** 2px pale green outline, 3px away.

## Do's and Don'ts

- Do use one hue at two intensities; don't add a second colour for any state.
- Do mark emphasis with inverse video; don't use bold, borders or pills.
- Do keep the case, rim, scan lines and glow: without them it is just green text.
- Do draw controls with characters: brackets, dots, hyphens, angle brackets.
- Don't round anything inside the glass or use icons.
- Don't make the glow so wide that small text blurs; 7px is the limit for body text.
