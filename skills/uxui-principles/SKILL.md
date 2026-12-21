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
license: NOASSERTION
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/7ade4c2e27f996e647ceaefe5091b29734d7e79c/skills/uxui-principles/SKILL.md"
license_attribution: "Source lead: uxuiprinciples/agent-skills. Locate the license or author grant covering this guide at the imported revision."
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
