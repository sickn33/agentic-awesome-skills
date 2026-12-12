---
name: tdd-workflows-tdd-cycle
description: "Use a red-green-refactor cycle for one feature or bug. Verify the intended failing assertion, make a minimal change and check neighboring behavior."
risk: critical
source: community
date_added: "2026-02-27"
---

# Drive one change with a failing test

## When to Use

Use a red-green-refactor cycle for a small feature, a missing boundary rule or a reproducible bug. For a change intended to preserve all current behavior, start from passing characterization tests instead. A request to design a test plan only needs the specification and proposed checks.

## Prerequisites

Read the acceptance criterion, current implementation, nearest tests, repository rules and existing runner configuration. Identify the observable result and the smallest test that reaches the real decision. Check that the selected command is safe to run locally. Use synthetic data, isolate persistent state and keep external calls out of the cycle unless authorized.

This guide is self-contained. It includes no runner, implementation playbook, command-line flags or required agents. Work directly with project tools. If execution is unavailable, supply the proposed test and expected failure and identify the missing prerequisite. Keep that separate from observed evidence.

## Red

1. Run the existing focused tests before editing, or record why the baseline is unavailable. Preserve unrelated work and note failures already present.
2. Write one example with an explicit input, precondition and observable expectation derived from the requirement. Use a boundary close to a passing case so the difference is informative.
3. Run the specific new test against the unchanged behavior. Check its name, assertion, expected and actual values. A collection error, missing fixture, broken import or skipped test does not demonstrate the defect.
4. If it passes unexpectedly, check whether the feature already works, the test missed its branch, or a fake supplied the answer. Preserve valid passing cases as characterization tests. Never break working code to manufacture a red result.

## Green

Make the smallest authorized implementation change that satisfies the stated rule. Run the same assertion unchanged, then the neighboring cases. If the test itself was wrong, explain the corrected expectation and reestablish the failure before judging the fix. Keep unrelated baseline failures visible.

## Refactor and extend

Consider clarity and duplication while the checks pass. Skip unnecessary edits. After each cleanup rerun the focused test, then run relevant integration and regression checks on the final revision. If a cleanup regresses, isolate the last change and preserve the original failure evidence. Undo only your own isolated edit if needed.

For a suite-sized request, map each acceptance criterion to a case and iterate in dependency order. A group of related examples can share a fixture. Identify the newly failing cases individually and keep passing controls. Introduce a separate integration case when the behavior crosses a real boundary, such as a serializer or storage adapter.

## Example

> Limit the task list to three rows. Show the failing assertion, the minimal change and the neighboring cases.

Suppose the task list should show at most three rows. The current implementation returns the first four, and existing tests use at most two rows.

| Input | Expected rows | Purpose |
| --- | --- | --- |
| A, B | A, B | Existing behavior below the limit |
| A, B, C | A, B, C | Exact limit |
| A, B, C, D | A, B, C | First excluded row |

Here is an illustrative JavaScript regression case for a project that already supplies `test`, a deep equality assertion and the public `visibleRows` function.

```javascript
test("keeps the first three task IDs in order", () => {
  const ids = ["A", "B", "C", "D"];
  assert.deepStrictEqual(visibleRows(ids), ["A", "B", "C"]);
});
```

An implementation that returns `ids.slice(0, 4)` should expose the extra D while the first two cases stay green. Change the limit at the owner of the policy to three and rerun the same case. The ordered assertion also detects dropping A by mistake. If the UI reuses the original array, add a separate assertion that all four source IDs remain available.

## Outputs

Give the requirement, test name, baseline revision or worktree state, relevant command and observed result for each stage. Include the failing assertion, the minimal implementation, any cleanup, final regression scope and unrun checks. State whether the cycle was observed test-first or reconstructed later.

## Safety and side effects

A local test may write files or contact services through project hooks. Confine edits to authorized code and tests. Do not publish changes or modify shared environments during the cycle.

## Limitations

An already implemented change can receive regression coverage without a verified red phase. A current passing suite cannot establish when tests were written. Apply the project's required checks and report measured coverage only if collected. No universal percentage or timing limit establishes correctness.
