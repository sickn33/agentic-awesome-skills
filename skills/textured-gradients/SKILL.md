---
name: textured-gradients
description: "Choose one of Damir's 20 textured gradients for a product brand identity and translate it into color tokens, texture settings, placement and legibility checks."
risk: none
author: sickn33
source: self
source_type: self
date_added: "2026-12-21"
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/2edab04506b86e982a4f4d5ce1e3b49342d8a8eb/LICENSE-CONTENT"
license_attribution: "Original guidance by sickn33 only. Gradient references by Damir (@heydamir), https://x.com/heydamir/status/2127852614994075657. Third-party artwork excluded."
---

# Textured Gradients

## When to Use

Use when creating a product identity, choosing a signature backdrop or extending an existing palette to a launch page, onboarding screen or campaign. For a fixed identity, respect its approved tokens and illustration rules.

## Choose a direction

1. Read the brief and inspect available brand assets. Capture audience, desired impression, one impression to avoid, locked colors and the smallest intended surface. State assumptions if the brief is sparse.
2. Open the [20 gradient cards](references/cards.md). Open the shortlisted JPEGs from `assets/` locally before deciding. Screen all rows for color conflicts, unsuitable motifs and textures that disappear or shimmer at the target size. Shortlist two. Compare the same logo and headline over each at the actual crop. If rendering is unavailable, label this a conceptual comparison.
3. Pick **one**. Tie its color transition and texture separately to the brief. Give one concrete reason the runner-up loses. If every option violates a hard constraint, explain the conflict before proposing a variation.
4. Return the card number, name, original image link and credit to [Damir (@heydamir)](https://x.com/heydamir/status/2127852614994075657). Provide five ordered hex stops, direction, effect and scale. Separate source settings from adaptations. Assign roles for the signature surface, flat fallback and foreground.
5. Keep texture on a decorative layer behind the mark. Test the brightest and darkest areas under each glyph across crops, including mobile. Aim for at least 4.5:1 for body text and 3:1 for large text. If uncertain, use an opaque panel with a verified text pair. Check for moiré after export and remove texture at icon size. Report which checks actually ran.

## Example

> Choose a gradient for a quiet marine journal. Use a white wordmark and avoid a technical look.

Choose [11 Low tide](assets/11.jpg). The pale surface deepens into ink like descending water. Wave lines suggest hand-drawn depth contours. Sage horizon's hex grid feels too engineered. Credit Damir for the reference.

```css
:root {
  --brand-cover: linear-gradient(180deg, #C8D5C7 0%, #86B1AC 25%, #3E767E 50%, #173C4A 75%, #0A1A24 100%);
  --brand-flat: #0A1A24;
  --brand-ink: #FFFFFF;
  --wave-pitch: 14px;
}
```

Draw repeated wave paths on the cover at the stated pitch. Use the flat ink-blue background behind white type and for the app icon. The CSS defines tokens only. Verify the rendered waves and crops before sign-off.

## Limitations

The cards are references for independent implementation. Their labels and swatches are part of the diagrams. Do not ship the JPEGs as backgrounds or assume redistribution rights. External links can expire. The bundled JPEGs and table support offline selection, but exact texture rendering depends on the renderer.
