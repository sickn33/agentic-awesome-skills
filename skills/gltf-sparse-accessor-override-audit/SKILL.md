---
name: gltf-sparse-accessor-override-audit
description: "Replay decoded SCALAR sparse overrides and compare the observed elements after the loader applies them."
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

# glTF Sparse Accessor Override Audit

## Overview

Replay decoded SCALAR sparse overrides and compare the observed elements after the loader applies them. Interpret findings within the stated evidence profile.

## When to Use

- Use when an optimized export renders stale values or zero-initialized base elements are misread.
- Use the linked related guides for upstream creation or deployment workflows.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply count, sparse_count, indices, values, base values or null, and observed elements. All arrays contain decoded bounded numbers and follow the accessor's stored order.

### 2. Evaluate the records

Check the strictly increasing indices and the sparse and base cardinalities. Apply overrides to the supplied base or zero base, then compare exact decoded elements.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because an optimized export renders stale values or zero-initialized base elements are misread.

Overriding indices 1 and 3 on four zeroes produces [0,4,0,8]. A zero remaining at index 3 yields sparse_overlay_mismatch. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- The SCALAR projection omits offsets, component normalization, compressed data and the sparse accessor binary format. Values are already decoded.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [Khronos glTF 2.0 Specification, Sparse accessors §3.6](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)
- [threejs-loaders](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-loaders/SKILL.md)
- [threejs-animation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-animation/SKILL.md)
