---
version: alpha
name: Floor Mosaic
description: A to-do app laid as a floor mosaic. The title is set in small tiles, each task is a tile-bordered panel of its own width, and finishing one glazes the whole panel.
colors:
  primary: "#1f3f5b"
  ink: "#1f2a33"
  stone: "#efe7d3"
  cream: "#fbf6e8"
  grout: "#8d8373"
  teal: "#14574f"
  terra: "#a4462a"
  ochre: "#c8901f"
  rose: "#8c3b55"
  olive: "#5c6b2a"
typography:
  panel-text:
    fontFamily: Marcellus
    fontSize: 27px
    fontWeight: 400
    lineHeight: 1.15
  date:
    fontFamily: Marcellus
    fontSize: 26px
    fontWeight: 400
    lineHeight: 1.2
  figure:
    fontFamily: Marcellus
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1
  tag:
    fontFamily: Figtree
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.2em
rounded:
  none: 0px
spacing:
  tile: 14px
  sm: 8px
  md: 14px
  lg: 28px
  panel: 176px
components:
  floor:
    backgroundColor: "{colors.stone}"
    textColor: "{colors.ink}"
    padding: 28px
  panel:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ink}"
    typography: "{typography.panel-text}"
    height: 176px
  panel-town-done:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.cream}"
  panel-home-done:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.cream}"
  panel-fun-done:
    backgroundColor: "{colors.terra}"
    textColor: "{colors.cream}"
  panel-family-done:
    backgroundColor: "{colors.rose}"
    textColor: "{colors.cream}"
  panel-new-done:
    backgroundColor: "{colors.olive}"
    textColor: "{colors.cream}"
  meter-tile:
    backgroundColor: "{colors.ochre}"
    textColor: "{colors.ink}"
    height: 30px
  grout:
    backgroundColor: "{colors.grout}"
---

## Overview

This look is a laid floor: thousands of small squares, a border round the edge, a name set in tiles and larger panels of different sizes. Open panels are pale inside a coloured border; a finished panel is glazed in its border colour all over.

Personality: solid, old, patient.

## Colors

- **Stone `#efe7d3`** field and **grout `#8d8373`** joints.
- Panel colours follow the tag: **primary `#1f3f5b`** town, **teal `#14574f`** home, **terra `#a4462a`** fun, **rose `#8c3b55`** family, **olive `#5c6b2a`** new.
- **Cream `#fbf6e8`** plaques, **ink `#1f2a33`** text, **ochre `#c8901f`** progress and strike line.

## Typography

**Marcellus**, an inscription face, for names, figures and controls. **Figtree** for tags and typed input.

## Layout

A 1120px floor with a tiled border. Title panel left, date and count right, then filters and add bar, then a 12 column grid where panels span 6, 6, 4, 4, 4, 5 and 7, repeating. One column under 900px.

## Shapes

Only squares. Grout is two crossed linear gradients; borders are a checker `border-image`.

## Components

- **Title:** "TO DO" drawn as individual tiles in an inline SVG.
- **Checkbox:** a block of four tiles; done turns them gold.
- **Meter:** one large tile per task, gold when done.
- **Panel:** number tile, tag, time, centred name, checkbox and delete.

## Do's and Don'ts

- Do keep text on flat glaze, not across busy tiles.
- Do vary panel widths.
- Don't round any corner.
- Don't use soft shadows between panels.
