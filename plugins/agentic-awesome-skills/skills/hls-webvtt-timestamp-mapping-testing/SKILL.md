---
name: hls-webvtt-timestamp-mapping-testing
description: "Map saved WebVTT cue starts and ends to expected 90 kHz MPEG-TS ticks with the RFC 8216 default and 33-bit wrap."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [hls, webvtt, timing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/736812037e93f0671ac89af596f2ddd47f710065/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2833. Code and third-party material have separate terms."
---

# HLS WebVTT Timestamp Mapping Testing

## Overview

Verify cue timing against an independent media-clock capture, including modulo wrap at the MPEG-TS boundary. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when subtitles are correctly selected but their expected timestamps disagree with a delivered segment's map.
- Review the subtitle rendition group first if no matching track can be discovered.

## Prerequisites

Supply one segment header and parsed cue times with an independently captured expected raw media tick for each endpoint. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Bind the header and the expected ticks to one continuity region. Parse a supported X-TIMESTAMP-MAP or use the zero mapping when it is absent.

### 2. Perform the task

Convert local milliseconds to 90 kHz ticks and apply the 33-bit modulo to each cue endpoint. Keep an explicit record of the chosen clock anchor.

### 3. Verify the result

Compare start and end ticks separately from cue ordering. Report the computed and expected pair and leave media timing without an oracle unverified.

## Examples

A segment clock starts 45,000 ticks before the 33-bit wrap and its cue starts one second later. The illustrative expected result is start tick 45,000 after wrapping. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- The harness uses one header and parsed cue values. Multi-segment discontinuities, Media Playlist EXT-X-MAP and player synchronization need distinct evidence.
- Matching expected raw ticks does not prove player rendering or cue coverage.
- RFC 8216 gives the mapping and default. The independent expected ticks are the project fixture oracle.

## Safety and side effects

Use saved local metadata. No media fetch, codec execution or player connection is needed.

## Sources and related skills

- [RFC 8216 section 3.5](https://www.rfc-editor.org/rfc/rfc8216#section-3.5)
- [W3C WebVTT Candidate Recommendation Draft 20 May 2026](https://www.w3.org/TR/2026/CRD-webvtt1-20260520/)
- [ingest-youtube](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/ingest-youtube/SKILL.md)
- [remotion-captions](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/remotion-captions/SKILL.md)
