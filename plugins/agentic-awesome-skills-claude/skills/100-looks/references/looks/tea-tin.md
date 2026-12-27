---
version: alpha
name: Tea Tin
description: A decorated tea tin with a paper seal. The list is a centred label on an enamel tin, each task is named like a blend, and a finished one gets a red paper seal.
colors:
  primary: "#14504a"
  surface: "#f7efd9"
  on-surface: "#2a1d12"
  gold: "#f6e2a0"
  red: "#9b2a1f"
  deep: "#0e3b37"
  brass: "#7a5a25"
  shelf: "#cdbfa6"
typography:
  display:
    fontFamily: Cinzel Decorative
    fontSize: 58px
    fontWeight: 700
    lineHeight: 0.98
  blend:
    fontFamily: Cormorant Garamond
    fontSize: 26px
    fontWeight: 700
    lineHeight: 1.1
  body:
    fontFamily: Cormorant Garamond
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
  label:
    fontFamily: Cormorant Garamond
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.2em
rounded:
  sm: 4px
  lid: 14px
  tab: 36px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 18px
  lg: 30px
  tin: 560px
components:
  tin:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.gold}"
    typography: "{typography.body}"
    width: 560px
  lid:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lid}"
    height: 60px
  medallion:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.red}"
    typography: "{typography.display}"
    rounded: "{rounded.full}"
  paper-label:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.blend}"
  blend-number:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.brass}"
    typography: "{typography.label}"
  seal:
    backgroundColor: "{colors.red}"
    textColor: "{colors.surface}"
    rounded: "{rounded.full}"
    size: 54px
  tab:
    backgroundColor: "{colors.deep}"
    textColor: "{colors.gold}"
    typography: "{typography.label}"
    rounded: "{rounded.tab}"
    height: 36px
  tab-pressed:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
  shelf:
    backgroundColor: "{colors.shelf}"
    textColor: "{colors.on-surface}"
---

## Overview

This look follows a tea tin from a specialty shop: enamel body, brass lid, a paper seal pasted over the lid, and a printed label. Everything is centred on one narrow upright object. Tasks read like blends: a number, a name, and how long ago it should have steeped.

## Colors

Deep green enamel with gold dots, brass for the lid, cream paper for labels, and one red ink for the title, seals and rules. Deep is the unpressed tab, brass is the small blend number, shelf is the wall behind.

## Typography

**Cinzel Decorative** for the title and the Add button, **Cormorant Garamond** for everything printed on the label, with italics for the steeping time.

## Layout

A single column no wider than 560px. From the top: lid and seal, date, oval title medallion, count and a small gold gauge, the order line (add form), rounded tabs, then the paper label. Each task is centred, with the seal to the left and the remove button to the right.

## Shapes

Rounded lid and tin shoulders, an oval medallion with a double gold ring, dome shaped tabs, a red hairline frame inside the label, fading rules between blends.

## Components

- **Seal (checkbox):** an empty dashed circle that becomes a scalloped red seal reading "done".
- **Progress:** a thin gold gauge under the count.
- **Done blend:** italic, muted and struck through in red.
- **Paper seal:** hangs from the lid with a notched end.

## Do's and Don'ts

- Do keep everything on one centred axis.
- Do keep the tin narrow, even on a wide screen.
- Don't set tasks flush left in table rows.
- Don't add a second accent beside red.
