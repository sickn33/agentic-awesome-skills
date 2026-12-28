---
version: alpha
name: Vending Machine
description: A to-do app as a vending machine selection panel. Tasks stand as packets in coils on shelves behind glass, finished ones have dropped out, and the display, keypad and slots sit on the side.
colors:
  primary: "#a3232b"
  body_ink: "#15191d"
  glass: "#1d2830"
  steel: "#c9ced3"
  cream: "#fdf6e3"
  lcd: "#8dff9a"
  lcd_back: "#0b2416"
  muted: "#aebbc6"
  amber: "#ffcb3d"
  home: "#2e7d4f"
  family: "#c2567a"
  town: "#2f6f9f"
  fun: "#d98b12"
  new: "#7a4bb3"
  wall: "#3c4248"
typography:
  title:
    fontFamily: Archivo Narrow
    fontSize: 56px
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: 0.04em
  packet:
    fontFamily: Archivo Narrow
    fontSize: 21px
    fontWeight: 700
    lineHeight: 1.1
  led:
    fontFamily: VT323
    fontSize: 30px
    fontWeight: 400
    lineHeight: 1
  code:
    fontFamily: VT323
    fontSize: 28px
    fontWeight: 400
    lineHeight: 1
  label:
    fontFamily: Archivo Narrow
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.12em
rounded:
  none: 0px
  sm: 6px
  md: 10px
  lg: 22px
spacing:
  sm: 8px
  md: 14px
  lg: 20px
  panel: 280px
  coil: 196px
components:
  cabinet:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.cream}"
    rounded: "{rounded.lg}"
    padding: 20px
  glass:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.muted}"
  packet:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.body_ink}"
    typography: "{typography.packet}"
    rounded: "{rounded.md}"
    height: 168px
  empty-coil:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.muted}"
  display:
    backgroundColor: "{colors.lcd_back}"
    textColor: "{colors.lcd}"
    typography: "{typography.led}"
  title-panel:
    backgroundColor: "{colors.body_ink}"
    textColor: "{colors.cream}"
    typography: "{typography.title}"
  keypad:
    backgroundColor: "{colors.steel}"
    textColor: "{colors.body_ink}"
    rounded: "{rounded.md}"
  key-pressed:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.body_ink}"
    height: 56px
  price:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.amber}"
    typography: "{typography.code}"
  home-band:
    backgroundColor: "{colors.home}"
  family-band:
    backgroundColor: "{colors.family}"
  town-band:
    backgroundColor: "{colors.town}"
  fun-band:
    backgroundColor: "{colors.fun}"
  new-band:
    backgroundColor: "{colors.new}"
  wall:
    backgroundColor: "{colors.wall}"
    textColor: "{colors.cream}"
---

## Overview

This look is the front of a snack machine. What you choose stands behind glass in its coil with a shelf code under it. Doing a task vends it, so the packet is gone and the coil stands empty.

Personality: bright, mechanical, direct.

## Colors

- **Primary `#a3232b`** cabinet, **glass `#1d2830`** window, **steel `#c9ced3`** fittings.
- **Cream `#fdf6e3`** packets, **body ink `#15191d`** type.
- **LCD `#8dff9a`** on **LCD back `#0b2416`**. **Amber `#ffcb3d`** for times and the pressed key.
- Packet end bands follow the tag: home, family, town, fun, new.
- **Muted `#aebbc6`** small print in the window, **wall `#3c4248`** behind.

## Typography

**Archivo Narrow** bold capitals for packaging and buttons. **VT323** for the display, shelf codes and prices.

## Layout

Cabinet up to 1140px: glass window on the left with four coils per shelf, 280px control column on the right (display, keypad, coin entry, return slot). A push flap closes the window. Three coils across below 1000px, two below 760px with the controls above and below.

## Shapes

Packets have 10px corners, keys are raised with a hard 4px shadow, the coil is one repeated SVG loop drawn in front of the packet foot.

## Components

- **Coil slot:** packet, coil, steel shelf, code, time, pick button, tag, delete.
- **Done:** packet replaced by a dashed ghost with the struck name and the word "vended".
- **Meter:** green blocks on the display.
- **Filters:** three physical keys; the pressed one is amber and sunk.

## Do's and Don'ts

- Do keep the coil in front of the packet.
- Do leave the empty slot in place when done.
- Don't use brand-like packaging art.
- Don't turn slots into floating cards.
