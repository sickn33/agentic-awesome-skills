---
version: alpha
name: Takeaway Menu
description: A three-panel folded takeaway leaflet held to a fridge door by a magnet. A loud red cover, numbered dishes with dot leaders to the price, section bands and a cut-out coupon.
colors:
  primary: "#C8101E"
  on-primary: "#FFFFFF"
  secondary: "#FFD60A"
  on-secondary: "#161412"
  tertiary: "#0A6B35"
  neutral: "#FFFDF4"
  ink: "#161412"
  muted: "#55504A"
  biro: "#1B3FC0"
  coupon: "#FFF3A6"
  row-rule: "#D9D3C2"
  fridge: "#B9BEC3"
  focus: "#0B46D8"
typography:
  cover-title:
    fontFamily: Anton
    fontSize: 150px
    fontWeight: 400
    lineHeight: 0.86
    letterSpacing: 0.01em
  band:
    fontFamily: Anton
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0.1em
  dish-number:
    fontFamily: Anton
    fontSize: 23px
    fontWeight: 400
    lineHeight: 1.1
  dish-name:
    fontFamily: Archivo Narrow
    fontSize: 19px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: 0.01em
  dish-note:
    fontFamily: Archivo Narrow
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.25
  strapline:
    fontFamily: Archivo Narrow
    fontSize: 15px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: 0.16em
rounded:
  none: 0px
  full: 9999px
spacing:
  leaflet-max: 1080px
  panel-padding: 26px
  column-gap: 52px
  row-padding: 12px
  band-height: 44px
  gap: 6px
components:
  cover-panel:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    padding: "{spacing.panel-padding}"
  cover-title:
    textColor: "{colors.secondary}"
    typography: "{typography.cover-title}"
  date-strap:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.secondary}"
    typography: "{typography.strapline}"
  starburst-count:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    size: 112px
  inside-panel:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    padding: "{spacing.panel-padding}"
  section-band:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.band}"
  filter-band:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-primary}"
    typography: "{typography.band}"
    height: "{spacing.band-height}"
  filter-band-pressed:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
  dish-row:
    textColor: "{colors.ink}"
    typography: "{typography.dish-name}"
    padding: "{spacing.row-padding}"
  dish-row-done:
    textColor: "{colors.muted}"
  dish-number:
    textColor: "{colors.primary}"
    typography: "{typography.dish-number}"
  dish-number-done:
    textColor: "{colors.biro}"
    rounded: "{rounded.full}"
  dish-note:
    textColor: "{colors.muted}"
    typography: "{typography.dish-note}"
  row-divider:
    backgroundColor: "{colors.row-rule}"
    height: 1px
  order-input:
    backgroundColor: "{colors.on-primary}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: 44px
  button-add:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    rounded: "{rounded.none}"
    height: 44px
  coupon:
    backgroundColor: "{colors.coupon}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  button-clear:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.none}"
    height: 40px
  fridge-door:
    backgroundColor: "{colors.fridge}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    width: 3px
---

## Overview

This look follows a real object: the folded takeaway menu that comes through the letterbox and ends up under a fridge magnet. It is a sheet folded in three. The first panel is the cover: solid red, a huge slanted yellow title with a hard black shadow, a starburst with the offer, a row of chillies. The other two panels are white and dense: black bands, a green section header, numbered dishes with dotted leaders running to a price, and a coupon to cut out in the corner.

It is loud, cheap and cheerful, printed in four flat colours with no gradients on the paper. Someone has gone over it with a blue biro, circling numbers and crossing dishes out.

## Colors

- **Primary (#C8101E):** takeaway red. The cover panel, dish numbers, the Clear done button. White **on-primary** text.
- **Secondary (#FFD60A):** yellow for the title, the starburst, the Add button and the pressed band. Always with black **on-secondary** text.
- **Tertiary (#0A6B35):** green, for the section header band only.
- **Neutral (#FFFDF4):** the white inside panels. **Ink (#161412):** black bands, dish names, borders, hard shadows.
- **Muted (#55504A):** dish notes and crossed-out dishes. **Row-rule (#D9D3C2):** the hairline under each dish.
- **Biro (#1B3FC0):** the only hand-made colour. Ticks, the ring round a finished number, the line through a finished dish.
- **Coupon (#FFF3A6):** pale yellow inside the dashed coupon. **Fridge (#B9BEC3):** brushed steel behind the leaflet. **Focus (#0B46D8):** focus ring (white on the red panel).

## Typography

**Anton** does all the shouting, always upper case: the 150px cover title set at 0.86 line height, one word per line, the second word indented; 20 to 26px for bands, buttons and labels; 23px red dish numbers. **Archivo Narrow** does the reading: bold 19px capitals for dish names and prices, italic 15px lower case for the note under a dish, bold spaced 15px capitals for the date strap. Prices use tabular figures.

## Layout

Three equal panels in one row, 1080px wide at most, with a soft fold line between them. Panel one is the cover and runs full height: date strap, title, starburst overlapping the title's right side, chilli row, a black and yellow chequer strip, then the order box at the foot. Panels two and three share one black filter band across their top and one green section band, then the dishes flow in two columns, one per panel, with a 52px gap over the fold.

A dish is one line: tick box, red number, bold name, dotted leader, price, delete. Its note sits on a second line under the name. Dishes are separated by a hairline with 12px above and below. The coupon is bottom right of the last panel. A round red magnet overlaps the top edge of the cover.

Under 860px the leaflet unfolds into one column: cover, order box, band, dishes in a single column, coupon.

## Elevation & Depth

Print is flat. Depth appears in three places only: hard offset shadows with no blur (4px black behind the title, 3px behind the coupon button), the fold lines drawn as a narrow dark and light pair, and real soft shadows under the leaflet and the magnet.

## Shapes

Square corners everywhere on the paper. Exceptions are things that are not rectangles in print: the 12-point starburst built from three rotated squares, the chillies, the biro ring round a number, and the magnet.

## Components

- **Tick box:** an 18px black square in a 28px target. Checked, a biro tick overshoots it.
- **Dish done:** name and price go grey with a 2.5px biro line through them, and the red number gets a tilted biro ring.
- **Chilli row (progress):** one chilli per task. Dark outline chillies turn solid yellow with a green stalk from the left as tasks are done.
- **Starburst (counter):** the open number in 46px Anton, the rest in small bold capitals, turned 12 degrees.
- **Filter band:** three equal black cells. Pressed is yellow with a 6px red bar along the bottom.
- **Order box:** white input with a 3px black border joined to a yellow Add button.
- **Coupon:** 3px dashed border, scissors on the top edge, red button with a hard shadow that presses down.

## Do's and Don'ts

- Do keep the cover one flat red and let the title take a third of it.
- Do run a dotted leader from every dish name to its price.
- Do number every dish in red Anton.
- Don't use soft shadows, gradients or rounded cards on the paper.
- Don't add a fifth print colour. Blue belongs to the biro alone.
- Don't centre the dishes. Menus are left aligned with prices on the right.
