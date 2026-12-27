---
version: alpha
name: Card Catalog
description: A to-do app as a library card catalogue drawer. An oak drawer front with a brass label holder and pull, and every task on its own typed index card.
colors:
  primary: "#a1241d"
  brass: "#b98a2e"
  brass-light: "#f1d98c"
  oak: "#a26c35"
  oak-deep: "#2e1b0c"
  surface: "#f4ecd6"
  surface-done: "#e3d7b7"
  guide-card: "#d9bf8a"
  tray: "#3a220e"
  margin-line: "#dc9c93"
  on-surface: "#231d18"
  muted: "#55493a"
typography:
  title:
    fontFamily: Cutive Mono
    fontSize: 42px
    fontWeight: 400
    lineHeight: 1
  body:
    fontFamily: Cutive Mono
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1.3
  small:
    fontFamily: Cutive Mono
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.3
rounded:
  card: 2px
  drawer: 4px
  full: 9999px
spacing:
  sm: 8px
  md: 16px
  lg: 24px
  xl: 36px
components:
  drawer-front:
    backgroundColor: "{colors.oak}"
    rounded: "{rounded.drawer}"
    width: 320px
  tray:
    backgroundColor: "{colors.tray}"
    textColor: "{colors.surface}"
    padding: 26px
  index-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body}"
    rounded: "{rounded.card}"
    height: 146px
  index-card-done:
    backgroundColor: "{colors.surface-done}"
    textColor: "{colors.muted}"
  margin-rule:
    backgroundColor: "{colors.margin-line}"
    width: 1px
  cabinet:
    backgroundColor: "{colors.oak-deep}"
  card-tag:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.small}"
  guide-tab:
    backgroundColor: "{colors.guide-card}"
    textColor: "{colors.on-surface}"
    height: 42px
  guide-tab-pressed:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    height: 50px
  add-button:
    backgroundColor: "{colors.brass}"
    textColor: "#241606"
    rounded: "{rounded.full}"
    height: 36px
  rod-knob:
    backgroundColor: "{colors.brass-light}"
    rounded: "{rounded.full}"
    size: 26px
---

## Overview

This look follows a wooden library card catalogue. The left side is the front of one drawer and the right side is the open tray of cards. Each task is one card.

## Colors

- **Oak `#a26c35`:** the top of the drawer front, which shades down to a darker oak `#855425` at the bottom. **Oak-deep `#2e1b0c`:** the cabinet behind everything. **Tray `#3a220e`:** the inside of the drawer. The wood has thin vertical grain lines.
- **Brass `#b98a2e` and brass-light `#f1d98c`:** label holder, cup pull, rod and Add button.
- **Surface `#f4ecd6`:** card stock. **Surface-done `#e3d7b7`:** a finished card is one shade darker.
- **Primary `#a1241d`:** the library red: tags, count figures, stamp, strike line, pressed tab. **Margin-line `#dc9c93`:** the faint pink rule on each card.
- **On-surface `#231d18`** for typing, **muted `#55493a`** for times and finished titles. **Guide-card `#d9bf8a`** for unpressed tabs.

## Typography

One family, **Cutive Mono**, so everything reads as typewritten. Title 42px, task names 17px bold with a hanging indent, call numbers and times 14 to 16px, labels in capitals.

## Layout

Two columns up to 1100px: a 320px left column (drawer front, blank card for typing, Clear done and note) and the tray with guide tabs above it. Cards sit two across. Each card has the number and time in a left margin, the title beside it, delete at the top right, the tag at the bottom right and the rod hole at the bottom centre. Under 860px there is one column and one card across.

## Shapes

Cards have 2px corners and show the edges of the cards behind them. Some cards are turned by about half a degree. Tabs are trapezoids cut with `clip-path`.

## Components

- **Label holder:** brass frame around the date, title and count.
- **Meter:** a brass rod in a slot that slides in as cards are finished.
- **Checkbox:** the rod hole, a 26px dark circle. Done: the brass rod end fills it. The real input lies on top at opacity 0.
- **Done card:** sits 8px lower, title struck through in red, a small red stamp at the bottom left.
- **Filters:** three guide card tabs; the pressed one is taller and card coloured.

## Do's and Don'ts

- Do give every task its own card.
- Do keep the text typewritten, including buttons.
- Don't use a tick for done; the card is locked on the rod.
- Don't add a second typeface.
