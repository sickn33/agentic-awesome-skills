---
name: bagit-payload-fixity-verification
description: "Recompute SHA-256 or SHA-512 against the exact authorized bytes of one BagIt payload member."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-05"
author: Koushik-Katkam
tags: [preservation, validation, offline]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/ba1f53c01b92748068f2e2a2d2fd2efaef817392/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2972. Code and third-party material have separate terms."
---

# BagIt Payload Fixity Verification

## Overview

Recompute SHA-256 or SHA-512 against the exact authorized bytes of one BagIt payload member. Interpret findings within the stated evidence profile.

## When to Use

- Use when a transferred file has the expected size but could have changed during handoff.
- Choose `bagit-payload-manifest-coverage-audit` if you need to find unlisted paths across the bag.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply algorithm, digest copied from one manifest, and payload_hex for the complete member up to 16 KiB. Keep the original manifest entry and byte scope with the evidence.

### 2. Evaluate the records

Compute the selected digest over precisely the supplied bytes. Normalize permitted hex case in the manifest digest and compare values.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a transferred file has the expected size but could have changed during handoff.

Replacing abc with abd without changing the recorded digest yields bagit_payload_digest_disagrees. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- This checks byte identity against one recorded digest for a small complete member. It does not establish manifest authenticity, whole-bag inventory or larger-file streaming.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [RFC 8493 §2.1.3, §2.4 and §3](https://www.rfc-editor.org/rfc/rfc8493)
- [git-submodule-release-archive-coverage](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-submodule-release-archive-coverage/SKILL.md)
- [git-lfs-pointer-payload-audit](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-lfs-pointer-payload-audit/SKILL.md)
