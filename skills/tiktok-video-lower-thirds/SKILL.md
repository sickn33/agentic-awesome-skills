---
name: "tiktok-video-lower-thirds"
description: "Use for tiktok video lower thirds requests such as “make an animated lower third”, “add lower thirds”."
risk: "critical"
source: "https://github.com/iart-ai/tiktok-video-skills/blob/51e1a78c4b9dd268fd2415e83a6db6d1892807e5/skills/lower-thirds/SKILL.md"
source_repo: "iart-ai/tiktok-video-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/tiktok-video-skills/blob/51e1a78c4b9dd268fd2415e83a6db6d1892807e5/LICENSE"
---

# Lower Thirds

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/tiktok-video-skills/blob/51e1a78c4b9dd268fd2415e83a6db6d1892807e5/skills/lower-thirds/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/tiktok-video-skills/tree/51e1a78c4b9dd268fd2415e83a6db6d1892807e5/skills/lower-thirds). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

> **Deprecated.** The maintained version is [lower-thirds-skills](https://github.com/iart-ai/lower-thirds-skills): it renders real transparent files (WebM with alpha for OBS, ProRes 4444 for Premiere, Resolve and Final Cut) and checks them before delivery. Install it with `npx skills add iart-ai/lower-thirds-skills`. This copy stays so existing installs keep working.

Build a clean, branded lower third — the name/role caption that lives in the bottom band of the frame — that animates in, holds long enough to read, and exits without stealing the shot. The craft is restraint: a crisp reveal, a strong type hierarchy, correct safe-area placement, and one template that drives a whole roster of speakers.

## When to use

- Speaker/interview name tags, panel rosters, talking-head captions.
- Broadcast-style titles, news straps, podcast/webinar name plates.
- Templating one design across a list of names/titles → many clips (the payoff).

## Anatomy

A lower third is two text lines plus a graphic bed, placed in the lower band:

| Element | Role | Type treatment |
|---|---|---|
| **Name** (primary) | Who | Largest, heaviest, tightest tracking |
| **Role/title** (secondary) | What/where | ~45–60% of name size, lighter weight, often a brand accent color |
| **Bar / panel / accent** | Reads against any background | Solid or 70–85% opacity; an accent rule ties to brand |

Keep it to two lines. A name line + role line is the whole job — extra lines erode the hierarchy and crowd the safe area.

## Three rules that prevent cheap-looking titles

1. **Never hard-cut a title on or off.** A bare appear/disappear reads as a mistake. Even a 12-frame fade or slide makes it feel produced.
2. **Stagger, don't slam.** Animate the bar first, then the name, then the role, each offset by 3–6 frames. Everything arriving at once feels flat; a short cascade feels designed.
3. **Hold long enough to read twice.** Roughly 3–5s on screen (read it aloud twice). Too short and it's missed; too long and it nags. Animate in/out, never mid-segment.

## Enter & exit animations

Pick one motion language and reuse it. The most reliable, premium-reading reveals:

| Reveal | Feel | How |
|---|---|---|
| **Slide + fade** | Clean, default | Translate in ~24–40px while fading; ease-out on enter |
| **Wipe bar** | Broadcast | A bar scales/sweeps in (`scaleX`/clip), text fades behind it |
| **Mask reveal** | Premium | Clip text to a moving rectangle so letters "wipe on" |

Use asymmetric easing: a snappy `ease-out` (`cubic-bezier(.22,1,.36,1)`) on enter, a quicker `ease-in` on exit. Exit faster than you entered (~⅔ the duration) so the title gets out of the way.

```css
/* Mask reveal: text wipes on left→right, no plugin needed */
.lt-name { clip-path: inset(0 100% 0 0); animation: wipe .5s cubic-bezier(.22,1,.36,1) forwards; }
@keyframes wipe { to { clip-path: inset(0 0 0 0); } }
```

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

In/out timing & dwell · Safe area & broadcast conventions · Type hierarchy & brand styling
