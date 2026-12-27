---
version: alpha
name: Recipe Card
description: A handwritten landscape recipe card with food stains, lying on a wooden worktop. Printed red rules, blue writing lines, blue-black ink and a red pencil.
colors:
  primary: "#1F2A44"
  secondary: "#93321F"
  tertiary: "#B3261E"
  neutral: "#FBF5E3"
  surface-tab: "#E7D5A6"
  on-surface-tab: "#44371B"
  rule: "#9DBBD8"
  muted: "#5D574E"
  worktop: "#86562F"
  focus: "#0B57D0"
typography:
  display:
    fontFamily: Kalam
    fontSize: 76px
    fontWeight: 700
    lineHeight: 0.9
    letterSpacing: -0.01em
  count:
    fontFamily: Kalam
    fontSize: 50px
    fontWeight: 700
    lineHeight: 1
  body:
    fontFamily: Kalam
    fontSize: 23px
    fontWeight: 400
    lineHeight: 1.15
  meta:
    fontFamily: Kalam
    fontSize: 19px
    fontWeight: 300
    lineHeight: 1.15
  printed-label:
    fontFamily: Georgia
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0.14em
rounded:
  card: 5px
  tab: 9px
  box: 4px
  jug: 16px
spacing:
  line: 48px
  head: 120px
  side-column: 262px
  card-margin: 30px
  gap: 8px
  card-max: 1010px
components:
  card:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
    rounded: "{rounded.card}"
    width: "{spacing.card-max}"
  title:
    textColor: "{colors.primary}"
    typography: "{typography.display}"
  printed-label:
    textColor: "{colors.secondary}"
    typography: "{typography.printed-label}"
  step-row:
    textColor: "{colors.primary}"
    typography: "{typography.body}"
    height: "{spacing.line}"
  step-row-done:
    textColor: "{colors.muted}"
    typography: "{typography.body}"
  step-time:
    textColor: "{colors.primary}"
    typography: "{typography.meta}"
  tag-ring:
    textColor: "{colors.tertiary}"
    rounded: "{rounded.jug}"
  tick-box:
    textColor: "{colors.tertiary}"
    rounded: "{rounded.box}"
    size: 28px
  divider-tab:
    backgroundColor: "{colors.surface-tab}"
    textColor: "{colors.on-surface-tab}"
    rounded: "{rounded.tab}"
    height: 28px
  divider-tab-pressed:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.secondary}"
    height: 34px
  input-line:
    textColor: "{colors.primary}"
    typography: "{typography.body}"
    height: 36px
  button-add:
    textColor: "{colors.primary}"
    rounded: "{rounded.jug}"
    height: 36px
  writing-line:
    backgroundColor: "{colors.rule}"
    height: 1px
  worktop:
    backgroundColor: "{colors.worktop}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    width: 3px
  button-clear:
    textColor: "{colors.tertiary}"
    height: 34px
---

## Overview

This look follows a real object: a handwritten recipe card from a kitchen recipe box. It is a landscape index card, a little crooked on a wooden worktop, with a coffee ring, a grease spot and a splash of sauce. Everything printed on the card is thin red-brown ink. Everything the cook wrote is blue-black pen. Everything marked later is red pencil. Keep those three hands apart and the card reads as real.

The mood is warm, used and practical. The card is never decorated for its own sake: every mark is something a cook would print, write or spill.

## Colors

- **Primary (#1F2A44):** blue-black fountain pen. All handwriting: title, count, steps, times, the Add button outline.
- **Secondary (#93321F):** the printer's red-brown. The head rule, the double column rule, small printed labels, the measuring jug drawing.
- **Tertiary (#B3261E):** red pencil. Ticks, the strike through a finished step, rings round tags, the jug's hatched fill, the Clear done underline. Nothing else.
- **Neutral (#FBF5E3):** cream card stock. The pressed divider tab is the same cream so it joins the card.
- **Surface-tab (#E7D5A6) with on-surface-tab (#44371B):** manila divider tabs that are not pressed.
- **Rule (#9DBBD8):** pale blue writing lines. Lines only, never text.
- **Muted (#5D574E):** the grey of a finished step and of placeholder writing.
- **Worktop (#86562F):** the wood behind the card. **Focus (#0B57D0):** the keyboard focus ring.

Stains are see-through browns and one tomato red laid over the card with a multiply blend, so writing stays readable through them.

## Typography

Two voices. **Kalam** is the cook's hand: bold at 76px for the dish name leaning 1.5 degrees uphill, bold 50px for the big number, regular 23px for steps, light 19px for times. **Georgia italic** in 13px spaced capitals is the printer's voice for the small labels ("Tasks", "New task", the day, the foot note). Never set a printed label in the hand or a step in the serif.

## Layout

One landscape card, at most 1010px wide, turned 0.7 degrees. A 120px head holds the title at the left and the date at the right, both sitting on a full-width red rule. Below the rule the card splits in two: a 262px quantities column and the method column, divided by a double red hairline.

The quantities column stacks the count, the measuring jug and the new-step line. The method column is a ruled list: every row is 48px tall with a blue line under it, and writing sits on the line (align to the row's bottom edge). A row reads tick box, step number with a full stop, step text, time, ringed tag, delete cross.

The three filters are not on the card at all. They are divider tabs standing behind its top right edge.

Under 760px the card stands straight, the column rule goes, the jug shrinks and sits beside the count, and each step puts its time and tag on a second line.

## Elevation & Depth

Only the card is raised: a tight dark shadow plus a wide soft one underneath. Nothing on the card casts a shadow. Tabs sit behind the card and are shaded at their foot where the card covers them.

## Shapes

The card has 5px corners. Hand-drawn things are slightly irregular: the tick box uses four different corner radii and is turned 3 degrees, the Add button is a lopsided pen loop, tags sit in a tilted pencil ellipse. Printed things are exact: straight 1px and 2px rules, a jug drawn with 3px lines, a rounded base and a loop handle.

## Components

- **Tick box:** a 20px pen square inside a 28px target. Checked, a red pencil tick larger than the box swings in from its lower left.
- **Step row done:** text turns muted grey with a 2px red pencil line through it. The number and time fade with it.
- **Measuring jug (progress):** an outline jug with three graduation marks. The red pencil hatching rises from the bottom to the share of steps done.
- **Divider tabs (filters):** spaced serif capitals. Pressed is taller, cream, bold and red-brown. Not pressed is manila and shorter.
- **New-step line:** a printed label, a blue writing line for the input and a pen-loop Add button.
- **Clear done:** red pencil words with a red underline, no box.
- **Stains:** a clipped coffee ring on the lower right corner, a grease spot by the title, five sauce drops in the quantities column.

## Do's and Don'ts

- Do keep three hands: printed red-brown, written blue-black, marked red pencil.
- Do sit handwriting on the blue lines and keep row height fixed.
- Do let stains overlap text, but keep them see-through.
- Don't put steps in boxes, cards or pills. A recipe card has lines, not containers.
- Don't use the red pencil for decoration. It only marks finished work and the one destructive action.
- Don't straighten everything. The card, the title and the tick boxes are each a little off square.
