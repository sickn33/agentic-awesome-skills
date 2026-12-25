---
name: gltf-material-uv-binding-audit
description: "Check whether the primitive supplies the effective TEXCOORD attribute for each staged texture binding."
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

# glTF Material UV Binding Audit

## Overview

Check whether the primitive supplies the effective TEXCOORD attribute for each staged texture binding. Interpret findings within the stated evidence profile.

## When to Use

- Use when a material export selects a different UV channel than the primitive provides.
- Use the linked related guides for upstream creation or deployment workflows.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply uv_sets as decoded TEXCOORD_n indices, bindings with slot, tex_coord or null and transform_coord or null, and boolean consumer_supports_transform.

### 2. Evaluate the records

Resolve the default TEXCOORD_0 and apply the KHR_texture_transform texCoord override only in the supported consumer profile. Compare the effective channel with the primitive attributes.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a material export selects a different UV channel than the primitive provides.

A client with the extension uses UV1. If fallback uses UV0 and only UV1 exists, report effective_uv_attribute_missing. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Checks channel presence in one primitive. UV values, coordinate math, sampling, extension requirements and color management are separate.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [Khronos glTF 2.0 Specification, Texture coordinates and KHR_texture_transform](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)
- [KHR_texture_transform registry entry](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_texture_transform/README.md)
- [threejs-loaders](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-loaders/SKILL.md)
- [threejs-animation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-animation/SKILL.md)
