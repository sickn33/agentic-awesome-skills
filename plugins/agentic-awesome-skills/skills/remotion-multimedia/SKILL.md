---
name: remotion-multimedia
description: "Plan a Mediabunny metadata probe for Remotion and diagnose missing tracks or incorrect frame estimates."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-14"
tags: [remotion-multimedia, video]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/3a1467f63272cfe943f8945a4e71821192cb9674/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3204. Code and third-party material have separate terms."
---

# Mediabunny media inspection

## When to Use

Plan a Mediabunny metadata probe for Remotion and diagnose missing tracks or incorrect frame estimates.

## Prerequisites

Start with a local media description and installed Mediabunny version. Separate the container, encoded tracks and browser decoder capabilities.

## How It Works

1. For a browser File, outline an Input with BlobSource and ALL_FORMATS. Query getPrimaryVideoTrack and getPrimaryAudioTrack independently. Check for null before reading dimensions or codec fields.
2. Use computeDuration for a duration estimate in seconds. Convert to composition frames with ceiling for full coverage. Release the input after pending reads and distinguish unreadable data from an absent track.

## Examples

> Size a 30 fps sequence for a silent 2.01 second clip.

### Verification

Expect 61 composition frames and no audio branch. If the video track is missing, report that before proposing a visual sequence.

## Limitations

A container duration is not a decoded frame count. Variable frame rate needs timestamp-based sampling. Do not upload source media.

## Safety and side effects

Use supplied examples or an authorized local project in read-only mode. Return a proposed change and its checks. Keep private inputs local and label any checks you could not perform.

## Sources and related skills

[Project reference at a fixed revision](https://github.com/remotion-dev/skills/tree/5aa7ec5dea3e3f8dcb97345393b05a4f43648e1a/skills/remotion-multimedia)
