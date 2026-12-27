---
version: alpha
name: Jam Jar
description: A pantry shelf of homemade jam. Each item is a glass jar with a red gingham cloth lid and a handwritten paper label, standing on wooden shelves against pale green boarding.
colors:
  primary: "#A51C2B"
  on-primary: "#FFFFFF"
  secondary: "#2A2018"
  tertiary: "#A8743F"
  neutral: "#DDE5D3"
  label-paper: "#FBF6E6"
  faded-ink: "#6A5C4E"
  groove: "#C3CEB8"
  shelf-edge: "#7D5229"
  jam-strawberry: "#A3182A"
  jam-apricot: "#D9831C"
  jam-blackcurrant: "#4B1C50"
  jam-gooseberry: "#6F8F1C"
  jam-lemon: "#DCAE12"
  label-apricot: "#874600"
  label-gooseberry: "#48600D"
  label-lemon: "#6B5400"
  note-ink: "#3F4A38"
  focus: "#123A9C"
typography:
  label-title:
    fontFamily: Caveat
    fontSize: 92px
    fontWeight: 700
    lineHeight: 0.82
    letterSpacing: -0.01em
  label-name:
    fontFamily: Caveat
    fontSize: 23px
    fontWeight: 700
    lineHeight: 0.98
  label-detail:
    fontFamily: Caveat
    fontSize: 20px
    fontWeight: 500
    lineHeight: 1.1
  tag-hand:
    fontFamily: Caveat
    fontSize: 22px
    fontWeight: 700
    lineHeight: 1
  printed-caps:
    fontFamily: Georgia
    fontSize: 11px
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: 0.16em
  printed-number:
    fontFamily: Georgia
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1
rounded:
  label: 3px
  jar: 18px
  jar-base: 24px
  big-jar: 30px
  tag-eye: 17px
  full: 9999px
spacing:
  page-max: 1100px
  big-jar-column: 292px
  column-gap: 48px
  jar-min-width: 150px
  jar-height: 194px
  jar-gap: 20px
  shelf-pitch: 258px
  label-inset: 8px
components:
  wall:
    backgroundColor: "{colors.neutral}"
  wall-groove:
    backgroundColor: "{colors.groove}"
    width: 1px
  big-jar-label:
    backgroundColor: "{colors.label-paper}"
    textColor: "{colors.secondary}"
    typography: "{typography.label-title}"
    rounded: "{rounded.label}"
  big-jar-glass:
    rounded: "{rounded.big-jar}"
    width: "{spacing.big-jar-column}"
  big-jar-jam:
    backgroundColor: "{colors.jam-strawberry}"
  jar:
    backgroundColor: "{colors.jam-strawberry}"
    rounded: "{rounded.jar}"
    height: "{spacing.jar-height}"
  jar-apricot:
    backgroundColor: "{colors.jam-apricot}"
  jar-label-apricot-print:
    backgroundColor: "{colors.label-paper}"
    textColor: "{colors.label-apricot}"
  jar-blackcurrant:
    backgroundColor: "{colors.jam-blackcurrant}"
  jar-gooseberry:
    backgroundColor: "{colors.jam-gooseberry}"
  jar-label-gooseberry-print:
    backgroundColor: "{colors.label-paper}"
    textColor: "{colors.label-gooseberry}"
  jar-lemon:
    backgroundColor: "{colors.jam-lemon}"
  jar-label-lemon-print:
    backgroundColor: "{colors.label-paper}"
    textColor: "{colors.label-lemon}"
  jar-label:
    backgroundColor: "{colors.label-paper}"
    textColor: "{colors.secondary}"
    typography: "{typography.label-name}"
    rounded: "{rounded.label}"
  jar-label-done:
    textColor: "{colors.faded-ink}"
  jar-label-detail:
    textColor: "{colors.secondary}"
    typography: "{typography.label-detail}"
  jar-label-number:
    textColor: "{colors.primary}"
    typography: "{typography.printed-number}"
  printed-caps:
    textColor: "{colors.primary}"
    typography: "{typography.printed-caps}"
  shelf:
    backgroundColor: "{colors.tertiary}"
    height: 12px
  shelf-underside:
    backgroundColor: "{colors.shelf-edge}"
    height: 3px
  string-tag:
    backgroundColor: "{colors.label-paper}"
    textColor: "{colors.secondary}"
    typography: "{typography.tag-hand}"
    rounded: "{rounded.tag-eye}"
    height: 34px
  string-tag-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  button-add:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    size: 50px
  button-clear:
    backgroundColor: "{colors.label-paper}"
    textColor: "{colors.primary}"
    rounded: "{rounded.tag-eye}"
    height: 36px
  foot-note:
    textColor: "{colors.note-ink}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    width: 3px
---

## Overview

This look follows a real object: jars of homemade jam with gingham cloth lids and handwritten labels, lined up on pantry shelves. The list is not a list. Every item is its own jar standing on a wooden shelf, and its text is the handwriting on the jar's paper label. A jar still to do is full of jam. A finished jar has been scraped empty and its lid sits askew. One big jar at the side carries the title on its label and fills with jam as items are finished.

The mood is homely, careful and a little proud, like a shelf someone stocked themselves.

## Colors

- **Primary (#A51C2B):** gingham and preserve red. Lid checks, label frame lines, small printed capitals, the round Add seal, the pressed tag. White **on-primary** text.
- **Secondary (#2A2018):** brown-black pen ink for every handwritten word.
- **Tertiary (#A8743F):** shelf wood, with **shelf-edge (#7D5229)** for its underside.
- **Neutral (#DDE5D3):** pale green boarded wall, with **groove (#C3CEB8)** lines every 60px.
- **Label-paper (#FBF6E6):** cream label stock for jar labels, string tags and the blank label.
- **Faded-ink (#6A5C4E):** finished labels and placeholder writing.
- **Jam colours:** the category decides the flavour. Strawberry (#A3182A), apricot (#D9831C), blackcurrant (#4B1C50), gooseberry (#6F8F1C), lemon (#DCAE12). The label's frame line and printed capitals use a darker ink of the same flavour (**label-apricot**, **label-gooseberry**, **label-lemon**; strawberry and blackcurrant are dark enough already).
- **Note-ink (#3F4A38):** the small note printed on the wall. **Focus (#123A9C):** focus ring.

Glass is never a flat colour: it is a see-through pale blue-white with a bright streak down the left edge and a softer one near the right.

## Typography

**Caveat** is the handwriting: bold 92px for the title on the big jar, bold 23px centred for each jar's name, medium 20px for the time, bold 22px on string tags. **Georgia** is the printing on the label stock: 11px spaced capitals in red for the date and "New task", italic 12px for "No. 3", 10.5px spaced capitals for the flavour name. Handwriting is centred on labels, as people write them.

## Layout

Two columns on a 1100px page with a 48px gap. The left column, 292px wide, holds the big jar (392px tall, lid on top, label across the middle) and under it a blank label for adding an item. The right column is the shelving: three string tags above, then jars in a grid that fills each row with as many 150px-minimum jars as fit, 20px apart.

Every jar is exactly 194px tall so that all jars in a row stand on the same board. A shelf board is drawn every 258px, directly under the jar bases, and runs the full width of the column whether or not the row is full. Lids rise 27px above each jar into the gap below the shelf above.

Inside a label: number top left, delete top right, the name centred in the middle (four lines at most), then tick box, time and flavour along the bottom.

Under 820px everything stacks: big jar centred, blank label, tags, then two jars per row.

## Elevation & Depth

Things touch the shelf, so shadows are short and directly underneath. Labels have a 1px contact shadow on the glass. The blank label and tags have a slightly longer shadow because they hang free. No floating cards.

## Shapes

Jars have 18px shoulders and a 24px base, with a 2px white glass edge. Lids are gingham cloth cut to a flared shape with a pinked zigzag hem and a string line across. Labels are near-square with 3px corners and a thin frame line set 3px inside the edge, and some are stuck on about one degree crooked. String tags are rounded at the eyelet end only and each hangs at its own small angle.

## Components

- **Jar (list item):** glass, jam of the category colour up to an 8 percent air gap, cloth lid, paper label.
- **Jar done:** jam drops to the bottom 12 percent with two smears left on the glass, the lid tips 13 degrees and slides right, the name is struck through in pen and fades, the tick box holds a pen tick.
- **Tick box:** 20px hand-drawn square in a 28px target on the label's lower left.
- **Big jar (progress and title):** jam height equals the share done, from a 6 percent base to 88 percent. Its double-framed label carries date, title and count.
- **String tags (filters):** cream tag with a punched eyelet. Pressed is solid red with white writing.
- **Blank label (add form):** red frame, printed "New task", a dotted writing line, and a 50px round red seal as the Add button.
- **Clear done:** a cream string tag with red writing.

## Do's and Don'ts

- Do make every item a separate object with its own lid and label.
- Do keep all jars one height and put a shelf under every row.
- Do let colour carry the category through the jam, never through badges.
- Do keep handwriting on paper only. Nothing is written on glass or wood.
- Don't put text over the gingham. It is cloth, not a background for words.
- Don't turn the shelves into cards, panels or a table.
