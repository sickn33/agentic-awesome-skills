---
name: gltf-node-hierarchy-scene-audit
description: "Detect node cycles, multiple parents and scene roots that have parents in a captured glTF hierarchy."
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

# glTF Node Hierarchy and Scene Audit

## Overview

Detect node cycles, multiple parents and scene roots that have parents in a captured glTF hierarchy. Interpret findings within the stated evidence profile.

## When to Use

- Use when a packaging or merge step creates a scene that different loaders traverse differently.
- Use the linked related guides for upstream creation or deployment workflows.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply children as a node-indexed array of child-index arrays and scene_roots as an array of root-index arrays. Preserve nodes unused by scenes.

### 2. Evaluate the records

Validate references and compute incoming edges. Use an iterative queue to detect cyclic dependencies. Report scene roots that are not roots in the node hierarchy.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a packaging or merge step creates a scene that different loaders traverse differently.

A scene root referenced as another node's child yields scene_root_has_parent. A cycle yields node_graph_cycle. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- The check omits transforms, joint common-root constraints and scene resource existence. References may repeat across distinct scenes.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [Khronos glTF 2.0 Specification, Scenes and nodes §3.5](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)
- [threejs-loaders](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-loaders/SKILL.md)
- [threejs-animation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/threejs-animation/SKILL.md)
