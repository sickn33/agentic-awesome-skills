---
name: remotion-markup
description: "Review frame-driven React composition markup for deterministic timing, layering and clipping in Remotion."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-14"
tags: [remotion-markup, video]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/3a1467f63272cfe943f8945a4e71821192cb9674/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3204. Code and third-party material have separate terms."
---

# Remotion React markup

## When to Use

Review frame-driven React composition markup for deterministic timing, layering and clipping in Remotion.

## Prerequisites

List each Sequence start, duration and parent. Convert nested offsets to absolute intervals, keeping the end exclusive. Record the composition fps.

## How It Works

1. Use useCurrentFrame inside the sequence for local timing. Clamp interpolate on both sides for finite fades. For a one-frame interval, choose the final state directly to avoid identical interpolation bounds.
2. Check AbsoluteFill sibling order, overflow and text wrapping at the target resolution. Replace wall-clock transitions with pure frame calculations and use stable seeds for variation.

## Examples

> Fade a card from transparent to opaque over ten frames starting at frame 40.

### Verification

Map local frames 0 through 9 to opacity 0 through 1. Seek to 49, back to 40 and again to 49. Both samples of 49 should match.

## Limitations

CSS transitions depend on playback history. Deterministic markup still needs fonts and media ready before capture.

## Safety and side effects

Use supplied examples or an authorized local project in read-only mode. Return a proposed change and its checks. Keep private inputs local and label any checks you could not perform.

## Sources and related skills

[Project reference at a fixed revision](https://github.com/remotion-dev/skills/tree/5aa7ec5dea3e3f8dcb97345393b05a4f43648e1a/skills/remotion-markup)
