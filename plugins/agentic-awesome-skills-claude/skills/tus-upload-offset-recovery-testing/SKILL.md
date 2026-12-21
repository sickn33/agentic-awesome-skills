---
name: tus-upload-offset-recovery-testing
description: "Replay saved tus 1.0.0 HEAD and PATCH evidence to verify offset readback, accepted chunks and stale-offset conflict preservation."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [tus, uploads, http]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# tus Upload Offset Recovery Testing

## Overview

Inspect an authorized trace of one resumable upload to check whether interrupted or repeated writes preserve the expected offset. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when testing a client's resume path after it loses a response or retries a PATCH with an older offset.
- If a separate storage adapter finalizes parts, inspect the provider's completion and checksum evidence independently.

## Prerequisites

Supply a saved sequence for one existing tus 1.0.0 upload with a known length, fixed initial offset and a separate readback after each event. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Record the accepted upload length and initial offset. Strip credentials and URLs from the local transcript and preserve request, response and readback offsets.

### 2. Perform the task

Replay in chronological order. Confirm successful HEAD returns the current offset. For a conflicting PATCH require 409 and an unchanged offset. For the declared successful PATCH case compare the exact new offset.

### 3. Verify the result

Report the first divergent event or malformed record. Correlate a production failure with original server evidence if authorized.

## Examples

After storing four bytes, a client retries offset zero, receives 409 and observes offset four, then resumes at four. The illustrative expected result is a clean trace with no findings. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- The profile covers known-length, sequential core requests to an existing upload under expected success conditions. Creation, asynchronous races, termination and checksum extensions are outside scope.
- Offsets verify the recorded state transition. Content integrity needs its own byte-level check.
- The tus 1.0.0 core protocol defines stale offset rejection and HEAD/PATCH headers. Expecting success for a matching PATCH is a fixture policy.

## Safety and side effects

Read a saved trace only. The harness sends no HTTP requests and changes no upload.

## Sources and related skills

- [tus resumable upload protocol 1.0.0 core](https://tus.io/protocols/resumable-upload#core-protocol)
- [aws-s3](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/aws-s3/SKILL.md)
- [api-documenter](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/api-documenter/SKILL.md)
