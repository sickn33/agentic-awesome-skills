---
version: alpha
name: Dominoes
description: A to-do app played as a line of dominoes on green felt. Each task is a standing tile with its number in pips and a finished tile tips over.
colors:
  primary: "#f2cf6b"
  on-primary: "#171512"
  surface: "#14603f"
  ivory: "#f5f0df"
  ink: "#171512"
  red: "#a3221c"
  muted: "#4f4a3f"
typography:
  display:
    fontFamily: Fredoka
    fontSize: 60px
    fontWeight: 600
    lineHeight: 128px
  body:
    fontFamily: Fredoka
    fontSize: 17px
    fontWeight: 500
    lineHeight: 1.2
  time:
    fontFamily: Fredoka
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.2
rounded:
  box: 7px
  tile: 16px
  full: 9999px
spacing:
  sm: 8px
  md: 16px
  gap: 28px
  tile-width: 132px
  tile-height: 300px
components:
  felt:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ivory}"
  tile:
    backgroundColor: "{colors.ivory}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    width: "132px"
    height: "300px"
  tile-time:
    backgroundColor: "{colors.ivory}"
    textColor: "{colors.red}"
    typography: "{typography.time}"
  tile-tag:
    backgroundColor: "{colors.ivory}"
    textColor: "{colors.muted}"
  count:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
  progress:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
---

## Overview

A domino has two halves and a line between them. The top half holds the row number as pips and the bottom half holds the words. The list is a line of tiles, not a column of rows.

Personality: playful, tactile.

## Colors

- **Surface `#14603f`:** felt.
- **Ivory `#f5f0df`:** tiles, with a darker edge below for thickness.
- **Red `#a3221c`:** times and the done mark.
- **Primary `#f2cf6b`:** count and progress.

## Typography

Fredoka, rounded like moulded numbers.

## Layout

The title is one tile lying flat. Tiles stand in a wrapping line, 132 by 300px. On a phone the line turns: tiles lie flat one under another with pips on the left.

## Shapes

Rounded tiles with a thick lower edge. Round pips drawn with gradients, one to nine, then repeating.

## Components

- **Done tile:** tipped a few degrees, a shade darker, behind its neighbours.
- **Checkbox:** a small square at the foot of the tile.
- **Filters:** outlined keys, the pressed one ivory.
- **Empty:** a dashed outline where the line would stand.

## Do's and Don'ts

- Do keep the divider line on every tile.
- Do show done by tipping the tile.
- Don't let a tipped tile cover another tile's words.
- Don't stack the desktop tiles as rows.
