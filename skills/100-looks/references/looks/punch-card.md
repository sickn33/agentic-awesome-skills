---
version: alpha
name: Punch Card
description: A deck of 80 column punched cards. Each record is one manila card with a cut corner, fields ruled into columns, a strip of printed digits with punched holes, and "done" shown as a hole punched through the card.
colors:
  primary: "#a3301f"
  on-primary: "#f4ead0"
  surface: "#ead9ad"
  surface-edge: "#d3bf8b"
  on-surface: "#2a2118"
  print: "#6b4c2e"
  desk: "#27302f"
  on-desk: "#c9d2cf"
  hole: "#131918"
  key: "#3b4443"
  tab: "#b9a777"
  focus: "#0b2e8a"
typography:
  display:
    fontFamily: Barlow Condensed
    fontSize: 104px
    fontWeight: 700
    lineHeight: 0.8
    letterSpacing: 0.01em
  label-caps:
    fontFamily: Barlow Condensed
    fontSize: 15px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.16em
  body:
    fontFamily: Share Tech Mono
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: 0.05em
  field-caption:
    fontFamily: Share Tech Mono
    fontSize: 9px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0.04em
rounded:
  none: 0px
  key: 5px
  tab: 7px
spacing:
  column: 12px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  card-gap: 5px
  corner-cut: 20px
components:
  page:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.on-desk}"
    typography: "{typography.body}"
    padding: 32px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: 8px
  card-field-caption:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.print}"
    typography: "{typography.field-caption}"
  card-edge:
    backgroundColor: "{colors.surface-edge}"
    textColor: "{colors.on-surface}"
    height: 1px
  card-title:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.display}"
  punch-hole:
    backgroundColor: "{colors.hole}"
    textColor: "{colors.on-primary}"
    width: 18px
    height: 44px
  key-button:
    backgroundColor: "{colors.key}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.key}"
    height: 40px
    padding: 0 18px
  divider-tab:
    backgroundColor: "{colors.tab}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.tab}"
    height: 30px
  divider-tab-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.tab}"
    height: 40px
  focus-ring:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.on-primary}"
    width: 3px
---

## Overview

This look follows a real object: the 80 column punched card that fed mainframes. The screen is a dark machine-room desk with manila cards lying on it. Nothing is a "list row": every record is its own card with the top-left corner cut off, a line of capital letters printed along the top edge, fields divided by thin vertical rules with column ranges as captions, and under that a strip of tiny printed digits with rectangular holes punched in it. A record is finished when a hole is punched through its first column, a red stripe runs along its top edge and the card is pushed a little out of the deck.

## Colors

- **Surface (#ead9ad):** manila card stock. Every card uses it; a 1px inset line of **surface-edge (#d3bf8b)** gives the cut edge.
- **On-surface (#2a2118):** black-brown ink of the printed top line.
- **Print (#6b4c2e):** the brown pre-printed ink of digits, rules and field captions. Never use it for task text.
- **Primary (#a3301f):** card-stripe red. Used only for the big printed title, the pressed divider tab, the tag field and the top stripe of a done card. **On-primary (#f4ead0)** is the text on it.
- **Desk (#27302f)** with **on-desk (#c9d2cf)** text: the dark surface behind the cards. **Hole (#131918)** is the desk seen through a punched hole.
- **Key (#3b4443):** the grey plastic of keypunch keys (buttons). **Tab (#b9a777):** darker card stock for divider tabs. **Focus (#0b2e8a):** blue outline with a white halo.

## Typography

Two families. **Share Tech Mono** prints everything that a machine would print: task text, times, numbers, always in capitals with 0.05em tracking so it sits on a column grid. **Barlow Condensed 700** is the pre-printed ink: the title at 104px with 0.8 line height in red, and small tracked captions (15px, 0.16em). Field captions are 9px mono and show column ranges such as "3-44", not words.

## Layout

Two columns on wide screens: a 352px left column holding the master card (date, title, counter, meter), a blank card for the add form and the keys; the right column is the deck. Cards are stacked with a 5px gap, never joined into one table. Each card is a grid: a 52px punch column, then number, text, time and tag fields in the top line, and a 38px digit strip below. Everything sits on a 12px column: digit tiles are 12px wide and holes are 6px wide, centred in a column. On phones it becomes one column and the number, time and tag move to a second ruled line.

## Shapes

Square corners everywhere on card stock. The one shape that matters is the 20px diagonal cut on the top-left corner of every card (30px on the master card), made with a clip-path polygon. Holes are upright rectangles, taller than wide (6 by 10 in strips, 18 by 44 for the done punch). Only plastic parts are rounded: keys 5px, divider tabs 7px on top corners.

## Components

- **Card:** manila rectangle with cut corner, 1px inset edge, top line of fields ruled by 1px vertical lines in print brown, each with a 9px column-range caption, and a strip of printed 0, 1 and 2 digit rows. Hole positions in the strip shift per card so no two cards match.
- **Done punch (checkbox):** an outlined 18 by 44 punch position at the far left, in a target that fills the punch column (at least 48px wide). Checked: filled with the hole colour with a hard inner shadow. The whole card then gets a 5px red top stripe and shifts 16px to the right.
- **Progress meter:** one outlined punch position per record in a row between two rules; finished ones are punched solid. No bar, no percentage.
- **Counter:** two boxed numbers with a 3px top rule, captions between them.
- **Add form:** a blank card; the input is a mono line over faint column ticks with a 2px bottom rule; the button is a grey key with a 4px hard bottom shadow that presses down 3px.
- **Filters:** divider tabs above the deck; the pressed tab is red and taller.
- **Delete:** a 30px square outlined box with an x, fills red on hover.

## Do's and Don'ts

- Do keep every record as a separate card with the cut corner; do not merge them into a ruled table.
- Do mark state with holes and stripes; do not use ticks, strike-through or pills.
- Do keep text in capitals on the mono face; do not use lower case on a card.
- Do keep red rare: title, pressed tab, tag, done stripe.
- Don't round card corners, add soft shadows or gradients to card stock.
- Don't place holes off the 12px column grid.
