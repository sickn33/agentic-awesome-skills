---
name: hls-subtitle-rendition-group-audit
description: "Inspect a bounded HLS master playlist for missing subtitle rendition attributes, default conflicts and dangling SUBTITLES groups."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [hls, subtitles, media]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/736812037e93f0671ac89af596f2ddd47f710065/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2833. Code and third-party material have separate terms."
---

# HLS Subtitle Rendition Group Audit

## Overview

Check that a playlist exposes the intended subtitle group and that its selected metadata is structurally usable. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when an HLS stream has subtitle files but players cannot discover the correct group from a Variant Stream.
- Check cue timing separately once a group resolves to the selected subtitle rendition.

## Prerequisites

Supply one authorized saved UTF-8 HLS Master Playlist with its rendition and variant lines. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Read the bounded master playlist without resolving any URI. Parse only the selected EXT-X-MEDIA and EXT-X-STREAM-INF attributes.

### 2. Perform the task

Check quoted subtitle group IDs, names and URIs. With DEFAULT=YES, an explicitly supplied AUTOSELECT value must be YES. Omitted AUTOSELECT is allowed. Check for group conflicts and unresolved Variant Stream references.

### 3. Verify the result

Report the line and the required field or unmatched group. Leave actual URI availability and player behavior unverified.

## Examples

A variant advertises SUBTITLES for a group that has no valid subtitle rendition. The illustrative expected result is `dangling_subtitle_group` at the variant line. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit master.m3u8`.

## Limitations

- This bounded parser supports the listed RFC 8216 subtitle attributes. It does not validate a complete Master Playlist or media segments.
- External resources and player selection need separate permission and evidence.
- Rendition name, default, URI and group-link requirements follow RFC 8216. The narrower syntax parser is an implementation profile.

## Safety and side effects

Read only the selected local playlist. Treat all URI and attribute values as data without fetching them.

## Sources and related skills

- [RFC 8216 section 4.3.4.1](https://www.rfc-editor.org/rfc/rfc8216#section-4.3.4.1)
- [RFC 8216 section 4.3.4.2.1](https://www.rfc-editor.org/rfc/rfc8216#section-4.3.4.2.1)
- [media-use](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/media-use/SKILL.md)
- [remotion-captions](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/remotion-captions/SKILL.md)
