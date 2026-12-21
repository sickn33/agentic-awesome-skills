---
name: gltf-morph-target-order-compatibility
description: "Compare primitive target counts and mesh or node weights, then detect reordered product-defined morph target labels."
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

# glTF Morph Target Order Compatibility

## Overview

Compare primitive target counts and mesh or node weights, then detect reordered product-defined morph target labels. Interpret findings within the stated evidence profile.

## When to Use

- Use when an exporter changes the meaning of a morph weight even though the primitive still loads.
- Use the linked related guides for upstream creation or deployment workflows.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply primitive_counts, mesh_weights or null, node_weights entries or null, and expected_labels and observed_labels from the exporter contract. Use empty label arrays if names are unavailable.

### 2. Evaluate the records

Verify shared target counts and weight cardinality. Compare independently sourced labels in exact order when the product uses stable names.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because an exporter changes the meaning of a morph weight even though the primitive still loads.

A fixture that swaps smile and blink yields exported_target_order_disagrees. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Labels are a project contract. There is no visual blending, vertex delta or complete morph accessor verification.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [Khronos glTF 2.0 Specification, Morph targets §3.7.2.2](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)
- [threejs-loaders](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-loaders/SKILL.md)
- [threejs-animation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-animation/SKILL.md)
