---
version: alpha
name: Coat Check
description: A to-do app set as a cloakroom. Each task is a numbered brass token hung on a rail above its paper slip, and a finished task leaves the hook bare.
colors:
  primary: "#d6a94a"
  on-primary: "#24150f"
  surface: "#2f1d22"
  on-surface: "#f6ead0"
  slip: "#f3e6c4"
  slip-used: "#cdbf9d"
  red: "#8c1f1f"
  muted: "#5c4a3a"
typography:
  display:
    fontFamily: Alfa Slab One
    fontSize: 72px
    fontWeight: 400
    lineHeight: 1
  token:
    fontFamily: Alfa Slab One
    fontSize: 46px
    fontWeight: 400
    lineHeight: 1
  body:
    fontFamily: Courier Prime
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.3
  label:
    fontFamily: Courier Prime
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.2em
rounded:
  none: 0px
  slip: 2px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 32px
  columns: 4
  columns-phone: 2
components:
  counter-sign:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.display}"
  wall:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
  token:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.token}"
    size: "108px"
    rounded: "{rounded.full}"
  slip:
    backgroundColor: "{colors.slip}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body}"
  slip-collected:
    backgroundColor: "{colors.slip-used}"
    textColor: "{colors.on-primary}"
  slip-hint:
    backgroundColor: "{colors.slip}"
    textColor: "{colors.muted}"
  add-button:
    backgroundColor: "{colors.red}"
    textColor: "{colors.on-surface}"
    height: "44px"
---

## Overview

The object is the numbered token and slip you get at a cloakroom. A cloakroom is read by number, so the number is the largest thing in each task, and the words sit on the slip under it.

Personality: warm, brassy, orderly.

## Colors

- **Primary `#d6a94a`:** brass for the tokens, rail, hooks, counter sign lettering and filters.
- **Surface `#2f1d22`:** dark panelled wall.
- **Slip `#f3e6c4`** for open tasks, **slip-used `#cdbf9d`** once collected.
- **Red `#8c1f1f`:** the Add button, tags and the collected mark.

## Typography

Alfa Slab One for the title, token numbers and the open count. Courier Prime for everything printed on slips and labels.

## Layout

A counter sign with the title, date, count and progress bar sits beside the add ticket. Below it the tasks hang in four columns, two on a phone. Each column is a hook, a token and a slip, and each tile draws its own length of rail.

## Shapes

Tokens are circles with a punched hole and tilt a few degrees by row. Slips have a torn zigzag edge at top and bottom. The add form is a ticket with a notch cut into each side.

## Components

- **Token:** brass disc with the row number. Done: replaced by a dashed outline on the empty hook.
- **Checkbox:** a round stamp space labelled "claim", filled red and labelled "collected" when done.
- **Filters:** three outlined pills, the pressed one solid brass.
- **Empty:** a bare brass rail with the message under it.

## Do's and Don'ts

- Do keep the number bigger than the task words.
- Do show a finished task as an empty hook.
- Don't turn the rail into a card grid with shadows.
- Don't use a second accent beside brass and red.
