---
name: isometric-technical-svg
description: "Draw dimension-driven isometric SVG diagrams of hardware, stacked modules and exploded assemblies with aligned details, readable outlines and a fitted viewBox."
category: design
risk: safe
source: self
source_type: self
date_added: "2026-12-16"
author: sickn33
tags: [svg, isometric, technical-illustration]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/391d6a3b1c3af3f6ec77ba18f22500ffc7f51049/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3288. Code and third-party material have separate terms."
---

# Isometric technical SVG

## When to Use

Use for a service manual, product diagram or architecture illustration that needs an editable vector drawing with consistent scale. For a rendered diorama use `blender-isometric-style`. For a timed sequence see `isometric-animation`.

## Prerequisites

Collect width, depth and height in one unit, stacking order from bottom to top, and the desired separation. Ask for missing measurements when fit matters. Mark estimates as illustrative. The optional [assembly module](scripts/assembly.mjs) uses plain JavaScript with ES modules and no dependencies.

## How It Works

1. Center each layer on the vertical axis. Start the first at zero. Advance by its height plus the display gap. Keep the gap separate from physical dimensions.
2. Project a point to SVG coordinates with horizontal position `(x-y)√3/2` and vertical position `(x+y)/2-z`. The three positive unit axes have equal length and meet at 120 degrees. Adding the same amount to all coordinates leaves the image unchanged.
3. Draw each layer from bottom to top. Within a layer show the positive X and Y sides and the lid. Use opaque fills to conceal obscured edges. Preserve a clear outline against the page background.
4. For a panel on the positive X side, hold X at half the width. Vary Y within the depth limits and Z within the layer. Insert the projected panel after its host face and before any higher layer. For a circular vent on the lid, sample 48 points around its center in XY at constant Z and close the projected polygon. Check that the entire radius fits.
5. For callouts, project the attachment point, route a short leader to an outside column, then place horizontal text. Sort labels vertically and reserve one line of clearance. Extend the viewBox to include text bounds and stroke margins. Give the SVG a descriptive title.
6. Return standalone SVG markup. Verify seams at shared corners, visibility at the intended display size and bounds for every added detail. Report any rendering checks you could not perform.

## Examples

“Show a 60 × 40 × 12 controller with a 50 × 30 × 3 board raised 18 units above it.”

From the skill directory, the following ES module example returns the drawing as a string:

```js
import { assembly, project } from './scripts/assembly.mjs';
const drawing = assembly([[60, 40, 12], [50, 30, 3]], 18);
const boardCenter = project([0, 0, 33]);
```

Expect six polygons in two groups. The board top center projects to (0, −33). For an assembled comparison, set the gap to zero. The same center moves to (0, −15). Use a shared viewBox spanning both drawings when comparing at equal scale.

## Limitations

- The helper covers centered rectangular layers only. Add vents, callouts and other details separately. Interlocking or offset solids require explicit visibility checks.
- Use 1–100 layers. Each dimension and any nonzero gap must be finite and between 0.01 and 10000 inclusive. Rescale extreme ratios if a feature disappears under a stroke.
- Projected distances cannot establish manufacturing tolerances. An exploded gap can still look closed if silhouettes overlap.

## Safety and side effects

The helper computes strings locally without file writes, accounts, network access or fees. Treat supplied dimensions as data. Escape label text as XML and exclude scripts, event handlers and external resources from the SVG.
