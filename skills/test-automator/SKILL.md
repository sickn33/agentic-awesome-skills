---
name: test-automator
description: "Automate regression checks for UI, API and data workflows. Choose test layers, isolate fixtures, diagnose flaky runs and report CI coverage without hiding failures."
risk: critical
source: community
date_added: '2026-02-27'
---

# Build reliable automated checks

## When to Use

Turn a manual regression scenario into a repeatable test, stabilize a flaky suite, or design a CI matrix for a user journey. For a single new behavior being implemented test-first, focus on that behavior's failing assertion before expanding the suite.

## Prerequisites

Identify the workflow at risk, repository conventions, supported clients, available runners and the outcome a user can observe. Inspect test setup, teardown, scripts and configuration before execution. Agree on the permitted environment and the data each check may create. Use synthetic fixtures or approved, sanitized data.

## Pick the layer that can see the defect

| Risk | First check | Complement when needed |
| --- | --- | --- |
| A rule mishandles boundary values | Unit examples and an invariant over generated inputs | Preserve the smallest failing input and seed. |
| A caller sends the wrong shape | Consumer and provider contract examples | Verify serialization against an isolated adapter. |
| A write is partially persisted | Integration test with a disposable store | Exercise failure and read back durable state. |
| A control is unreachable | Keyboard and accessibility checks in the rendered UI | Document remaining manual assistive technology coverage. |
| Navigation loses a draft | User-level test on the affected platform | Verify the persisted result after reopening. |

Start with the existing runner. Add a framework only for a demonstrated gap. Specify the user or system action, an independent expected result and one failure that the assertion must catch. For a new regression test, preserve evidence of the original failure where feasible.

## Make the result reproducible

1. Give each test its own records, storage and cleanup. Isolate parallel workers using a run-specific namespace. Clean up only the resources created by that test, including after failure.
2. Control time, seeds and dependencies that affect the outcome. Keep at least one separate contract check for important service doubles. Fix locale, fonts, viewport and motion when comparing images.
3. Locate controls by stable user-facing semantics. Wait for a bounded, observable state transition. A transport success alone cannot establish that the screen or persisted data is correct.
4. Compare the failing case in isolation, in suite order and under the relevant worker count. Preserve the first failure, environment, seed and redacted artifacts. Use retries to gather evidence and report first-pass and eventual outcomes separately.
5. For a proposed locator repair, confirm the element's role, name and action. Never silently change assertions, approve a new visual baseline, skip a failure or label a retry as a clean first pass.

## Example

> Automate draft saving and error recovery in a list editor. Isolate parallel runs and verify the result after reopening the record.

A list editor sometimes shows “Saved” while the previous title returns on reload. Two parallel tests currently reuse one record.

- Give worker A a synthetic record titled “North” and worker B a different record titled “South”. Rename A to “East”.
- Await completion for A's record, reopen it in a fresh view and assert “East”. Reopen B and verify it still reads “South”.
- For the failed-save case, return a controlled rejection. Verify that the draft remains editable, no success announcement appears and the persisted title is unchanged.
- If the failure disappears with separate records, examine fixture interference before blaming the application. If A still shows “North” after a successful response, capture the write and read boundaries separately.

## CI

Choose a fast deterministic set for routine feedback and additional platform or integration jobs where the risk warrants them. Preserve required checks. Give any quarantined case an explicit reason, owner, tracking issue and review condition. Never hide it from totals.

## Outputs

Report selected, attempted, first-pass successes, failures, retries, eventual outcomes, skipped and blocked cases. State which platform versions, viewport sizes, data conditions and code paths were actually covered. Include the local reproduction command and the smallest useful redacted failure artifact.

## Safety and side effects

Screenshots, traces and videos may contain secrets or personal data. Limit capture, retention and sharing. Obtain separate authorization for uploads, paid runs, load or fault tests and production writes.

## Limitations

This guide bundles no runner, cloud account or self-healing service. Automated checks cannot certify accessibility, compliance or compatibility beyond the tested scope.
