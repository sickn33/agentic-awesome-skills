---
name: unicode-grapheme-limit-testing
description: "Compare form and API character-limit decisions using extended grapheme clusters and a pinned Intl.Segmenter baseline."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [unicode, forms, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/ff2314c136b7035a1d0988e0bf31a3a8440be0b8/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2834. Code and third-party material have separate terms."
---

# Unicode Grapheme Limit Testing

## Overview

Check that two validation boundaries count the same well-formed text with the same grapheme-based policy. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when decomposed accents, joined emoji or regional indicators hit conflicting form and backend limits.
- Use IME replay to diagnose early submission before any length check.

## Prerequisites

Supply one bounded original string, its configured limit, and the count and acceptance observed at both boundaries. Use Node 24.22.3 with ICU 78.3 and Unicode 17.0 for the observed baseline. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Record the exact input, locale and Unicode/ICU build. Keep normalization and byte quotas separate from the grapheme policy.

### 2. Perform the task

Count extended grapheme clusters with the pinned segmenter. Compare the frontend and backend count and decision independently.

### 3. Verify the result

Report the inaccurate boundary and whether its count or acceptance differs. Preserve language and segmentation version differences as compatibility evidence.

## Examples

A decomposed accent followed by a joined emoji is accepted by the frontend under a limit of two, while a backend counts seven UTF-16 units. The illustrative expected result is two clusters and a backend mismatch. Run `node verify.mjs --self-test` on the extracted reference. Audit the selected fixture or evidence with `node verify.mjs --audit evidence.json`.

## Limitations

- The result is scoped to the declared runtime and supported segmentation. It does not guarantee every Unicode or locale implementation produces the same segmentation.
- This audit never truncates input and does not use the HTML maxlength attribute as a grapheme oracle.
- UAX 29 defines the segmentation model. The configured acceptance limit and exact cross-boundary agreement are project policy.

## Safety and side effects

Use synthetic strings for shared tests. Replay locally with no form submission or backend call.

## Sources and related skills

- [Unicode UAX 29](https://www.unicode.org/reports/tr29/)
- [Unicode 17.0 GraphemeBreakTest](https://www.unicode.org/Public/17.0.0/ucd/auxiliary/GraphemeBreakTest.txt)
- [cinematic-ui-ux](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/cinematic-ui-ux/SKILL.md)
- [title-meta-length-counter](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/title-meta-length-counter/SKILL.md)
