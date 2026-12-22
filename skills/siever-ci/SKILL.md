---
name: siever-ci
description: Periodic GitHub Actions CI and test-trustworthiness audit combining objective job/step snapshots, actionlint/zizmor static checks, fake-green test triage, and 3x Red-Green fault-injection hardening.
category: development
risk: critical
source: https://github.com/LeonEvo1103/siever
source_repo: LeonEvo1103/siever
source_type: community
license: MIT
license_source: https://github.com/LeonEvo1103/siever/blob/435cd7c0f0fc30fddc90713eb86ebdba4e8675e7/LICENSE
date_added: '2026-12-22'
author: LeonEvo1103
tags: [testing, ci-cd, github-actions, verification, flaky-tests]
---

# Siever CI Governance (`siever-ci`)

## Overview

`siever-ci` audits what a repository's GitHub Actions CI actually protects on a daily, weekly, or on-demand cadence. It pairs an objective read-only Actions job/step snapshot (with optional `actionlint` and `zizmor` static checks) with semantic source review to cut proven CI waste, surface fake-green assertions and permanently skipped test suites for human sign-off, and harden critical paths using isolated 3× Red-Green fault-injection proofs.

## When to Use

- Use when asked to audit a GitHub repository's CI cost, redundant jobs, missing timeouts/concurrency, or unpinned checkout refs.
- Use when asked to check whether existing tests actually protect critical behavior (catching fake-green assertions, silent skips, or database/environment coverage illusions).
- Prefer `surfaceloom-verify` for full browser/desktop/protocol AI agent E2E execution-consistency runs, or `actionlint`/`zizmor` alone for pure YAML syntax/security linting.

## Prerequisites

- Python 3.9+ and `gh` CLI authenticated for live GitHub Actions snapshots (or a pre-saved `ci_snapshot.json` when operating inside an offline/read-only sandbox).
- Optional: `actionlint` and `zizmor` installed locally for layered static workflow analysis.

## Non-Negotiable Red Lines

1. **Cut waste at the workflow/job layer; never auto-delete unit or E2E tests.** Flag suspected dead or fake-green tests with `file:line` for human sign-off.
2. **Never manufacture false precision.** Report sampling limits, truncation, and reconciliation gaps explicitly. `runs_with_rerun > 0` indicates a rerun, not proven test flakiness.
3. **Split changes into two small, revert-safe PRs:**
   - **PR 1 (CI Slimming):** `.github/workflows/*` only.
   - **PR 2 (Core Hardening):** test files only, backed by 3× deterministic Red-Green proof.

## Workflow

1. **Collect objective snapshot (read-only):** Prefer a saved snapshot. For live access, obtain approval and review [the external Siever checkout](https://github.com/LeonEvo1103/siever/tree/435cd7c0f0fc30fddc90713eb86ebdba4e8675e7) first. Its external script `skills/siever-ci/scripts/ci_snapshot.py` accepts `--repo-dir`, `--days` and `--out`. Use a read-only token and a private output directory. Never run untrusted project code with credentials. Inspect `actions_telemetry.job_sampling`, `reconciliation`, `actionlint`, and `zizmor` fields.
2. **Attribute completed jobs:** Classify each reconciled job's steps into six fixed buckets (`e2e`, `integration`, `unit`, `build_release`, `static_policy`, `other`) and report unreconciled jobs separately.
3. **Propose PR 1 (Workflows only):** Verify every smell in source, reject false positives (such as intentional runner cleanup `chmod ... || true`), fix mutable checkout refs / swallowed errors / missing timeouts, and add safe path scoping or PR concurrency.
4. **Triage fake-greens & harden hotspots (PR 2 — Tests only):** Inspect `skipped_samples`, `hardcoded_sleep_samples`, and recent `fix:` commits in a disposable checkout. Prove 3–5 high-churn invariants with 3× Green on clean code and 3× Red on controlled fault injection (handing off AI-agent E2E to `surfaceloom-verify` or native E2E runners).
5. **Deliver one concise digest:** Sampled CI coverage & subtotals, verified PR 1 items + rejected false positives, `file:line` fake-green/dead-test table for human review, and PR 2 proof logs.

## Examples

Request: Review the last week of CI using a saved snapshot without changing workflows.

If only 30 of 50 jobs were sampled, report 60% coverage. Flag skipped tests for inspection and leave billing estimates and unobserved jobs unresolved. Do not start fault injection or change files without separate approval.

## Limitations

- Sampling caps on large repositories mean a snapshot is not a complete billing statement; always report `job_sampling.status` and `coverage_pct`.
- 3× Red-Green proves sensitivity to a code change, not business-contract truth; verify the intended contract before locking behavior.
