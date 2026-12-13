---
name: "countdown-video"
description: "Render an accurate countdown video with a frame-based clock, readable digits and a clear final beat."
risk: "critical"
source: "https://github.com/iart-ai/tiktok-video-skills/blob/51e1a78c4b9dd268fd2415e83a6db6d1892807e5/skills/countdown-video/SKILL.md"
source_repo: "iart-ai/tiktok-video-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/tiktok-video-skills/blob/51e1a78c4b9dd268fd2415e83a6db6d1892807e5/LICENSE"
---

# Countdown Video

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/tiktok-video-skills/blob/51e1a78c4b9dd268fd2415e83a6db6d1892807e5/skills/countdown-video/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/tiktok-video-skills/tree/51e1a78c4b9dd268fd2415e83a6db6d1892807e5/skills/countdown-video). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Make a countdown that ends exactly when it should. The whole craft is one idea: derive the remaining time from the frame (or a monotonic timestamp), then format and animate that number — never count down with a `setInterval`. Covers livestream "starting soon" screens, launch/sale countdowns, and looping backgrounds.

## When to use

- "Starting soon" / "be right back" livestream screens with a 5–10 min timer.
- Launch and flash-sale countdowns (dd:hh:mm:ss down to a target date; mm:ss for urgency).
- Any animated counter where the number must land on zero on the exact frame.

## The one rule: drive the number from the clock, never a tick

A `setInterval(fn, 1000)` countdown **drifts** — the callback fires *at least* 1000 ms later, never exactly, and stacks up when the tab is throttled or a render frame is slow. Reports of ~1 second lost per minute are common. The fix is the same for rendered video and live web: compute remaining time as a pure function of an authoritative clock, so a late frame self-corrects on the next frame instead of accumulating error.

| Context | Authoritative clock | Remaining time |
|---|---|---|
| Remotion render | `useCurrentFrame()` | `total − frame/fps` |
| Web (live page) | `performance.now()` or `Date.now()` | `targetMs − now` |
| To a fixed date | `Date.now()` | `targetTimestamp − Date.now()` |

Never store remaining time in state and decrement it. Recompute it every frame.

## Frame-accurate countdown (Remotion → MP4)

`useCurrentFrame()` is deterministic: frame N is always rendered at exactly `N/fps` seconds. Subtract from the total and the timer is drift-free by construction.

```tsx
import { useCurrentFrame, useVideoConfig } from "remotion";

export const Countdown: React.FC<{ durationInSeconds: number }> = ({
  durationInSeconds,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // remaining seconds, clamped at 0 — ceil so "1" shows for its full second
  const elapsed = frame / fps;
  const remaining = Math.max(0, Math.ceil(durationInSeconds - elapsed));

  return <div style={{ fontVariantNumeric: "tabular-nums" }}>{formatMMSS(remaining)}</div>;
};
```

`durationInSeconds` is a **prop**, not a constant — the same composition renders a 5-minute stream timer or a 30-second sale timer by changing one input. Set the composition's `durationInFrames` to `durationInSeconds * fps` so the video is exactly as long as the countdown.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Web timer (live page, requestAnimationFrame) · Time formatting · Digit roll / flip transitions
