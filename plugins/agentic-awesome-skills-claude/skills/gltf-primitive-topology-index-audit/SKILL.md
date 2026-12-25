---
name: gltf-primitive-topology-index-audit
description: "Check an indexed TRIANGLES primitive for invalid index values, incomplete groups and reserved primitive restart sentinels."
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

# glTF Primitive Topology Index Audit

## Overview

Check an indexed TRIANGLES primitive for invalid index values, incomplete groups and reserved primitive restart sentinels. Interpret findings within the stated evidence profile.

## When to Use

- Use when an exported triangulated mesh shows holes or a draw path rejects an uploaded index stream.
- Use the linked related guides for upstream creation or deployment workflows.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply mode 4, position_count, unsigned component code and decoded indices from one primitive. Retain their original sequence.

### 2. Evaluate the records

Compare index count with triangle grouping. Check every raw index against the declared attribute count and exclude the sentinel for its component width.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because an exported triangulated mesh shows holes or a draw path rejects an uploaded index stream.

For four vertices the vertex index 4 yields vertex_index_out_of_range. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Other draw modes, non-indexed primitives, strip winding, degeneracy, and geometry appearance are outside scope.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [Khronos glTF 2.0 Specification, Meshes and indices §3.7.2](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)
- [threejs-loaders](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-loaders/SKILL.md)
- [threejs-animation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-animation/SKILL.md)
