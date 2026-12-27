---
version: alpha
name: Chalkboard
description: A to-do app chalked on a classroom board with a wooden ledge. The controls are chalk sticks and an eraser resting on the ledge.
colors:
  primary: "#f7e27d"
  surface: "#24433a"
  on-surface: "#f1f2ea"
  muted: "#c4d2c8"
  pink: "#f7b9c4"
  blue: "#a9dcef"
  wood: "#a8743f"
  chalk-ink: "#1d2b26"
  wall: "#d9d2c0"
typography:
  display:
    fontFamily: Schoolbell
    fontSize: 92px
    fontWeight: 400
    lineHeight: 1
  heading:
    fontFamily: Schoolbell
    fontSize: 28px
    fontWeight: 400
    lineHeight: 1
  task:
    fontFamily: Patrick Hand
    fontSize: 30px
    fontWeight: 400
    lineHeight: 1.15
  meta:
    fontFamily: Patrick Hand
    fontSize: 24px
    fontWeight: 400
    lineHeight: 1.2
  small:
    fontFamily: Patrick Hand
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.3
rounded:
  chalk: 7px
  frame: 6px
spacing:
  sm: 10px
  md: 18px
  lg: 24px
  xl: 48px
  frame: 18px
components:
  board:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.task}"
    padding: "{spacing.xl}"
  board-muted:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.task}"
  date-corner:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.meta}"
  row-number:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.blue}"
    typography: "{typography.heading}"
  keep-box:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.pink}"
    typography: "{typography.small}"
    rounded: "{rounded.chalk}"
  heading:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.display}"
  white-stick:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.chalk-ink}"
    typography: "{typography.meta}"
    height: 30px
  yellow-stick:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.chalk-ink}"
    typography: "{typography.meta}"
    height: 30px
  pink-stick:
    backgroundColor: "{colors.pink}"
    textColor: "{colors.chalk-ink}"
    typography: "{typography.meta}"
    height: 30px
  add-button-hover:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.surface}"
    typography: "{typography.meta}"
    height: 44px
  ledge:
    backgroundColor: "{colors.wood}"
  wall:
    backgroundColor: "{colors.wall}"
    textColor: "{colors.chalk-ink}"
---

## Overview

A classroom board has habits: the date in the top corner, a heading in the middle, a numbered list underneath, a boxed note that says please leave on, and chalk and an eraser on the ledge. The look follows each of them.

## Colors

- **Surface `#24433a`:** board green with faint wipe marks.
- **On-surface `#f1f2ea`:** white chalk.
- **Primary `#f7e27d`, pink `#f7b9c4`, blue `#a9dcef`:** the three coloured chalks: times and ticks, the keep box, numbers and headings.
- **Muted `#c4d2c8`:** wiped, finished text.
- **Wood `#a8743f`** frames the board; **chalk-ink** is lettering on the sticks; **wall** is behind.

## Typography

**Schoolbell** for the title, headings and button lettering. **Patrick Hand** for tasks at 30px, so the list reads from the back of the room.

## Layout

One wide board inside an 18px wooden frame. The header has the count box left, the title centred and the date right. Then a single writing line for new tasks, the numbered list, and the ledge. Rows are one line: number, box, name, time, circled tag, cross. Under 760px rows become two lines and the frame thins.

## Shapes

Nothing is perfectly square: boxes and buttons use uneven radii and a few degrees of tilt. Tags are hand-drawn ovals.

## Components

- **Filters:** three chalk sticks; the pressed one is lifted off the ledge with a dashed outline.
- **Clear done:** a felt eraser with a wooden back.
- **Meter:** a chalk box filled with yellow hatching.
- **Done row:** a tick in the box and one wavy chalk stroke through the name.

## Do's and Don'ts

- Do keep lines thin and uneven.
- Do put buttons on the ledge.
- Don't use filled panels on the board.
- Don't add drop shadows to chalk text.
