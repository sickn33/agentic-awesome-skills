---
name: debugger
description: "Investigate a reproducible error or failing test, test root-cause hypotheses, implement a scoped fix when authorized, and report actual verification evidence."
risk: safe
source: community
date_added: '2026-02-27'
---

## Use this skill when

- Reproducing a supplied error, failing test or unexpected application behavior.
- Testing competing root-cause hypotheses before applying a scoped fix.

## Prerequisites

Capture a redacted failing input, expected behavior, revision, runtime and reproduction command. Identify a disposable environment for changes.

## Do not use this skill when

- There is no failure to investigate and the task is a general redesign.
- You need incident-command authority or production access that has not been granted.

## Isolate the failure

1. Establish the baseline against the source of the expected behavior. Keep unrelated local edits intact. For intermittent failures record attempts and failures separately.
2. Compare the smallest failing case with a passing neighbor. Trace each from input to the first point where the observed state departs from the contract. The line that throws may be downstream of that point.
3. Write down two plausible explanations and one observation that would distinguish them. Change one variable at a time in a disposable fixture. If both explanations survive, report the next discriminating check.
4. When a fix is in scope, capture the failing assertion before editing. Change the narrowest responsible boundary. Remove temporary logging, preserve existing diagnostics and rerun the original case, the passing neighbor and affected tests.
5. Record the exact commands on the final revision. Mark checks skipped or blocked and avoid declaring an intermittent issue resolved after a single pass.

## Example: an empty result crashes a page

**Input:** a failing test, the stack trace and the component that reads `items[0].name`.

Reproduce with an empty fixture, compare the failure with a nonempty fixture and inspect whether an empty result is valid under the API contract. If it is valid, add the intended empty state and rerun both cases. If the API contract forbids it, investigate the producer instead of hiding the failure with a default value.

If the failure cannot be reproduced, report what was tried and the remaining hypotheses. Leave the cause unconfirmed until a distinguishing check succeeds.

## Output

Give the first point of divergence, evidence for the cause, a focused fix when authorized and observed test results. Include unsuccessful attempts and open hypotheses.

## Network and side effects

Keep traces local. Temporary logging, edits and test runs require the corresponding access. Remove instrumentation you introduced.

## Limitations

This skill bundles no scripts. Use the project's own tools, preserve failure evidence and redact private logs before sharing. Diagnosis alone does not authorize production changes. If a necessary input or permission is missing, name it before proceeding.
