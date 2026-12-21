---
name: dollar-bill-texture-shader-figma
description: "Apply banknote-style engraving to photos with a Figma effect or WGSL. Use for fine intaglio hatching, looping guilloche and selective or full-color prints."
category: content
risk: safe
source: self
source_type: self
date_added: "2026-12-16"
author: sickn33
tags: [figma, wgsl, engraving, shaders]
license: MIT
license_source: "https://github.com/sickn33/agentic-awesome-skills/pull/3276"
---

# Dollar Bill Texture Shader for Figma

## When to Use

Use this for engraving an existing image or implementing its shader controls. For general Figma layout work, use a design workflow.

Use [Praveen Kumar’s Community example](https://www.figma.com/community/file/1686908159036705400/dollar-bill-texture-shader) as the visual reference. The bundled code is an independent interpretation. The cover’s white title card, logo and four-panel layout belong to the presentation. Keep the requested subject and composition.

## Art direction

- Aim for a print that reads as a photograph at a distance and resolves into fine ink strokes up close. Use one dark ink and one warm paper. Start with navy #173755 on ivory #EAE3D2.
- Leave paper visible in the highlights. Run gently curved parallel lines through midtones. Widen them in shadow and introduce a crossing family gradually. Keep thin architectural edges and facial landmarks distinct.
- Weave faint interlocking curves through open areas such as sky. Let them recede over the subject. Add subtle paper grain and sparse breaks in the ink. Keep both fixed to the layer.
- For selective color, sample the source hue before converting to luminance. Measure circular hue distance, feather the boundary and suppress near-neutral pixels. Tint the strokes while retaining their density. If two objects share a hue, intersect the selection with a spatial mask when only one should change.

## Choose a workflow

When an editable example is available in the user's Figma file, preserve its effect and controls. Replace the image fill on a working copy, retain the crop and tune line spacing at the delivery size. A Community listing alone does not identify a writable design node.

For a new native Figma shader, use the Figma shader authoring workflow and its current scaffold. Choose an **effect** to process an image. Use a fill only for a standalone procedural pattern. Keep text and interface elements outside the effect unless the user wants them engraved.

For custom code, insert [engrave.wgsl](assets/engrave.wgsl) into the fragment module after its directives. Keep the host bindings and entry point. Call dbPrint unconditionally because its strokes use screen derivatives. Pass premultiplied RGBA, layer-local pixel coordinates divided by renderScale, and a two-axis luminance difference. Sample one point on either side of the center for each axis, unpremultiply before dbLuma and substitute center luminance for transparent neighbors. Use the same color space for samples and palette values. The output is premultiplied.

## Starting controls

These are suggested settings for the bundled function. Expose useful controls individually and pack them in this order.

| Argument | Meaning | Starting values |
| --- | --- | --- |
| ink, paper, dye | RGB vectors in 0–1 | Navy, ivory, terracotta #B35B35 |
| plate | Pitch in points, weight multiplier, contour flow, guilloche strength | 4, 1, 0.6, 0.24 |
| surface | Grain amplitude, worn ink fraction | 0.06, 0.03 |
| key | Source hue, tolerance and feather in degrees, accent amount | 25, 15, 12, 0 |

For a coastal town, raise accent amount to 1 and sample a roof tile. For foliage, try 115 degrees and a muted pine dye. Keep accent amount at zero for monochrome. Bound flow, guilloche, grain, wear and accent amount to 0–1.

## Inspect the result

Compare the same crop at delivery size and at 2×. Check that the stroke count stays stable, transparent edges remain clean and the selected hue stays off neutral surfaces. If lines shimmer, increase pitch before increasing weight. If shadows close up, reduce weight. If faces look embossed, reduce flow and edge strength. Distinguish a source compilation check from a preview rendered in Figma.

## Examples

- Engrave a harbor photograph in navy and keep terracotta roof tiles in color. Sample a tile for the key and mask similarly colored boats.
- Keep a portrait in full color with stronger hatching. Render a neutral engraving with accent amount zero. Subtract a blurred copy of its luminance and recenter the difference at 50% gray. Blend that texture over the untouched original in Overlay mode. For a wide 7680 px export at scale 1, try 17.5 px pitch, 0.97 weight, 0.76 flow and 0.58 guilloche strength. Inspect both eyes at full size and the complete composition at thumbnail size.

## Limitations

The WGSL helper needs a fragment host, texture sampling and bindings. It is an independent implementation of the visual treatment. Raster overlays support opacity changes but require regeneration for different line spacing. Keep private assets local unless the user authorized upload to the chosen Figma file. Confirm access before editing a shared design.
