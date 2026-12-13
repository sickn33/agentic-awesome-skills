---
name: "map-animation"
description: "Use for map animation requests such as “make a Vox-style map animation”, “animate a map zoom”."
risk: "critical"
source: "https://github.com/iart-ai/map-animation-skills/blob/b612231d0c3b084dca47cc244c6802728d68d4c1/skills/map-animation/SKILL.md"
source_repo: "iart-ai/map-animation-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/map-animation-skills/blob/b612231d0c3b084dca47cc244c6802728d68d4c1/LICENSE"
---

# Map Animation

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/map-animation-skills/blob/b612231d0c3b084dca47cc244c6802728d68d4c1/skills/map-animation/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/map-animation-skills/tree/b612231d0c3b084dca47cc244c6802728d68d4c1/skills/map-animation). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Build editorial, "Vox-style" animated maps: a camera that zooms, orbits, and pans over a base map while location pins drop, routes draw on, regions highlight, and labels call out — all snapped to a deliberate 12fps stutter so motion reads as graphic, not photographic. Two production paths: photoreal base motion from **Google Earth Studio** composited in After Effects, and code-renderable **vector maps** (GeoJSON/SVG) driven from a coordinates array in Remotion or D3.

## When to use

- A documentary/explainer beat that establishes place: zoom from globe to city, orbit a landmark, pan along a border.
- Show movement across geography: a route drawing between two points, a supply chain, a migration, a flight path.
- Highlight a country, state, or region and label it; build a step-by-step geographic walkthrough.
- Turn a list of coordinates/events into a repeatable, data-driven map sequence for video.

## Pick the path

| You need | Path | Output |
|---|---|---|
| Photoreal terrain, real satellite/3D buildings, cinematic camera | **Google Earth Studio → After Effects** | Image sequence + camera `.jsx`, composited in AE |
| Clean editorial vector look, full control, data-driven | **Vector (GeoJSON/SVG)** in Remotion or D3 | Code-rendered MP4/GIF or web SVG |
| Pins / routes / highlights / labels on top of either | **Overlay layer** | AE shape/null layers OR React/SVG components |

Most "Vox-style" pieces combine them: Earth Studio for the base camera move, vector overlays for the pins, routes, and labels on top.

## The signature look: 12fps stutter

The single most recognizable trait of this style is **animating the map graphics at 12fps inside a 24fps edit**. The base footage and audio run at 24 (smooth); the graphic layer — camera-driven pins, route draw-on, label pops — steps at 12. The result reads as intentional, hand-built, "infographic" motion rather than soft video.

- **Math:** at 24fps, hold each graphic-layer value for 2 frames (update on even frames only). At 30fps, hold ~2–3 frames (≈12.5/10fps).
- **After Effects:** apply `posterizeTime(12)` to the layer/comp, OR nest the graphics in a 12fps precomp placed inside the 24fps master.
- **Remotion / code:** snap the frame before computing any animated value:

```js
// Quantize the timeline to 12fps "steps" while the comp renders at 24fps.
const STEP = Math.round(fps / 12);              // 2 at 24fps
const f = Math.floor(frame / STEP) * STEP;       // use `f`, not `frame`, for graphic motion
const progress = interpolate(f, [0, 48], [0, 1], { extrapolateRight: "clamp" });
```

Keep the *base* footage/camera smooth (24fps) and stutter only the *graphic overlay* — stuttering everything looks like dropped frames, not style.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Path A — Google Earth Studio → After Effects · Path B — Vector maps (GeoJSON / SVG) · Overlays: pins, routes, highlights, labels
