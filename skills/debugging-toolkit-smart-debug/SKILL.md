---
name: debugging-toolkit-smart-debug
description: "Diagnose failures from reproduction steps, traces, logs and code; test hypotheses and verify a scoped fix without inventing production evidence."
risk: critical
source: community
date_added: "2026-02-27"
---

# Isolate and repair a reproducible failure

## When to Use

You have a failing test, an input that triggers the issue, or a sequence of actions you can reproduce in isolation. If the evidence consists mainly of production symptoms, redacted logs and a deployment timeline, `error-diagnostics-smart-debug` focuses on triage before a reliable reproduction exists.

## Prerequisites

Identify the expected behavior and its source, affected revision, runtime, input, visible symptom and current local changes. Inspect the project's runner and setup before execution. Work directly unless delegation is authorized and available. This guide bundles no debugger, telemetry integration or support scripts.

## Narrow the failure

1. Capture the smallest initial failing case and a similar passing case. Use disposable fixtures. Record the command, configuration, seed or action order needed to distinguish them. For intermittent failures count failures and attempts.
2. Trim unrelated inputs one at a time. Preserve the original failure signature so a setup error cannot masquerade as the same bug. If the problem disappears, restore the last removed factor and split it further.
3. Trace the contract at each step from the caller to the symptom. Compare the first unexpected state in the failing case with the same point in the passing case. Check recent source, configuration and dependency changes along that path.
4. List plausible causes with evidence for and against each. For every candidate state what it predicts and which single controlled change could contradict it. Choose the most informative low-risk check.
5. Where authorized, use a local breakpoint, a controlled clock, a fake dependency or a narrow temporary trace at the point of divergence. Observe ordering, counts and state transitions without recording payloads or personal data. Remove only instrumentation introduced for this investigation.

## Example

> Diagnose stale search results after quick edits. Use isolated synthetic requests to separate cache, input and response-order problems.

A search view shows results for the previous query after quick edits. The input field contains “north” but the list shows entries for “no”.

| Hypothesis | Local check | Distinguishing observation |
| --- | --- | --- |
| Cache keys collide | Disable only the local test cache and repeat the same sequence. | If the stale result persists, a cache collision cannot explain it alone. |
| An older response overwrites the new one | Use two controllable responses. Resolve “north” first, then “no”. Reverse the order in a second case. | Failure only when the older response arrives last supports an ordering bug. |
| The query was captured incorrectly | Inspect the synthetic requests before resolving either response. | If both requests contain “no”, investigate input handling first. |

If distinct requests were sent and the older result wins only in reverse completion order, protect the state update so it belongs to the current request. Test the same sequence with a stale error and a cleared input. A cancellation request alone may arrive too late to stop an already resolved callback.

## Repair and verify

For a diagnosis-only request, return the evidence and proposed regression case. When edits are authorized, first capture the failure in the project test suite. Change the narrowest boundary responsible for it. Keep the original assertion and rerun the failing and passing controls, affected callers and relevant regressions. For timing issues, prefer controlled orderings to longer sleeps.

## Outputs

Report the reproducible trigger, causal chain with file references, competing explanations ruled out, changed scope, observed results and unresolved uncertainty. If the failure cannot be repeated, report what was tried and the smallest missing observation. Avoid claiming a fix from a single clean run.

## Safety and side effects

Repository access does not authorize production tracing, session recording, fault injection, traffic shifts, deployments or new service calls. Obtain separate permission for any such change, with target, privacy controls, duration, bounds, stop conditions and rollback. Use redacted evidence and existing authorized tools only.

## Limitations

A controlled reproduction can establish a local ordering defect while its prevalence in production remains unknown. Never present illustrative counts, traces or timings as measurements.
