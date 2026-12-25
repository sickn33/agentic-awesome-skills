---
name: gltf-animation-sampler-timing-audit
description: "Check decoded glTF transform key times and sampler output cardinality for STEP, LINEAR and CUBICSPLINE."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-05"
author: Koushik-Katkam
tags: [gltf, validation, offline]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# glTF Animation Sampler Timing Audit

## Overview

Check decoded glTF transform key times and sampler output cardinality for STEP, LINEAR and CUBICSPLINE. Interpret findings within the stated evidence profile.

## When to Use

- Use when an exported transform track stutters or a loader consumes spline tangents as ordinary frames.
- Use the linked related guides for upstream creation or deployment workflows.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply path translation, rotation or scale, interpolation, decoded times in seconds and output_count from the target accessor.

### 2. Evaluate the records

Check nonnegative strictly increasing key times. Require one output per key for STEP and LINEAR and three for cubic with its minimum input count.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because an exported transform track stutters or a loader consumes spline tangents as ordinary frames.

Three cubic keys require nine outputs. A three-element output yields animation_output_count_mismatch. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Covers only transform sampler timing and element counts. Morph weights, tangent values, quaternion normalization and clock playback remain separate.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [Khronos glTF 2.0 Specification, Animations §3.11 and §5.8](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)
- [threejs-loaders](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-loaders/SKILL.md)
- [threejs-animation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-animation/SKILL.md)
