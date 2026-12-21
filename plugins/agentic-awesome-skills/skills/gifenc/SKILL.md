---
name: gifenc
description: "Plan RGBA to GIF encoding with gifenc and diagnose palette flicker, timing drift or transparency artifacts."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-14"
tags: [gifenc, frontend]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/3a1467f63272cfe943f8945a4e71821192cb9674/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3204. Code and third-party material have separate terms."
---

# GIF encoding with gifenc

## When to Use

Plan RGBA to GIF encoding with gifenc and diagnose palette flicker, timing drift or transparency artifacts.

## Prerequisites

Check dimensions, RGBA byte length, alpha policy and frame delays. Budget memory before retaining source frames. Decide whether the scene needs a shared palette.

## How It Works

1. Use quantize on representative pixels with at most 256 colors. Apply applyPalette to each frame using the same color format. Supply the global palette to the first writeFrame and keep later indices consistent.
2. Pass delays in milliseconds. Round cumulative boundaries to centiseconds before differencing to reduce drift. Finish the encoder once before reading bytes and inspect a decoded loop.

## Examples

> Encode ten 100 ms frames of a moving logo on a solid background.

### Verification

Expect a one-second loop. Compare the logo color in frames one and ten and check for trails where the previous logo was visible.

## Limitations

GIF supports indexed transparency rather than continuous alpha. Some viewers clamp short delays. Never infer playback quality from byte size.

## Safety and side effects

Use supplied examples or an authorized local project in read-only mode. Return a proposed change and its checks. Keep private inputs local and label any checks you could not perform.

## Sources and related skills

[Project reference at a fixed revision](https://github.com/mattdesl/gifenc/tree/27db5b982dba701ca440b55ea36fad3999040973)
