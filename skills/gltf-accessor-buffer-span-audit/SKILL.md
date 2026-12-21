---
name: gltf-accessor-buffer-span-audit
description: "Check a non-sparse glTF accessor's byte range and alignment before decoding packed or interleaved SCALAR and VEC elements."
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

# glTF Accessor Buffer Span Audit

## Overview

Check a non-sparse glTF accessor's byte range and alignment before decoding packed or interleaved SCALAR and VEC elements. Interpret findings within the stated evidence profile.

## When to Use

- Use when an interleaved accessor reads beyond its bufferView or breaks component or vertex alignment.
- Use the linked related guides for upstream creation or deployment workflows.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply integer buffer_length, view_offset, view_length, accessor_offset, count, component, stride or null, shape SCALAR/VEC2/VEC3/VEC4, and boolean vertex. Use exact byte counts and offsets with defaults already applied.

### 2. Evaluate the records

Find the component width and unpadded vector size. Check component and vertex alignment separately. Calculate the last element end from offset, stride, count and size and compare it with the bufferView.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because an interleaved accessor reads beyond its bufferView or breaks component or vertex alignment.

Four VEC3 floats at stride 16 need 60 bytes from offset zero. A view of 59 bytes yields accessor_beyond_view. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- MAT padding, sparse data, extension-defined storage and the decoded elements are outside scope. The capture is a single accessor and its view.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [Khronos glTF 2.0 Specification, Binary data and accessor alignment §3.6](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)
- [threejs-loaders](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-loaders/SKILL.md)
- [threejs-animation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-animation/SKILL.md)
