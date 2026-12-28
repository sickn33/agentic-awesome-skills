---
version: alpha
name: LCD Calculator
description: A to-do app as a desk calculator. The count is the main readout, tasks are memory lines on a grey LCD with a rubber key each, and the controls are keys.
colors:
  primary: "#c4491a"
  on-primary: "#ffffff"
  body: "#3a3d42"
  body-dark: "#2b2e32"
  lcd: "#b9c2ab"
  segment: "#1c2318"
  faint: "#3d4636"
  key: "#54595f"
  silk: "#d7d9dc"
  keytext: "#f4f4f0"
  clear: "#a8262b"
  desk: "#d9d5cc"
typography:
  readout:
    fontFamily: Share Tech Mono
    fontSize: 76px
    fontWeight: 400
    lineHeight: 1.05
  lcd:
    fontFamily: Share Tech Mono
    fontSize: 19px
    fontWeight: 400
    lineHeight: 1.25
  model:
    fontFamily: Jost
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.08em
  keycap:
    fontFamily: Jost
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1.3
rounded:
  key: 12px
  screen: 10px
  body: 28px
  foot: 56px
spacing:
  xs: 4px
  sm: 10px
  md: 22px
  keypad: 230px
components:
  case:
    backgroundColor: "{colors.body}"
    textColor: "{colors.silk}"
    rounded: "{rounded.body}"
    padding: "{spacing.md}"
  case-shade:
    backgroundColor: "{colors.body-dark}"
    textColor: "{colors.silk}"
  screen:
    backgroundColor: "{colors.lcd}"
    textColor: "{colors.segment}"
    typography: "{typography.lcd}"
    rounded: "{rounded.screen}"
  screen-faint:
    backgroundColor: "{colors.lcd}"
    textColor: "{colors.faint}"
  key:
    backgroundColor: "{colors.key}"
    textColor: "{colors.keytext}"
    typography: "{typography.keycap}"
    rounded: "{rounded.key}"
    height: 46px
  key-pressed:
    backgroundColor: "{colors.silk}"
    textColor: "{colors.segment}"
  add-key:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    height: 68px
  clear-key:
    backgroundColor: "{colors.clear}"
    textColor: "{colors.on-primary}"
    height: 46px
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.segment}"
---

## Overview

The object is a solar desk calculator: a dark moulded case, a solar strip, a grey-green LCD and soft rubber keys. The answer is the biggest thing on a calculator, so the number of open tasks is the biggest thing here.

## Colors

Charcoal case, grey-green glass `#b9c2ab` with near-black segments `#1c2318`. Orange `#c4491a` for the Add key and red `#a8262b` for Clear, as on the object. Everything else is grey.

## Typography

Share Tech Mono stands in for segment characters on the glass. Jost, a geometric sans, prints the legends on the case and keys.

## Layout

Model name and solar strip on top, a full-width readout with a segmented bar, then the memory screen at the left and a 230px keypad at the right: filter keys, entry field, Add key, number keys and Clear. On a phone the keys come above the memory screen.

## Shapes

A case with rounder bottom corners than top, inset black bezels around glass, keys with a 4 to 6px hard shadow that shrinks when pressed.

## Components

- **Memory key:** the checkbox. Raised with a ring while open, held down with a tick when done.
- **Memory line:** number M1 and up, name, time, boxed tag, delete.
- **Filters:** three rubber keys; the chosen one is pale and held down.
- **Number keys:** printed on the case for shape only, not controls.

## Do's and Don'ts

- Do show state by the key travelling down.
- Do keep all task text on the LCD.
- Don't put colour on the glass.
- Don't use soft blurred shadows on keys.
