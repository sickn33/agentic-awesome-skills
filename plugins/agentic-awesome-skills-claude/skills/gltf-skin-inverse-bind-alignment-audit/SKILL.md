---
name: gltf-skin-inverse-bind-alignment-audit
description: "Check an inverse-bind accessor's type, coverage of the joint list and affine fourth rows in a captured skin."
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

# glTF Skin Inverse Bind Alignment Audit

## Overview

Check an inverse-bind accessor's type, coverage of the joint list and affine fourth rows in a captured skin. Interpret findings within the stated evidence profile.

## When to Use

- Use when a rig transfer breaks skinning because the exported accessor is incomplete or its matrix rows are misread.
- Use the linked related guides for upstream creation or deployment workflows.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply unique joint indices and matrices as null or an object with component, shape, count and affine_rows. Extract each row by glTF's column-major order before calling the harness.

### 2. Evaluate the records

Treat an absent accessor as implied identity. Check FLOAT MAT4, at least one matrix per joint and the affine fourth row for every captured matrix.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a rig transfer breaks skinning because the exported accessor is incomplete or its matrix rows are misread.

A skin with three joints and two inverse-bind matrices yields inverse_bind_matrix_count. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Does not reconstruct skeleton hierarchy, confirm joint-to-matrix semantic ordering, test invertibility or assert visual skinning quality.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [Khronos glTF 2.0 Specification, Skins §3.7.3.1](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)
- [threejs-loaders](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-loaders/SKILL.md)
- [threejs-animation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-animation/SKILL.md)
