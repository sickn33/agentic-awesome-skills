---
name: "svg-animation"
description: "Use for svg animation requests such as “animate an SVG”, “make a line draw itself on”."
risk: "critical"
source: "https://github.com/iart-ai/web-animation-skills/blob/4aeef54b92e68befcc13c78474921daffb879e81/skills/svg-animation/SKILL.md"
source_repo: "iart-ai/web-animation-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/web-animation-skills/blob/4aeef54b92e68befcc13c78474921daffb879e81/LICENSE"
---

# SVG Animation

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/web-animation-skills/blob/4aeef54b92e68befcc13c78474921daffb879e81/skills/svg-animation/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/web-animation-skills/tree/4aeef54b92e68befcc13c78474921daffb879e81/skills/svg-animation). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Crisp, lightweight, infinitely scalable vector motion — ideal for icons, illustrations, logos, and data marks. SVG can be animated three ways: CSS (declarative, simple), SMIL (`<animate>` inside the SVG), and JS (GSAP/Web Animations, for control and morphing). Choose per task; the techniques below say which.

## When to use

- Stroke "draw-on" of icons, illustrations, signatures, maps
- Shape/path morphing and animated icon state changes (menu ↔ close, play ↔ pause)
- Moving an element along a path (motion path)
- Animated gradients, filters (glow, displacement), and animated logos

## Core techniques

### Stroke draw-on (the staple)

Draw the dash array as long as the path, offset it fully (invisible), then animate the offset to 0.

```css
.path {
  stroke-dasharray: var(--len);
  stroke-dashoffset: var(--len);
  animation: draw 1.4s ease forwards;
}
@keyframes draw { to { stroke-dashoffset: 0; } }
```

Getting the length:
- JS (most reliable): `const len = path.getTotalLength(); path.style.setProperty("--len", len);`
- No-JS trick: set `pathLength="1"` on the `<path>`, then `stroke-dasharray: 1; stroke-dashoffset: 1;` and animate to `0`. This normalizes any path to a 0–1 length so no measurement is needed.

Reverse (erase) by animating offset from 0 back to `len`. Stagger multiple paths with `animation-delay`. Direction of drawing follows the path's point order; reverse it in the editor or negate the offset sign if it draws "backwards".

### Morphing one path into another

Paths interpolate point-by-point, so a naive morph requires both `d` attributes to have the **same number and type of commands**. Two robust approaches:

- **GSAP MorphSVG** (free as of GSAP 3.12) — handles mismatched point counts automatically and finds a good mapping:

```js
gsap.registerPlugin(MorphSVGPlugin);
gsap.to("#start", { morphSVG: "#end", duration: 0.8, ease: "power2.inOut" });
// Convert any shape to a morph-able path:
MorphSVGPlugin.convertToPath("circle, rect, ellipse, line, polygon");
```

- **Flubber** (small standalone lib) — generates interpolators without GSAP, good with React/Framer Motion:

```js
import { interpolate } from "flubber";
const interpolator = interpolate(pathA, pathB, { maxSegmentLength: 2 });
// interpolator(0) === pathA, interpolator(1) === pathB; feed t into a tween.
```

For hand-authored morphs (icon toggles), keep both paths with identical command structure and animate `d` directly via Web Animations or CSS (`d` is animatable in modern browsers via `path("...")`).

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Implementation choice (pick fast) · Authoring and optimization · Deliver & verify (standalone HTML)
