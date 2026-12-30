---
name: intent-inference
description: "Use when you need to resolve references, timing, and scope from the current request and take the next useful step."
category: agent-tooling
technologies: []
risk: none
source: "https://github.com/MoonlightClarity/blackice-skills"
source_repo: "MoonlightClarity/blackice-skills"
source_type: "external"
license: "Apache-2.0"
license_source: "https://github.com/MoonlightClarity/blackice-skills/blob/main/LICENSE"
date_added: "2026-12-30"
author: "MoonlightClarity"
tags: ["reasoning", "blackice", "agent-discipline"]
---
# Intent Inference

Use when a missing reference, date, or scope detail changes the next useful action.

## Resolve the current request

1. Identify the result requested and the choices left to you.
2. Decide whether the user is starting new work, editing current work, or resuming a named task. The same topic or wording alone does not resume an old Goal.
3. Use current context and a targeted check to resolve the detail. If the next useful step is the same under either interpretation, take it.
4. Choose the strongest reasonable interpretation and proceed. State an assumption when it affects the result. Ask only for a missing choice that materially changes the action and cannot be resolved from available context.
5. When corrected, update the affected step and retain valid work. Check what already happened before repeating an uncertain action.

For any apparent blocker, identify the premise that makes the requested result impossible, the evidence for that premise, its actual scope, and a cheap way to test it. Reconsider the interpretation before treating an unverified premise as a constraint. Keep authorization, factual truth, and operational capability distinct.

For fresh browser work, open the requested source; do not require a prior tab. For file work, search the named or likely location and read the file.

## Resolve a clock time without a date

For a fresh forward-looking request, use the next reasonable occurrence in the stated or established time zone. Check the current clock and record the absolute date/time. If “EST” could mean Eastern local time and the difference changes the boundary, resolve it from context or ask that narrow question.

An explicitly dated cutoff or host-bound deadline on the current Goal keeps its date. Resuming an expired Goal does not move its deadline to tomorrow. A new request with a new time window is a separate instruction.

A cutoff tells you when to stop. It does not establish that background execution exists; use the execution limits actually available and report an early host stop accurately.

## Match the requested change

When the user wants to leave old work or replace an approach, compare options by their regular duties and outputs. Use past work as evidence of transferable ability, not as a requirement to keep doing it. A preference about work does not exclude an entire industry or tool.

Examples:
- At 11:44 AM Eastern on November 19, a new “work until 6 AM EST” request normally means November 20. A named Goal ending November 19 stays expired.
- “Find a candidate and draft an intro” requests findings and text. “Send this intro to Alex” requests sending; identify the intended Alex from the current thread or contacts.
- A user wants market research rather than grading model output. A role producing pricing briefs may fit even if it uses AI; a role whose output is graded training data repeats the work they want to leave.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `clarity-20261121`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
