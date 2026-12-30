---
name: first-principles-skill-design
description: "Use when you need to design, distill, or revise reusable skills from past conversations, failures, or workflows using first principles and problem structure rather than one-off domain fixes."
category: skill-authoring
technologies: []
risk: none
source: "https://github.com/MoonlightClarity/blackice-skills"
source_repo: "MoonlightClarity/blackice-skills"
source_type: "external"
license: "Apache-2.0"
license_source: "https://github.com/MoonlightClarity/blackice-skills/blob/main/LICENSE"
date_added: "2026-12-30"
author: "MoonlightClarity"
tags: ["design", "blackice", "agent-discipline"]
---
# First-Principles Skill Design

Use when turning a recurring pattern, failure analysis, or workflow into a reusable skill, or when revising an overly specialized skill so it transfers across domains.

## Principles

1. Gate on problem structure, not surface incidents. Create a skill only for a recurring decision structure, failure mode, or analytical pattern, never for a one-off bug, single tool quirk, or niche scenario.
2. Audit the record, not the story. Before distilling from a past session or failure, inspect the actual execution record, tool outputs, or reasoning trace. Post-hoc explanations often invent a neat cause that does not match what actually happened.
3. Abstract upward until domain nouns disappear. Strip session-specific tools, filenames, entities, and vertical jargon until the guidance transfers cleanly to unrelated domains while staying concrete enough to change behavior.
4. Teach decision boundaries, not rigid checklists. State the underlying trade-off and specify both when to act and when to hold back so the skill does not overcorrect into the opposite failure mode.
5. Pair methods with live warning signs. Include the exact rationalization habits or shortcuts that signal the failure mode is happening in real time.
6. Prune instead of piling up. When a general first-principles skill supersedes narrow drafts, disable or replace the narrow skills rather than accumulating overlapping ones.
7. Separate local provenance from official releases. Skills created by an agent land in the local `Agent-created skills` bucket (`createdBy: 'agent'`) by default and are never official or shipped in a release unless the user explicitly reviews, generalizes, and promotes them. If a skill encodes one user's personal facts, machine details, or account preferences, label it clearly as user-specific and keep it strictly local.

## Method

1. Verify the root cause from primary evidence:

   - Read the actual transcript, diff, logs, or reasoning trace from the source incident.
   - Distinguish between missing capability, missing lookup, misapplied threshold, and post-hoc rationalization.
2. Extract the structural problem:

   - Rewrite the failure or success pattern without any proper nouns, product names, or domain terms from the original case.
   - Check the altitude: if the rule collapses into a platitude ("be careful", "double-check"), it is too abstract; if it still names a specific domain or tool, it is too narrow.
3. Define the two-sided boundary:

   - State what triggers the skill and what action it requires.
   - State the counter-condition where the opposite action is right (for example, irreversible or uninferable gaps vs. low-cost inferences).
4. Draft compactly in four parts:

   - Principles: 3 to 6 short rules explaining why the behavior matters.
   - Method: an ordered, actionable decision procedure.
   - Warning signs: concrete phrases or impulses that mean stop and re-check.
   - Example: one short, domain-neutral illustration showing wrong, right, and boundary cases.
5. Pressure-test and clean up:

   - Test whether the draft works cleanly on two unrelated domains without changing a word.
   - Write a trigger description focused on the problem structure so the skill activates when needed and stays quiet otherwise.
   - Disable or consolidate any older narrow skills that the new skill replaces.

## Warning Signs

Any of these means the draft needs another pass before saving:

- The title or body names a specific project, person, filename, or narrow vertical from one chat.
- A personal, machine-specific, or agent-drafted local skill is being bundled into a release without explicit user review and generalization.
- The skill was written from a user's or model's memory of a failure without checking what actually happened.
- Every rule pushes in one direction with no boundary against overcorrection.
- The guidance only restates generic advice without telling the model what to do differently at a specific decision point.

## Example

An assistant fails to verify a generated report in one specific tool and someone proposes a skill called "Weekly Sales PDF Checker".

- Wrong: save a skill full of sales-report filenames, chart rules, and tool commands that only apply to one workflow.
- Right: inspect why verification failed (trusting build logs instead of viewing the rendered output), abstract the problem structure (independent verification from the recipient's perspective), and save a domain-agnostic skill that works for documents, code, and analyses alike.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `blackice-improvements-20261224`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
