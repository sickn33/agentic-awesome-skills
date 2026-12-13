---
name: "testimonial-video"
description: "Use for testimonial video requests such as “make an animated testimonial”, “create a quote video”."
risk: "critical"
source: "https://github.com/iart-ai/ad-video-skills/blob/b4375b43d573c0a93257bcfbcdd907ce7d83be1d/skills/testimonial-video/SKILL.md"
source_repo: "iart-ai/ad-video-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/ad-video-skills/blob/b4375b43d573c0a93257bcfbcdd907ce7d83be1d/LICENSE"
---

# Testimonial Video

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/ad-video-skills/blob/b4375b43d573c0a93257bcfbcdd907ce7d83be1d/skills/testimonial-video/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/ad-video-skills/tree/b4375b43d573c0a93257bcfbcdd907ce7d83be1d/skills/testimonial-video). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Animate a written quote, review, or testimonial into a short, trustworthy social-proof clip. The craft is typographic, not flashy: a clean quote card where the words land in reading order, the key phrase gets emphasis exactly when it should, the stars fill to the real score, and the author signs off. One card design, driven by props, becomes a video for every review on the list.

## When to use

- Customer review → a 6–12s vertical/feed clip (the headline use case).
- A pull-quote or testimonial graphic with author name, role, avatar, company.
- An animated star rating (including half/fractional scores like 4.5).
- A batch: a list/CSV of reviews → one video each, same template.

Do **not** reach here for sale/discount promos or generic ad creative — this skill is strictly the quote / social-proof angle.

## The one rule: trust before motion

A testimonial earns its job by feeling *real*, not produced. Restraint reads as credibility; over-animation reads as an ad people skip.

1. **Reveal in reading order.** The eye must finish a line before the next arrives. Stagger lines (or clauses), never all words at once, and never reorder for visual flair.
2. **Quote the words exactly.** Do not paraphrase, trim mid-sentence, or invent a rating. If you emphasize a phrase, it must be the customer's phrase.
3. **The author is the proof.** A quote with no attributable human is just a slogan. Name + role + company (and avatar if real) is non-negotiable.

## The anatomy of a quote card

| Element | Job | Timing |
|---|---|---|
| Quote mark motif | Signals "this is a quote" before words read | Frame 0, scales/fades in first |
| Quote body | The testimonial, revealed line-by-line | Staggered, ~6–10 frames apart |
| Emphasis span | The one phrase that sells | Lands *after* its line settles |
| Star rating | The score, filled to the real value | Fills left→right after the quote |
| Author block | Name / role / company / avatar | Signs off last, slides up |

Build in that order; reveal in that order. The viewer reads the quote, believes it, sees the score, then learns who said it.

## Staggered line reveal

Split the quote into lines (or clauses), then offset each one's entrance. In Remotion, drive every line off `useCurrentFrame()` so it renders deterministically — never a CSS transition or a JS timer, which desync from the frame renderer.

```jsx
import { useCurrentFrame, spring, useVideoConfig } from "remotion";

const QuoteBody = ({ lines, startAt = 8, stagger = 6 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <blockquote>
      {lines.map((line, i) => {
        const enter = spring({ frame: frame - startAt - i * stagger, fps,
          config: { damping: 200 } });           // 0→1, no overshoot
        return (
          <span key={i} style={{ display: "block",
            opacity: enter,
            transform: `translateY(${(1 - enter) * 14}px)` }}>
            {line}
          </span>
        );
      })}
    </blockquote>
  );
};
```

Keep one motion language: same easing, same 14px rise, every line. Speed reads as confidence only when it's consistent. See [`references/quote-card.md`](https://github.com/iart-ai/ad-video-skills/blob/b4375b43d573c0a93257bcfbcdd907ce7d83be1d/skills/testimonial-video/references/quote-card.md) for the full composition.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Kinetic emphasis on the key phrase · Animated star rating (fractional) · The author block
