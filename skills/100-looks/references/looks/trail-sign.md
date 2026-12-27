---
version: alpha
name: Trail Sign
description: A to-do app built as a wooden signpost in a forest. Each task is a fingerboard on one post and its time is carved where the distance would be.
colors:
  primary: "#6a3f1c"
  on-primary: "#fff2d6"
  deep: "#43260f"
  weathered: "#c9c4b6"
  ink: "#231608"
  moss: "#2f5133"
  gold: "#ffd66b"
typography:
  title:
    fontFamily: Alfa Slab One
    fontSize: 62px
    fontWeight: 400
    lineHeight: 1
  distance:
    fontFamily: Alfa Slab One
    fontSize: 27px
    fontWeight: 400
    lineHeight: 1
  board:
    fontFamily: Alegreya Sans
    fontSize: 21px
    fontWeight: 900
    lineHeight: 1.15
  label:
    fontFamily: Alegreya Sans
    fontSize: 16px
    fontWeight: 900
    lineHeight: 1
    letterSpacing: 0.1em
  small:
    fontFamily: Alegreya Sans
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0.14em
rounded:
  board: 6px
  peg: 999px
spacing:
  sm: 8px
  md: 14px
  gap: 12px
  info: 330px
  post: 48px
components:
  plank:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.board}"
    height: 68px
  plank-done:
    backgroundColor: "{colors.weathered}"
    textColor: "{colors.ink}"
    typography: "{typography.board}"
    height: 68px
  figure-on-wood:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.gold}"
    typography: "{typography.distance}"
  roof:
    backgroundColor: "{colors.deep}"
    textColor: "{colors.on-primary}"
  add-button:
    backgroundColor: "{colors.moss}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    height: 42px
  filter-pressed:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    height: 40px
  field:
    backgroundColor: "{colors.on-primary}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    height: 42px
  forest:
    backgroundColor: "{colors.moss}"
    textColor: "{colors.on-primary}"
---

## Overview

A trail junction shows where you can go and how far each place is. Here the places are tasks and the distance is the time of day. Boards point right and left in turn down one post. A trailhead board with a small roof holds the title and count.

## Colors

- **Primary `#6a3f1c`** with **on-primary `#fff2d6`:** stained plank and painted routed letters.
- **Weathered `#c9c4b6`** with **ink `#231608`:** a board already passed.
- **Moss `#2f5133`:** forest behind, Add button, done mark.
- **Gold `#ffd66b`:** blazes, figures in the count, pressed filter.
- **Deep `#43260f`:** roof and board edges.

## Typography

**Alfa Slab One** stands in for carved capitals on the title and times. **Alegreya Sans** heavy for names, small spaced capitals for the tag, written as a trail name.

## Layout

A `330px` column of information boards and a post column up to `700px`. Boards are 84 percent wide and alternate sides so their points cross the post. Under 900px the order is trailhead, post, then the controls, and the time moves under the name.

## Shapes

Arrow boards with a 34px point and a 10px notch at the tail, cut with clip-path on a layer behind the content so focus rings stay whole.

## Components

- **Meter:** a row of trail blazes, gold for the walked share.
- **Checkbox:** a round peg hole; done holds a moss peg with a tick.
- **Done row:** the board turns silver grey and the name is struck in moss.
- **Filters:** three framed plaques; pressed is solid gold.

## Do's and Don'ts

- Do alternate direction by visible row.
- Do keep the wood grain faint behind text.
- Don't stack the boards into a plain table.
- Don't use glossy gradients.
