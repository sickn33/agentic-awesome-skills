---
version: alpha
name: Toy Bricks
description: Plastic toy building bricks. Items are bricks of different lengths laid into a wall from the baseplate up, and a done brick becomes a flat grey tile.
colors:
  primary: "#14161C"
  red: "#C4261D"
  blue: "#1B5FB8"
  yellow: "#F6C614"
  green: "#1C7A3C"
  orange: "#F08019"
  tile: "#C3C8D0"
  tile-ink: "#30343D"
  white: "#FFFFFF"
  sky: "#DCEBF7"
typography:
  headline-display:
    fontFamily: Fredoka
    fontSize: 60px
    fontWeight: 700
    lineHeight: 1
  body-md:
    fontFamily: Fredoka
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.2
  figures:
    fontFamily: Fredoka
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.3
  label-md:
    fontFamily: Fredoka
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0.08em
rounded:
  brick: 5px
  full: 9999px
spacing:
  stud-pitch: 40px
  stud-height: 11px
  brick-min: 128px
  course-gap: 13px
components:
  brick-home:
    backgroundColor: "{colors.red}"
    textColor: "{colors.white}"
    typography: "{typography.body-md}"
  brick-family:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.white}"
    typography: "{typography.body-md}"
  brick-town:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
  brick-fun:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
  brick-new:
    backgroundColor: "{colors.white}"
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
  tile-done:
    backgroundColor: "{colors.tile}"
    textColor: "{colors.tile-ink}"
    typography: "{typography.body-md}"
  baseplate:
    backgroundColor: "{colors.green}"
    textColor: "{colors.white}"
    typography: "{typography.label-md}"
  table:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.primary}"
    typography: "{typography.figures}"
---

## Overview

The object is a box of snap together bricks. Every part of the screen is a brick with studs on top. Tasks build a wall on a green baseplate: the first task is laid first, at the bottom. No brand or figure is shown.

## Colors

Flat plastic colours: **red**, **blue**, **yellow**, **orange**, **green** and **white**, with **primary (#14161C)** text on the light ones and white on the dark ones. The tag decides the brick colour. **Tile (#C3C8D0)** with **tile-ink (#30343D)** is a finished piece. The table is pale **sky (#DCEBF7)**.

## Typography

**Fredoka** only, a rounded face that suits moulded plastic: 60px title, 20px task names, 14 to 15px details.

## Layout

A 300px column of control bricks and the wall. The wall is a wrapping flex row with wrap-reverse; brick lengths vary by position so the joints stagger. On a phone each brick takes a full or near full row.

## Shapes

5px corners, studs 26px wide on a 40px pitch, a darker 7px lip at the bottom of each brick for depth, round stud shaped checkboxes.

## Components

- **Title brick:** two small bricks spelling the name, count, stud meter.
- **Add brick:** blue with a white input and a yellow plate button.
- **Filters:** three small plates; the pressed one is black and sits lower.
- **Task brick:** stud checkbox, text, time, tag, delete.
- **Done:** grey tile with no studs, green ticked stud, text struck.

## Do's and Don'ts

- Do remove the studs from finished pieces.
- Do vary brick length so the wall is bonded.
- Don't add logos or letters to studs.
- Don't use gradients for brick faces.
