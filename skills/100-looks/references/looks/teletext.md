---
version: alpha
name: Teletext
description: A broadcast teletext page. Fifty-two character columns on black, eight flat colours, a double-height headline on a blue band, index lines that end in three digit page numbers, and four coloured keys along the bottom.
colors:
  primary: "#ffff00"
  background: "#000000"
  on-background: "#ffffff"
  band: "#0000d0"
  cyan: "#00ffff"
  green: "#00f000"
  magenta: "#ff5cff"
  red: "#ff2a2a"
typography:
  headline:
    fontFamily: Bitcount Grid Double
    fontSize: 60px
    fontWeight: 400
    lineHeight: 1.62
    letterSpacing: 0.04em
  body:
    fontFamily: Bitcount Single
    fontSize: 24px
    fontWeight: 400
    lineHeight: 1.35
  body-phone:
    fontFamily: Bitcount Single
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.35
rounded:
  none: 0px
spacing:
  row: 32px
  half-row: 16px
  third-row: 11px
  column: 1ch
  page-width: 52ch
components:
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-background}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    width: 52ch
  headline-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.primary}"
    typography: "{typography.headline}"
    height: 97px
  section-band:
    backgroundColor: "{colors.cyan}"
    textColor: "{colors.background}"
    typography: "{typography.body}"
  index-line:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-background}"
    typography: "{typography.body}"
  index-line-alternate:
    backgroundColor: "{colors.background}"
    textColor: "{colors.cyan}"
  index-line-done:
    backgroundColor: "{colors.background}"
    textColor: "{colors.green}"
  index-tag:
    backgroundColor: "{colors.background}"
    textColor: "{colors.magenta}"
  entry-line:
    backgroundColor: "{colors.band}"
    textColor: "{colors.primary}"
    typography: "{typography.body}"
  entry-button:
    backgroundColor: "{colors.on-background}"
    textColor: "{colors.background}"
  key-red:
    backgroundColor: "{colors.background}"
    textColor: "{colors.red}"
  key-red-pressed:
    backgroundColor: "{colors.red}"
    textColor: "{colors.background}"
  key-green-pressed:
    backgroundColor: "{colors.green}"
    textColor: "{colors.background}"
  key-yellow-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.background}"
---

## Overview

This look follows a real object: a teletext page as a television showed it. The whole screen is one grid of text rows on black. There are no cards, no borders, no rounded corners and no shadows. Structure comes from only three tools the real system had: a change of text colour, a full-width coloured band behind a row, and chunky mosaic blocks. The page starts with "P100" and the date, then a blue band with a double-height yellow headline and a tick drawn from green blocks. Items read like an index: time, title, section, then a three digit page number at the right edge. The four coloured keys of the remote control sit along the bottom.

## Colors

Eight flat colours and nothing between them. No tints, no gradients, no transparency.

- **Background (#000000):** the tube. Most rows have no background at all.
- **On-background (#ffffff):** default text and the hollow tick box.
- **Primary (#ffff00):** yellow for the headline, times, numbers in the counter and the footer note.
- **Band (#0000d0):** blue full-width bands behind the headline, the entry line and the last row; also unlit meter blocks.
- **Cyan (#00ffff):** every second index line, the section band (with black text), the fourth key.
- **Green (#00f000):** done. A done line turns green and its block is filled. Also the lit meter blocks.
- **Magenta (#ff5cff):** the section tag of an item. **Red (#ff2a2a):** the first key and the delete cross.

Coloured backgrounds always carry black text, except blue, which carries yellow or white.

## Typography

One pixel face in one size: **Bitcount Single** at 24px (16px on phones), line height 1.35, never bold, never italic. All positions are counted in `ch` so text falls on a character grid of about 52 columns (40 on a phone). The only large text is the headline in **Bitcount Grid Double** at 2.5 times the body size, stretched 1.45 times vertically to copy the double-height attribute, on a band exactly three rows tall.

## Layout

A single centred column 52ch wide. Every block is a whole number of rows tall and gaps are a half row or a full row. Order from the top: page number and date; headline band; a one-third-row strip of small cyan blocks; counter on the left with the block meter on the right; a cyan section band; the index lines; the blue entry line; the row of coloured keys; a blue footer band. An index line is a fixed set of columns: 3ch tick block, 6ch time, flexible title, 7ch tag, 4ch page number right aligned, 3ch delete. On a phone the tag drops under the time so the title keeps its width.

## Shapes

Rectangles only. Radius is always 0. Mosaic blocks are solid rectangles with a small black gap between neighbours. The tick in the headline band is five blocks on a 5 by 4 grid. No lines or outlines are drawn except the 0.3ch white frame of an unticked block.

## Components

- **Index line (row):** no background. Time in yellow, title white (cyan on even lines), tag magenta, page number white counted 101, 102, 103 and so on from the row order.
- **Tick block (checkbox):** a hollow white square about one character wide. Its target fills the 3ch tick column and the full row, never less than 24 by 24px. Ticked: solid green, and the whole line turns green. No strike-through.
- **Progress meter:** one block per item with gaps, blue when open and green when done.
- **Entry line (add form):** blue band; label in yellow followed by a white block that flashes once a second (stopped under reduced motion); input in white with a cyan placeholder; the button is a white block with black text.
- **Coloured keys (filters and clear):** red, green, yellow, cyan labels on black, each with a small block of its colour in front. The pressed key becomes a block of its colour with black text.
- **Focus:** 3px white outline, 2px away.

## Do's and Don'ts

- Do keep everything on the row grid and count widths in characters.
- Do use coloured bands and block graphics for emphasis; don't use borders, cards, shadows or rounded corners.
- Do keep to the eight colours; don't add greys, tints or gradients.
- Do end each item with a page number.
- Don't use bold, italics or a second text size other than the double-height headline.
- Don't put white text on red, green, yellow or cyan; use black.
