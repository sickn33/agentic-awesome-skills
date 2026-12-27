---
version: alpha
name: Patchwork Quilt
description: A to-do app sewn as a patchwork quilt. Every part is a block of its own fabric and finished tasks get a sewn button and a cross-stitch.
colors:
  primary: "#2c4a78"
  muslin: "#f8f0df"
  ink: "#2a2140"
  muted: "#55496b"
  red: "#a92f2f"
  thread: "#fff8e8"
  gold: "#d9a441"
  sage: "#6f8f6a"
  button: "#c24a3f"
  plum: "#4a3b6b"
  teal: "#2e6f73"
typography:
  title:
    fontFamily: Fraunces
    fontSize: 68px
    fontWeight: 900
    lineHeight: 0.95
  count:
    fontFamily: Fraunces
    fontSize: 52px
    fontWeight: 900
    lineHeight: 1.1
  task:
    fontFamily: Fraunces
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.2
  stitched:
    fontFamily: Nunito Sans
    fontSize: 15px
    fontWeight: 800
    lineHeight: 1.3
  tag:
    fontFamily: Nunito Sans
    fontSize: 11px
    fontWeight: 800
    lineHeight: 1.3
    letterSpacing: 0.1em
rounded:
  patch: 6px
  button: 999px
spacing:
  gap: 4px
  sm: 10px
  md: 18px
  block: 248px
components:
  patch:
    backgroundColor: "{colors.muslin}"
    textColor: "{colors.ink}"
    typography: "{typography.task}"
    rounded: "{rounded.patch}"
  patch-muted:
    backgroundColor: "{colors.muslin}"
    textColor: "{colors.muted}"
    typography: "{typography.tag}"
  count-patch:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.thread}"
    typography: "{typography.stitched}"
  add-button:
    backgroundColor: "{colors.red}"
    textColor: "{colors.thread}"
    typography: "{typography.stitched}"
    height: 52px
  clear-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.thread}"
    typography: "{typography.stitched}"
    height: 48px
  filter:
    backgroundColor: "{colors.muslin}"
    textColor: "{colors.ink}"
    typography: "{typography.stitched}"
    rounded: "{rounded.button}"
    height: 48px
  gold-fabric:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ink}"
  sage-fabric:
    backgroundColor: "{colors.sage}"
  plum-fabric:
    backgroundColor: "{colors.plum}"
  teal-fabric:
    backgroundColor: "{colors.teal}"
  sewn-button:
    backgroundColor: "{colors.button}"
---

## Overview

A quilt is a grid of equal blocks, each cut from a different cloth, joined and stitched. Each task is a block with a plain patch for its words. The title, the entry field, the filters and the clear button are blocks too, so there is no header bar and no toolbar.

## Colors

Deep blue `#2c4a78` binding, muslin `#f8f0df` patches, and printed cloths in red, gold, sage, plum and teal. Text always sits on muslin or a solid patch.

## Typography

**Fraunces** for the title, count and task names. **Nunito Sans** heavy for times, tags and buttons.

## Layout

Four equal columns of about 248px; the header takes two. Tasks follow in order, then entry, filters and clear. Two columns under 820px. Task names are centred in their patches, time bottom left, tag bottom right.

## Shapes

Square blocks, slightly rounded patches, dashed stitching lines inset on patches and around the binding, round sewing buttons.

## Components

- **Fabrics:** gingham, dots, diagonal stripe, check, scallop, ticking and triangles, all drawn with gradients.
- **Checkbox:** a stitched ring; done is a red four-hole button.
- **Done block:** large dashed cross-stitch over the patch and a line through the name.
- **Meter:** a strip of red and blue pieces.

## Do's and Don'ts

- Do give neighbouring blocks different cloth.
- Do keep patches plain.
- Don't set text straight on a print.
- Don't turn it into a single column of rows.
