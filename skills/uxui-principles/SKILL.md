---
name: uxui-principles
description: "Audit a concrete user flow for usability and accessibility with reproducible findings and targeted remediation."
category: design
risk: safe
source: community
date_added: "2026-04-03"
author: uxuiprinciples
tags: [ux, ui, design, evaluation, principles, antipatterns, accessibility]
tools: [claude, cursor, windsurf]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/87b76a6084fa1f194041f2bf931451a248c8a662/LICENSE-CONTENT"
license_attribution: "Original AAS prose in the revised guide, PR #2843. Earlier material, software and supporting files are outside this declaration."
---

# Uxui Principles

## When to Use

Audit a concrete user flow for usability and accessibility with reproducible findings and targeted remediation.

## Workflow

1. Choose one task and define entry state, success condition and target devices. Walk the happy path, a failed input, and recovery from that failure.
2. At each step inspect whether users see the available action, understand its effect and receive timely feedback. Check keyboard navigation, accessible labels and focus after validation errors.
3. For each issue record the step, observed symptom, user impact, remediation and a way to verify the fix. Prioritize task blockers over presentation differences.
4. When the user requests upstream-specific criteria, load only the relevant evaluator from the [upstream collection](https://github.com/uxuiprinciples/agent-skills) as reference and indicate which named criteria were applied.

## Example

Keyboard-submit an incomplete checkout form. Verify that focus reaches the first invalid field, the error is associated with that field and the valid entries are preserved.

## Limitations

Work within the available tools, evidence and user-authorized scope. Identify inputs or verification that are still missing.
