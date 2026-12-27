---
version: alpha
name: Cafe Board
description: A to-do app chalked on a cafe menu board standing on the pavement. Tasks are dishes, times are prices and finished ones are sold out.
colors:
  primary: "#f6d775"
  on-primary: "#232b29"
  surface: "#232b29"
  chalk: "#f2efe4"
  pink: "#f3b0a6"
  muted: "#b9c0ba"
  wood: "#a8703c"
  pavement: "#b7aea1"
typography:
  display:
    fontFamily: Caveat Brush
    fontSize: 130px
    fontWeight: 400
    lineHeight: 0.95
  dish:
    fontFamily: Caveat Brush
    fontSize: 26px
    fontWeight: 400
    lineHeight: 1.15
  body:
    fontFamily: Patrick Hand
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.35
rounded:
  box: 10px
  board: 40px
  full: 9999px
spacing:
  sm: 8px
  md: 16px
  lg: 24px
  frame: 18px
  board-width: 640px
components:
  board:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.chalk}"
    typography: "{typography.body}"
    width: "640px"
  headline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.display}"
  section-rule:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.pink}"
  description:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  add-button:
    backgroundColor: "{colors.chalk}"
    textColor: "{colors.on-primary}"
    height: "40px"
  add-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  frame:
    backgroundColor: "{colors.wood}"
  ground:
    backgroundColor: "{colors.pavement}"
    textColor: "{colors.on-primary}"
---

## Overview

An A-frame chalk board outside a cafe: one tall slate in a wooden frame on two legs, with a centred headline and a menu below it.

Personality: friendly, hand lettered.

## Colors

- **Primary `#f6d775`:** yellow chalk for the headline and prices.
- **Chalk `#f2efe4`:** ordinary writing.
- **Pink `#f3b0a6`:** section rule, numbers and the sold out stamp.
- **Surface `#232b29`:** slate with faint wiped patches.

## Typography

Caveat Brush for headline, dish names and prices. Patrick Hand for the smaller lines.

## Layout

One centred column: date, a very large title, "today's menu", a circled count, the add box, filters, then the menu. Each dish has number, name, dotted leader and time, with the tag as its description underneath.

## Shapes

Rounded top corners on the frame, hand drawn ovals, wavy underlines. The legs splay below the board.

## Components

- **Meter:** a chalk cup that fills as tasks are done.
- **Checkbox:** a lopsided chalk circle, hatched when done.
- **Done row:** name struck through and a SOLD OUT stamp where the price was.
- **Filters:** bare chalk words, the pressed one underlined in yellow.

## Do's and Don'ts

- Do keep the leader dots between dish and time.
- Do keep the board standing on legs.
- Don't use filled cards for rows.
- Don't show a price on a sold out dish.
