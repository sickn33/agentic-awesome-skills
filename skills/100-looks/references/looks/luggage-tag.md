---
version: alpha
name: Luggage Tag
description: A to-do app as brown paper luggage tags. Each task is its own tag hung from a brass rail by a string, and finished tags are stamped delivered.
colors:
  primary: "#1d2f6b"
  on-primary: "#f6ecd8"
  kraft: "#cfa871"
  kraft-dark: "#c29a63"
  kraft-light: "#d9b783"
  ink: "#2a1c10"
  muted: "#47331d"
  accent: "#5e0f09"
  wall: "#33463f"
  brass: "#c9a54a"
typography:
  display:
    fontFamily: Caveat
    fontSize: 82px
    fontWeight: 700
    lineHeight: 1
  handwriting:
    fontFamily: Caveat
    fontSize: 29px
    fontWeight: 700
    lineHeight: 1
  time:
    fontFamily: Oswald
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
  label:
    fontFamily: Oswald
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0.14em
rounded:
  none: 0px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 28px
  columns: 4
  columns-phone: 2
components:
  desk:
    backgroundColor: "{colors.wall}"
    textColor: "{colors.on-primary}"
  tag:
    backgroundColor: "{colors.kraft}"
    textColor: "{colors.ink}"
    padding: "{spacing.md}"
  tag-dark:
    backgroundColor: "{colors.kraft-dark}"
    textColor: "{colors.ink}"
  tag-light:
    backgroundColor: "{colors.kraft-light}"
    textColor: "{colors.ink}"
  task-name:
    backgroundColor: "{colors.kraft}"
    textColor: "{colors.primary}"
    typography: "{typography.handwriting}"
  task-name-done:
    backgroundColor: "{colors.kraft}"
    textColor: "{colors.muted}"
  add-strip:
    backgroundColor: "{colors.on-primary}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
  add-button:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-primary}"
    height: 40px
    rounded: "{rounded.none}"
  filter-pressed:
    backgroundColor: "{colors.kraft}"
    textColor: "{colors.ink}"
    height: 34px
  rail:
    backgroundColor: "{colors.brass}"
    textColor: "{colors.ink}"
    height: 8px
  stamp:
    backgroundColor: "{colors.kraft}"
    textColor: "{colors.accent}"
    typography: "{typography.time}"
  meter:
    backgroundColor: "{colors.on-primary}"
    textColor: "{colors.primary}"
    height: 8px
---

## Overview

The object is the brown paper tag tied to a suitcase handle: thick kraft card, two cut corners, a ringed hole and a loop of string. One item is one tag, so the list is a rack of tags and not a column of rows. The header is one larger tag lying on its side.

## Colors

Three browns of kraft card (`#cfa871`, a lighter `#d9b783` and a darker `#c29a63`) alternate so neighbouring tags are not identical. Writing is blue-black pen `#1d2f6b`, printed furniture is ink `#2a1c10`, and the only red `#5e0f09` is the stamp, the Add button and a tied-off eyelet. The wall behind is a dark green `#33463f`.

## Typography

Caveat is the handwriting on the tag: 82px for the name, 29px for each task. Oswald is what was printed on the card before anyone wrote on it: numbers, times and tracked capital labels.

## Layout

The header tag and the order form sit side by side. Under them the tags hang four across on desktop and two across on a phone, each from its own length of brass rail, so the rails join into shelves. Inside a tag, from top to bottom: eyelet, number, name centred, a ruled line with time and tag, delete.

## Shapes

The tag outline is cut with a clip path: flat top with 36px chamfered corners and a square foot. The eyelet is a circle with a thick pale reinforcing ring. The filter buttons are small tags with one pointed end.

## Components

- **Eyelet:** the checkbox. Open, you see the wall through it. Done, it is filled red. A string loop runs from the rail into it.
- **Stamp:** a tilted DELIVERED box in double red rule under a finished tag's time.
- **Meter:** a short blue pen line on the header tag.
- **Add form:** a cream slip with a ruled writing line.

## Do's and Don'ts

- Do hang each item on its own tag with the hole at the top.
- Do let the eyelet be the control that marks the item.
- Don't stack the tags as full width rows.
- Don't add drop shadows or rounded cards; this is flat cut card.
