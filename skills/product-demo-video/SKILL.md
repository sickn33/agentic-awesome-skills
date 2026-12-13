---
name: "product-demo-video"
description: "Use for product demo video requests such as “make a product demo video”, “create an app demo video”."
risk: "critical"
source: "https://github.com/iart-ai/ecommerce-video-skills/blob/18bdc66e5bceb440dfeb48a933de5bce1bb33312/skills/product-demo-video/SKILL.md"
source_repo: "iart-ai/ecommerce-video-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/ecommerce-video-skills/blob/18bdc66e5bceb440dfeb48a933de5bce1bb33312/LICENSE"
---

# Product Demo Video

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/ecommerce-video-skills/blob/18bdc66e5bceb440dfeb48a933de5bce1bb33312/skills/product-demo-video/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/ecommerce-video-skills/tree/18bdc66e5bceb440dfeb48a933de5bce1bb33312/skills/product-demo-video). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Turn static product screenshots or designs into a polished, animated demo — no screen recorder, no jittery real cursor, no UI version drift. Frame each screen, glide a synthetic cursor to the exact pixel, ripple the click, then zoom to the part that matters and caption the feature. Because the input is static and the motion is code, every value is deterministic and re-renders identically when the screenshot changes.

## When to use

- App / SaaS demo, feature announcement, onboarding walkthrough (15–90s).
- Showing a *click path* through a UI you only have screenshots/designs of.
- Highlighting one focal region of a dense dashboard (zoom-to-region + callout).

## Why screenshots beat screen recordings

| Screen recording | Screenshot-driven (this skill) |
|---|---|
| Real cursor drifts, overshoots, jitters | Cursor follows an eased path to an exact target |
| Re-record the whole take to fix one step | Swap one PNG, re-render the same code |
| UI changes mid-take, mouse hunts | Each screen is a clean, final-state asset |
| Hard to zoom without pixelation | Export screenshots at 2× (DPR 2) → crisp zooms |

Capture inputs at twice the display size (retina / `deviceScaleFactor: 2`) so a 2× zoom stays sharp. See [`references/screenshot-demo.md`](https://github.com/iart-ai/ecommerce-video-skills/blob/18bdc66e5bceb440dfeb48a933de5bce1bb33312/skills/product-demo-video/references/screenshot-demo.md) for a Playwright capture script.

## The demo loop

Every demo is the same beat, repeated per feature. Hold long enough to read, move with intent, land the click, reveal the result.

| Beat | Budget | Job |
|---|---|---|
| Settle on screen | 0.5–1s | Let the viewer orient before anything moves |
| Cursor travels to target | 0.4–0.8s | Eased move (ease-in-out), not linear |
| Click ripple + state change | 0.2–0.3s | Tactile feedback; screen reacts on the same frame |
| Zoom to focal region | 1–2s in, hold 2–4s | 2× is the sweet spot — enough detail, keeps context |
| Caption the feature | hold with the zoom | One benefit phrase, e.g. "One-click export" |

Move the camera *or* the cursor, rarely both at once — two simultaneous motions split attention.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Frame the screenshot · Animated cursor + click ripple (the core move) · Zoom to a region (Ken Burns for UI)
