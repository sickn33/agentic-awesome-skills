---
version: alpha
name: Bird Field Guide
description: A to-do app laid out as the right-hand page of a pocket bird guide. Every task is a species account with a small painted bird, a plate number, a life-list tick box and a tiny colour-keyed range map; filters are thumb tabs on the page edge.
colors:
  primary: "#1f262b"
  on-primary: "#fbfaf4"
  secondary: "#b3261e"
  on-secondary: "#ffffff"
  surface: "#fbfaf4"
  muted: "#56616a"
  slate: "#35474f"
  ochre: "#7a5612"
  wash: "#e6eee9"
  range-home: "#2e7d4f"
  range-family: "#8a4fa3"
  range-town: "#c9622b"
  range-fun: "#2f6fb0"
  sea: "#d3e3ec"
  cover: "#2c3a33"
typography:
  display:
    fontFamily: Libre Caslon Text
    fontSize: 84px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: -0.03em
  species-name:
    fontFamily: Libre Caslon Text
    fontSize: 21px
    fontWeight: 700
    lineHeight: 1.25
  note-italic:
    fontFamily: Libre Caslon Text
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.2
  data:
    fontFamily: Libre Franklin
    fontSize: 12px
    fontWeight: 600
    letterSpacing: 0.06em
  label-caps:
    fontFamily: Libre Franklin
    fontSize: 11px
    fontWeight: 700
    letterSpacing: 0.14em
rounded:
  none: 0px
  map: 3px
  tab: 6px
  pill: 18px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  gutter: 56px
  margin: 64px
components:
  page:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    width: 1048px
    padding: 64px
  cover:
    backgroundColor: "{colors.cover}"
  species-account:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.species-name}"
    padding: 14px
  species-account-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  bird-vignette:
    backgroundColor: "{colors.wash}"
    size: 92px
  range-map:
    backgroundColor: "{colors.sea}"
    rounded: "{rounded.map}"
    size: 52px
  range-key-home:
    backgroundColor: "{colors.range-home}"
    size: 9px
  range-key-family:
    backgroundColor: "{colors.range-family}"
    size: 9px
  range-key-town:
    backgroundColor: "{colors.range-town}"
    size: 9px
  range-key-fun:
    backgroundColor: "{colors.range-fun}"
    size: 9px
  thumb-tab-all:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.on-secondary}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.tab}"
    width: 34px
    height: 72px
  thumb-tab-open:
    backgroundColor: "{colors.ochre}"
    textColor: "{colors.on-secondary}"
  thumb-tab-done:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
  button-add:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.pill}"
    height: 36px
  abundance-bar:
    backgroundColor: "{colors.secondary}"
    height: 16px
---

## Overview

This look follows a page from a pocket field guide to birds. A guide page is built for a fast look-up with one hand: thumb tabs on the outer edge, a running head with a thick rule, and then a grid of short species accounts. Each account has the same parts in the same places: a small painting with a plate number on it, a bold common name, one line of data, and a tiny range map on the outside.

The to-do app is mapped onto that grid. A task is a species. Ticking it is ticking the bird off your life list. Personality: precise, bookish, friendly.

## Colors

- **Surface `#fbfaf4`:** coated guide paper. **Primary `#1f262b`:** blue-black text ink and the Add pill.
- **Secondary `#b3261e`:** the red pencil tick, the abundance bar and the "Done" thumb tab. **Muted `#56616a`:** captions and ticked-off names.
- **Slate `#35474f`** and **ochre `#7a5612`:** the other two thumb tabs.
- **Wash `#e6eee9`:** the pale watercolour blob behind each bird.
- **Range colours:** home green `#2e7d4f`, family violet `#8a4fa3`, town orange `#c9622b`, fun blue `#2f6fb0`. Each tag has one colour, shown both as the patch on the range map and as a 9px key square before the tag name.
- **Sea `#d3e3ec`:** water on the range map. **Cover `#2c3a33`:** the dark green cloth around the page.

## Typography

**Libre Caslon Text** is the book face: the title at 84px (first word bold roman, second word regular italic, as a guide sets common and Latin names), species names at 21px bold, and all captions in 13px italic. **Libre Franklin** is the data face: 11 to 12px, semi-bold or bold, tracked capitals for labels, tabular figures for times. A ticked-off name changes from bold roman to regular italic; it is not struck through.

## Layout

A single page 1048px wide with a 64px inner margin and a soft gutter shadow on the left, and a stack of page edges on the right. The running head is a two-column grid: date and title on the left, count and the month bar on the right, closed by a 3px rule. Under it is one full-width pencilled note line (the add form), then the accounts in **two columns** with a 56px gutter and a hairline centre rule. Each account is a six-column grid: painting 92px, tick box 30px, time, tag, range map 52px, delete 26px; the name spans the two middle columns above the data line.

The three filters leave the flow entirely: they are vertical thumb tabs fixed to the right edge of the page, 34px wide, and the pressed one sticks out to 44px. Under 860px the page goes full-bleed, accounts become one column and the tabs turn into three horizontal tabs above the list.

## Shapes

Mostly square: tick boxes are 18px squares, range maps are 3px-radius squares, rules are hairlines. Round shapes mark things that are not paper: the uneven watercolour blob (border-radius 50% 46% 52% 44%), the plate-number bubble, and the pill buttons. Thumb tabs are rounded only on the outer side.

## Components

- **Bird paintings:** four small inline SVG birds drawn flat (a perched thrush, a swimming duck, an owl facing front, a hawk seen from below), cycled by row.
- **Range map:** a 52px square with an invented landmass cut out of a sea-blue overlay and one coloured ellipse placed by row.
- **Tick box:** a white square in a 30px target; when done, an oversized red pencil tick that breaks out of the box.
- **Abundance bar (meter):** twelve month cells labelled J to D with a thin grey line through them; the done share is a thick red bar with a rounded end.
- **Flight silhouettes:** three hawks of decreasing size beside the title.
- **Footer:** an outlined pill for Clear done, an italic note, and the page number at the outer corner.

## Do's and Don'ts

- Do keep every account identical in structure; a guide is a grid.
- Do tie tag colour to the range map patch and the key square, and nowhere else.
- Do put filters on the page edge as thumb tabs on wide screens.
- Don't strike through done items; switch the name to italic grey and tick the box.
- Don't use photos or realistic illustrations; the birds are flat, small and drawn in a few shapes.
- Don't add card backgrounds or shadows to accounts.
