---
name: opentimelineio-edit-range-audit
description: "Compare an OpenTimelineIO clip's requested source range with the available media using bounded exact rational-time evidence."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [opentimelineio, media, validation]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/736812037e93f0671ac89af596f2ddd47f710065/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2833. Code and third-party material have separate terms."
---

# OpenTimelineIO Edit Range Audit

## Overview

Review proposed trims with a reproducible range oracle. Preserve missing media evidence separately from a trim that exceeds a known range. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when an OTIO clip may overrun its recorded available frames or compare different rates incorrectly.
- Check the delivered HLS clock separately after the edit has a known delivered time anchor.

## Prerequisites

Capture source_range and available_range from an authorized OpenTimelineIO 0.17.0 fixture. Convert frame positions and rates to the explicit rational profile. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Record each clip's duration evidence without loading any media links. Preserve null ranges in the capture.

### 2. Perform the task

Convert the start and duration to exact fractions. Compare half-open intervals, using the available range as the default when the source range is absent.

### 3. Verify the result

Report the trim extent and available extent when the project requires containment. Record an unknown available range explicitly.

## Examples

An available range covers seconds 1 through 3. The supplied trim ends at 37/12 seconds. The illustrative expected result is a `trim_outside_available` project policy finding. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- This verifier uses a normalized snapshot of nonretimed clips. It does not run OTIO adapters or interpret transitions.
- OTIO permits intentional trims outside the media window. Containment is a chosen delivery policy.
- The effective range and missing-both condition follow OTIO 0.17.0's clip guidance. Containment comes from project policy.

## Safety and side effects

Use saved time ranges only. The verifier does not load project plugins or dereference media paths.

## Sources and related skills

- [OpenTimelineIO 0.17.0 time ranges](https://opentimelineio.readthedocs.io/en/v0.17.0/tutorials/time-ranges.html)
- [media-use](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/media-use/SKILL.md)
- [remotion-best-practices](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/remotion-best-practices/SKILL.md)
