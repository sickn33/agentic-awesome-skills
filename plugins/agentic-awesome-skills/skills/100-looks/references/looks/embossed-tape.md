---
version: alpha
name: Embossed Tape
description: A to-do app made of embossed label maker strips on a steel cabinet. Each strip is only as long as its words and a finished one is peeled off.
colors:
  primary: "#a3161a"
  on-primary: "#ffffff"
  blue: "#134a8e"
  green: "#14623a"
  black: "#1b1c1e"
  orange: "#9a4300"
  purple: "#5a2a72"
  steel: "#c3c8c6"
  ink: "#181a1b"
  backing: "#f4f1e6"
  backing-ink: "#55534a"
  maker: "#ffc43d"
typography:
  display:
    fontFamily: Oswald
    fontSize: 96px
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: 0.14em
  tape:
    fontFamily: Oswald
    fontSize: 22px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0.14em
  label:
    fontFamily: Barlow
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0.14em
rounded:
  none: 0px
  key: 8px
  body: 150px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 48px
  maker: 300px
components:
  title-strip:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.display}"
  strip-home:
    backgroundColor: "{colors.green}"
    textColor: "{colors.on-primary}"
    typography: "{typography.tape}"
  strip-family:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  strip-town:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.on-primary}"
  strip-fun:
    backgroundColor: "{colors.purple}"
    textColor: "{colors.on-primary}"
  strip-new:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.on-primary}"
  strip-time:
    backgroundColor: "{colors.black}"
    textColor: "{colors.on-primary}"
  strip-peeled:
    backgroundColor: "{colors.backing}"
    textColor: "{colors.backing-ink}"
  cabinet:
    backgroundColor: "{colors.steel}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
  maker:
    backgroundColor: "{colors.maker}"
    textColor: "{colors.ink}"
---

## Overview

Plastic tape from a hand label maker: white raised capitals on a coloured strip with cut ends. The strips are stuck on brushed steel and are never quite level.

Personality: workshop, practical.

## Colors

- Tape colour is the tag: green home, red family, blue town, purple fun, orange new.
- **Black** for times and section labels.
- **Backing `#f4f1e6`** shows where a strip was peeled.
- **Maker `#ffc43d`:** the yellow hand tool that holds the input.

## Typography

Oswald capitals with a light top edge and dark drop to read as embossed. Barlow for small plain words.

## Layout

Title, date and count are separate strips in a loose row. Tasks are strips of their own length, stepped in groups of three. The label maker, holding the add form, stands on the right with filters under it, and moves above the list on a phone.

## Shapes

Notched cut ends made with a polygon. The maker has a domed head with a letter wheel.

## Components

- **Checkbox:** a steel rivet, dark when done.
- **Done row:** striped backing paper with grey struck letters, rotated as if lifting.
- **Meter:** a short length of tape inked in eight steps.
- **Filters:** three cut strips, the pressed one black.

## Do's and Don'ts

- Do let strip length follow the words.
- Do keep tape colour tied to the tag.
- Don't align strips into a table.
- Don't put white letters on a pale colour.
