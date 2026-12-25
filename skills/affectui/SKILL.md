---
name: affectui
description: "Choose AffectUI registry components for a React agent interface and map runtime events to accessible view states."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-14"
tags: [affectui, frontend]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/3a1467f63272cfe943f8945a4e71821192cb9674/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3204. Code and third-party material have separate terms."
---

# AffectUI component selection

## When to Use

Choose AffectUI registry components for a React agent interface and map runtime events to accessible view states.

## Prerequisites

Review the existing React shell, registry aliases, theme tokens and a redacted event sample. Identify the stable run and tool-call IDs before choosing a trace view.

## How It Works

1. Compare the item page with the local component inventory. List new dependencies, shared primitives and collision paths. Prefer reusing an existing composer when only the run detail is missing.
2. Group streamed updates by run ID and deduplicate by event ID. Keep approval pending until the server confirms the decision. Put progress in a status region and retain keyboard focus on retry.

## Examples

> Show a failed subagent under a successful parent after reconnect.

### Verification

Replay the same failure twice. Expect one failed child row, an unchanged parent badge and a keyboard-reachable retry action.

## Limitations

A rendered approval card grants no permission. Registry entries may overwrite customized primitives. Do not install them during selection.

## Safety and side effects

Use supplied examples or an authorized local project in read-only mode. Return a proposed change and its checks. Keep private inputs local and label any checks you could not perform.

## Sources and related skills

[Project reference at a fixed revision](https://github.com/flohoeller/affectui/tree/2ade127c5eaf36fa367a3e9353037c1b9f2a736c/skills/affectui)
