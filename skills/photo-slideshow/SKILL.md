---
name: "photo-slideshow"
description: "Use for photo slideshow requests such as “make a photo slideshow”, “turn photos into a video”."
risk: "critical"
source: "https://github.com/iart-ai/ecommerce-video-skills/blob/18bdc66e5bceb440dfeb48a933de5bce1bb33312/skills/photo-slideshow/SKILL.md"
source_repo: "iart-ai/ecommerce-video-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/ecommerce-video-skills/blob/18bdc66e5bceb440dfeb48a933de5bce1bb33312/LICENSE"
---

# Slideshow Video

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/ecommerce-video-skills/blob/18bdc66e5bceb440dfeb48a933de5bce1bb33312/skills/photo-slideshow/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/ecommerce-video-skills/tree/18bdc66e5bceb440dfeb48a933de5bce1bb33312/skills/photo-slideshow). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Turn a set of photos into a finished video that feels shot, not assembled. The craft is giving each still its own gentle motion (Ken Burns), changing slides on the music, handling photos of different shapes gracefully, and reading a whole folder so the same template renders any set of images.

## When to use

- A folder of photos → one finished MP4 (the headline use case).
- "Memories", recap, year-in-review, wedding/trip montage with music.
- Any still-image set that needs motion, transitions, and synced pacing.

## The one rule that makes a slideshow look professional

**No two slides may move the same way.** The instant-giveaway of an amateur slideshow is every photo doing the identical slow zoom-in. Vary direction, zoom in vs. out, and start scale per photo — but make it **deterministic** (seeded by index), so re-renders are identical and a frame-based renderer stays stable.

```js
// seeded PRNG → same photo always gets the same motion, but each photo differs
const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
```

## Per-photo Ken Burns

Each slide picks one move from a small vocabulary so the set has rhythm without repetition. Animate `scale` and `translate` together; never animate `width`/`height` (it reflows and flickers).

| Knob | Range | Why |
|---|---|---|
| Zoom | in `1.0→1.12` or out `1.12→1.0` | subtle; over ~1.15 it feels like a crash-zoom |
| Pan | one of L/R/up/down/diagonal | direction chosen by seed, never all the same |
| Ease | `easeInOutSine` | slow, continuous — Ken Burns has no acceleration jolt |
| Anchor | `transform-origin` toward the subject | keeps a face/horizon in frame while panning |

```js
import { useCurrentFrame, interpolate, Easing } from "remotion";
const frame = useCurrentFrame();              // the ONLY clock
const p = interpolate(frame, [0, durInFrames], [0, 1], {
  extrapolateRight: "clamp", easing: Easing.inOut(Easing.sin),
});
const scale = startScale + (endScale - startScale) * p;   // e.g. 1.0 → 1.10
const x = panX * p, y = panY * p;                          // px, sign from seed
// style: transform: `scale(${scale}) translate(${x}px, ${y}px)`
```

Always start scale ≥ `1.05` so a pan never exposes an empty edge. See [`references/ken-burns.md`](https://github.com/iart-ai/ecommerce-video-skills/blob/18bdc66e5bceb440dfeb48a933de5bce1bb33312/skills/photo-slideshow/references/ken-burns.md) for the full seeded `<KenBurnsImage>` component with subject-aware anchoring.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Transitions between photos · Beat / music-synced slide changes · Mixed aspect-ratio photos
