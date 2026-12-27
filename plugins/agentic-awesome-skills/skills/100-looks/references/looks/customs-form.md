---
version: alpha
name: Customs Form
description: A to-do app laid out as a green customs declaration sticker. Everything sits in one ruled label with numbered boxes.
colors:
  primary: "#0d2a16"
  on-primary: "#fbfdf8"
  surface: "#a9d8a4"
  line-fill: "#fbfdf8"
  pen: "#14317a"
  parcel: "#b88a58"
  focus: "#7a1fa2"
typography:
  display:
    fontFamily: Archivo Narrow
    fontSize: 68px
    fontWeight: 700
    lineHeight: 1
  body:
    fontFamily: Courier Prime
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1.25
  label:
    fontFamily: Archivo Narrow
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1.2
rounded:
  none: 0px
  form: 8px
  sticker: 18px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  border: 10px
  width: 680px
components:
  sticker:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    width: "680px"
  contents-line:
    backgroundColor: "{colors.line-fill}"
    textColor: "{colors.pen}"
    typography: "{typography.body}"
    height: "44px"
  add-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  add-hover:
    backgroundColor: "{colors.pen}"
    textColor: "{colors.on-primary}"
  parcel:
    backgroundColor: "{colors.parcel}"
    textColor: "{colors.primary}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.on-primary}"
---

## Overview

The small green declaration stuck on a parcel: a title box, a bar code, tick boxes, a table of contents and a signature line, all inside one ruled outline.

Personality: official, tidy.

## Colors

- **Surface `#a9d8a4`:** the green label.
- **Primary `#0d2a16`:** rules and printed words.
- **Pen `#14317a`:** whatever was filled in by hand.
- **Parcel `#b88a58`:** brown paper behind.

## Typography

Archivo Narrow for the printed form, Courier Prime for filled in fields.

## Layout

A 680px sticker tilted slightly on brown paper. Header boxes, a bar code meter, the add line, filters as tick boxes, then a ruled table with tick, number, contents, time and origin. The footer is the declaration and signature. On a phone each line becomes two.

## Shapes

Straight rules and square tick boxes. Only the outer sticker and the printed outline are rounded.

## Components

- **Meter:** bar code that inks in from the left.
- **Filters:** tick boxes, the pressed one marked X.
- **Done row:** X in the box and the description struck through.
- **Counter:** box 1, pieces still open out of all.

## Do's and Don'ts

- Do rule every field.
- Do number the boxes.
- Don't add shadows inside the sticker.
- Don't use a second paper colour for rows.
