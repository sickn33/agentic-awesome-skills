---
name: dont-treat-the-symptoms
description: "Use when you need to trace recurring agent, tool, browser, and workflow failures to the first violated contract and repair the causal mechanism rather than masking errors with retries or..."
category: debugging
technologies: []
risk: none
source: "https://github.com/MoonlightClarity/blackice-skills"
source_repo: "MoonlightClarity/blackice-skills"
source_type: "external"
license: "Apache-2.0"
license_source: "https://github.com/MoonlightClarity/blackice-skills/blob/main/LICENSE"
date_added: "2026-12-30"
author: "MoonlightClarity"
tags: ["verification", "blackice", "agent-discipline"]
---
# Don't Treat the Symptoms

Use when a system is busy but the requested outcome is not advancing, when a fault recurs despite a local fix, or when a repair only changes how the failure looks.

## Establish the actual failure

1. Write the **user's required result** and a measurable success criterion. Distinguish the result from tool success, intermediate activity, plans, model-authored progress reports, and UI indicators.
2. Gather chronological evidence. Retain **each tool failure as a separate receipt**, not just the latest: time, operation, error code, target identity, dispatch/effect status, and relevant environment state. Mark missing evidence; a failed return is not proof that an external effect did not occur.
3. Trace the full causal chain: goal-control and progress policy, planning, prompt delivery, tool contracts and result projection, adapters, native browser or host, filesystem/OS, and external services. Identify the **first observable contract violation**, not merely the last symptom.

## Test hypotheses, not patches

4. Keep cause, contributing condition, symptom, mitigation, and unknown distinct. Repeated searches, premature final answers, stale references, and generic errors demand explanations; they are not explanations themselves.
5. When plausible causes compete, run a discriminating test at the next lower layer. Reproduce a browser fault without the model; reproduce goal-control accounting without the browser. Compare a failing path to an unaffected control. Inspect actual source code and durable receipts.
6. Ask of a proposed fix: *Would it also reduce failures if the alleged cause were absent?* If yes, it may be useful resilience work but does not establish root-cause removal. Label it accordingly.

**Distinguish inference from masking.** First check whether the agent inferred the ordinary delegated scope correctly. Then check whether excessive deference promoted an invented exception into a veto. A later successful recovery does not establish first-pass calibration; diagnose both stages separately.

## Repair and verify

7. Repair the layer that owns the broken contract: state ownership, identity binding, lifecycle fencing, dispatch semantics, outcome evidence, persistence, or scheduling. Do not substitute more prompts, additional retries, or a reassuring dashboard for a deterministic bug.
8. Preserve confirmed and uncertain effects. Do not blindly replay applications, payments, edits, sends, or other consequential operations to get another receipt.
9. Test the original reproduction, an unaffected control, and important boundaries (stale state, interruption, concurrency, archive/restore, sustained workload as relevant). An invalid request must not mutate state. A passing test establishes only the conditions actually tested.
10. Re-measure the actual user outcome after integration and installation. A green suite, a compiled installer, a new plan, or reduced error counts do not by themselves prove restored throughput. Report residual failures and uncertain causes instead of claiming success prematurely.

## Delivery

Report in this order: **observed outcome gap → evidence → causal mechanism and falsifying test → owning-layer correction → real verification → remaining risks**. Separate observation from inference. Execute supported repairs now rather than ending with a proposal. If a candidate fails, try an independent feasible path; a local obstacle is not automatically a task-level stop.

**Examples of false progress:** many job-search turns without a verified new application; a successful click without employer confirmation; novel reasoning resetting a progress counter; thousands of page observations while an embedded renderer loses lifecycle identity; a generic "Workspace tool failed" banner obscuring a PowerShell or Node syntax error.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `general-skills-20261225`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
