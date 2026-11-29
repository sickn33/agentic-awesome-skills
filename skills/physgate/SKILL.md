---
name: physgate
description: "Physics-gated scientific computing workflow: Socratic alignment, frozen SPEC.md physics tests, isolated worktrees, and cross-family blind review."
category: development
risk: critical
source: self
source_type: self
source_repo: oldsixxiaolv/PhysGate
license: MIT
license_source: "https://github.com/oldsixxiaolv/PhysGate/blob/2a154aac04ee9ad66eb09fb7063b01ab2f980f7f/LICENSE"
date_added: "2026-11-28"
author: oldsixxiaolv
tags: [science, physics, research, verification, worktrees, blind-review]
---

# PhysGate — Turn AI into a Physicist

> **Iron Rule (Zero Exceptions)**: Violating the letter of this protocol violates its spirit. Manual invocation is intended via `/physgate` or `$physgate` (manual invocation only; never auto-trigger on unrelated tasks). At every human sign-off checkpoint marked `🛑 STAGE GATE`, **never advance to the next stage, never write production scientific code early, and never invoke review agents early until the user replies explicitly**.

## Overview

PhysGate is a 7-stage gated workflow for bounded scientific computing and physics modeling micro-tasks. Coding agents frequently produce clean code that exits `0` while silently violating conservation laws, coordinate metric factors, or thermodynamic conventions. PhysGate prevents silent physical errors by separating assumption alignment (`QA_RAW.md`), frozen physics contracts (`SPEC.md` + `PC-01..N`), isolated `git worktree` implementation (`TICKETS.md`), and fail-closed cross-family read-only blind review (`REVIEW_BOARD.md`).

- **Focus on Scientific Micro-Tasks**: Decompose clear, bounded micro-tasks for tight human–AI collaboration. If the user's initial request is overly broad, narrow Stage 1 down to the single core verifiable micro-task first.
- **On-Demand Progressive Disclosure (Anti-Premature Coding)**: To prevent context pollution and premature coding, **only `Read` the `references/` and `templates/` files for the exact stage you are entering**—never preload all reference documents and templates upfront.

## When to Use

- Use when explicitly invoked (`/physgate` or `$physgate`) for a scientific computing, numerical modeling, or physical diagnostics micro-task that requires aligning definitions, units, and assumptions against literature before coding.
- Use when the task requires non-circular automated physics constraint tests (conservation laws, dimensional consistency, limiting regimes, or external standard cross-checks) and cross-family read-only blind peer review.
- **Do not use** for quick exploratory plotting, general web/CRUD software development, or tasks that do not require human stage gates or physics-constraint verification (use a general coding or plotting skill instead).

## Prerequisites

- **Git repository** in the target workspace (required for Stage 4 integration branch and isolated `git worktree` slices).
- **Declared runtime environment** (e.g., Python `>= 3.10` with `pytest` in `venv`/`conda`/`uv`) for executing automated physics constraint tests in Stages 4, 6, and 7.
- **External read-only reviewer CLIs (`>= 2` distinct foundation model families)** configured and authorized by the user before Stage 5 (e.g., `codex exec -s read-only`, `gemini`, `claude -p --permission-mode plan`, or `opencode --agent plan`). External reviewer calls use the user's existing CLI accounts/quotas and send only the specified local project files/prompts to those configured providers.

---

## Stage Overview & Hard Gates

| Stage | Core Actions | On-Demand Reference | Hard Stage Gate & Completion Criteria |
| :--- | :--- | :--- | :--- |
| **Stage 1**<br>Dual-Register Socratic Questioning | Inspect reference literature and objective workspace facts; ask open-ended questions (**no recommended answers, no multiple-choice or binary `(a)/(b)` menus**; every question has **Technical + Plain-Language** registers); **append every turn verbatim to `QA_RAW.md` in real time**; probe literature conflicts and hidden assumptions | [`./references/01-socratic-questioning.md`](./references/01-socratic-questioning.md) | `🛑 GATE 1`: **Stop immediately after each round of questions** and wait for the user to answer item by item.<br>**Done when**: Every task boundary, literature conflict, and hidden physical/numerical assumption has been decided by the user and logged verbatim in `QA_RAW.md`. |
| **Stage 2**<br>Initial Research Design Review | Present the complete initial research design in **both Technical and Concise Plain-Language** registers, plus **rejected alternatives and why** (appended verbatim to `QA_RAW.md`) | Same (`01`, Section 4) | `🛑 GATE 2`: **Stop immediately after presenting** and wait for user approval or revisions.<br>**Done when**: The user explicitly approves the research design direction (or revisions have been re-reviewed and approved). |
| **Stage 3**<br>Physics Constraints & Contract Freeze | **3a** Propose candidate first-principles physics constraints (`PC-01..N`) and ask the user to edit/supplement;<br>**3b** After user feedback, present the **final research design + physics constraints table** for final sign-off;<br>**3c** Immediately freeze `SPEC.md`, seal the pre-implementation `QA_RAW.md`, and echo both file paths to the user | [`./references/02-constraints-spec-tickets.md`](./references/02-constraints-spec-tickets.md)<br>[`./assets/SPEC.template.md`](./assets/SPEC.template.md) | `🛑 GATE 3a`: **Stop after presenting candidate constraints** and wait for user feedback.<br>`🛑 GATE 3b`: **Stop after presenting final design + constraints** and wait for explicit sign-off.<br>**Done when**: Upon sign-off, `SPEC.md` and verbatim `QA_RAW.md` are frozen on disk and echoed to the user. |
| **Stage 4**<br>Lightweight Slicing, Worktree Implementation & Self-Check | Generate `TICKETS.md` (**2–4 sequential/parallel vertical slices**); commit the frozen contract baseline on a new integration branch; **implement each slice in an isolated `git worktree` + dedicated branch**, then merge; code every `PC-XX` into non-circular automated tests and run the first empirical test log | Same (`02`, Sections 3–5)<br>[`./assets/TICKETS.template.md`](./assets/TICKETS.template.md) | **Internal Verification Gate**:<br>**Done when**: All `TICKETS.md` slices are merged into the integration branch, first-pass results exist, and **all automated physics constraint tests empirically PASS with full logs saved**. |
| **Stage 5**<br>Cross-Family Blind Review & Clerk Synthesis | Initialize `REVIEW_BOARD.md`; dispatch **explicitly read-only** parallel blind audits to all configured `>= 2` external reviewers from **pairwise distinct foundation model families**, feeding **raw file paths only** (auditing both solver code and **anti-rubber-stamp tests**) and archiving verbatim raw outputs; spawn an independent non-voting **Clerk sub-agent** to synthesize verbatim joint action items | [`./references/03-independent-review.md`](./references/03-independent-review.md)<br>[`./assets/REVIEW_BOARD.template.md`](./assets/REVIEW_BOARD.template.md) | **Fail-Closed Circuit Breaker**: If any configured reviewer is disconnected, fails, times out, or has a duplicate/unknown base family, **abort immediately and report honestly—never roleplay**.<br>**Done when**: Raw blind audits and `REVIEW_BOARD.md` are archived byte-for-byte, and the Clerk produces a zero-omission verbatim synthesis preserving all disagreements. |
| **Stage 6**<br>First Remediation, Delta Re-Audit & Human Review | Fix tests and implementation per the joint action items (never relax `SPEC.md` tolerances; **any change to code, tests, or contract requires a read-only delta blind re-audit by the original external reviewers**); **re-run all physics constraint tests and paste real output logs**; submit to the user for review | Same (`03`, Section 5) | `🛑 GATE 4`: **Stop immediately after submitting** fixes, delta audit receipts, and real test logs; wait for user review.<br>**Done when**: The user provides supplementary physical conditions, revisions, or final sign-off. |
| **Stage 7**<br>Human Amendments & Final Verified Delivery | Append all Stage 6–7 user Q&A verbatim to `QA_RAW.md` in real time; amend `SPEC.md` and add automated tests; apply final code fixes and pass read-only delta re-audit by the original external reviewers; **re-run the entire physics test suite and paste full passing logs** before final delivery | Same (`03`, Section 6) | **Final Closure Criteria**: Every user-added physical condition is enforced by automated tests, all changes pass delta blind review, and **the complete physics test suite empirically passes with logs pasted**. |

---

## Execution Protocol (Mandatory for Main AI)

1. **On Invocation (`/physgate` or `$physgate`)**: Inspect objective facts in the user's referenced papers and workspace first; **`Read` ONLY** [`./references/01-socratic-questioning.md`](./references/01-socratic-questioning.md); log the initial prompt in `QA_RAW.md` under `Round 0`; post **Stage 1** Round 1 dual-register open questions (simultaneously logged to `QA_RAW.md`), then **stop immediately and wait for the user to answer item by item**.
2. **On Every Subsequent User Reply**: Append the user's exact words verbatim to `QA_RAW.md` first; check the current stage's **Done when** criteria in the table above—if unmet, stay in the current stage and keep aligning; if met, announce the transition to the next stage, `Read` only that stage's referenced files, and stop immediately at every `🛑 STAGE GATE`.

---

## High-Risk Red Flags & Anti-Rationalization Checklist

| Common Rationalization | PhysGate Iron Rule (Reality) |
| :--- | :--- |
| "Adding a recommended default or `(a)/(b)` binary choice saves the user time." | **Never offer recommended answers or any option menu.** Ask dual-register open-ended questions so the researcher decides in their own words. |
| "The paper probably assumes steady-state / hydrostatic / linear interpolation—I'll decide for them." | **Never silently invent hidden assumptions.** Any literature conflict or unspecified premise requires another open questioning round. |
| "The user just replied on physics constraints; I'll write `SPEC.md` and start coding right away." | **Never skip `GATE 3b`.** Present the final research design + physics constraints table and obtain explicit sign-off before freezing `SPEC.md`. |
| "I'll reconstruct `QA_RAW.md` from memory at Stage 3c and tidy up the wording." | **`QA_RAW.md` must be append-only verbatim from Round 0 onward** (protecting against context compaction). Never reconstruct, summarize, polish, or edit past turns. |
| "Splitting this 200-line script into 8 micro-tickets looks more disciplined." | **Never over-fragment.** Keep `TICKETS.md` strictly to **2–4** dependency-ordered vertical slices. |
| "The user is in a rush for tomorrow's group meeting—let's skip Stage 5 blind review or delta re-audit." | **Never skip cross-family blind review, delta re-audits, or any stage gate under time pressure.** |
| "External reviewer CLI failed or shares a model family—I'll spawn local sub-agents to roleplay." | **Roleplaying reviewers is strictly forbidden.** If an external reviewer fails, times out, or has a duplicate/unknown family, **abort immediately and report honestly**. |
| "I'll attach a brief summary explaining how careful my implementation is when sending to reviewers." | **Never contaminate blind review inputs.** Send raw file paths + neutral audit prompt only—zero summaries, self-praise, or leading questions. |
| "I only tweaked one constant / boundary line per user feedback—no need to re-run tests." | **Every code or constraint change requires re-running the entire physics test suite and pasting real output logs**, and relaxing tolerances to force green tests is forbidden. |

---

## Examples

Illustrative invocation and Stage 1 handoff (illustrative workflow behavior, not a measured live run):

```text
User request: /physgate Compute deep-ocean Brunt-Vaisala frequency N^2(z) and 0-700 m OHC from Argo profile ./data/argo_profile.nc following TEOS-10 conventions.
Inputs: ./data/argo_profile.nc, reference equations / literature notes in ./docs/
Expected result (Stage 1):
  1. Main AI logs Round 0 verbatim to QA_RAW.md without writing solver code.
  2. Main AI asks open-ended Technical + Plain-Language questions on reference pressure / local adiabatic lapse rate, salinity scale (SP vs SA), and vertical integration bounds, then stops at GATE 1 for explicit user answers.
  3. Only after GATE 1 -> GATE 2 -> GATE 3a -> GATE 3b sign-off does Main AI freeze SPEC.md, implement 2-4 git-worktree slices, run automated physics tests, and dispatch read-only cross-family blind audits.
```

## Limitations

- **Requires >= 2 distinct external reviewer model families for Stage 5**: If only one model family is available or an external reviewer CLI fails/times out, Stage 5 halts fail-closed rather than substituting a same-family or simulated review.
- **Not suited for one-shot autonomous generation**: Human sign-off at `GATE 1`, `GATE 2`, `GATE 3a`, `GATE 3b`, and `GATE 4` is mandatory; unattended batch runs cannot complete the protocol.
- **Does not replace physical ground-truth validation or experimental data**: Automated physics constraint tests catch unit, conservation, boundary, and discretization defects, but remain bounded by the equations and tolerances frozen in `SPEC.md`.
- **Git worktree requirement**: Stage 4 assumes a Git-initialized workspace with permission to create local branches and worktrees.

## Safety and Side Effects

- **Local file writes**: Creates and updates `QA_RAW.md`, `SPEC.md`, `TICKETS.md`, `REVIEW_BOARD.md`, `.physgate_reviews/`, solver/test files, and local test logs inside the user's project workspace.
- **Git state changes**: Stage 4 creates a dedicated integration branch, temporary `git worktree` directories, and local commits; it does not push to remote repositories unless the user explicitly asks outside this protocol.
- **External CLI calls & data egress**: Stage 5 and delta re-audits invoke user-configured read-only external reviewer CLIs (`codex exec -s read-only`, `gemini`, `claude -p --permission-mode plan`, etc.), transmitting referenced local workspace files to those configured model providers under the user's own accounts and usage limits. Keep secrets and private credentials out of reviewed files and logs.

## Sources and Related Skills

- **Canonical repository**: [oldsixxiaolv/PhysGate](https://github.com/oldsixxiaolv/PhysGate) (pinned commit `2a154aac04ee9ad66eb09fb7063b01ab2f980f7f`, MIT License retained in [`./LICENSE`](./LICENSE)).
- **Related skills in catalog**: Complements domain data/library skills such as `claude-scientific-skills`, `scientific-writing`, `weather-data-reproducibility`, and `using-git-worktrees` by adding human-gated Socratic alignment, non-circular physics constraint contracts, and fail-closed cross-family blind review.
