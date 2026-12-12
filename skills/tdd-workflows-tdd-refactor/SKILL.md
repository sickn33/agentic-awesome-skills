---
name: tdd-workflows-tdd-refactor
description: "Refactor working code in small steps. Protect existing behavior with characterization tests, compare boundaries and isolate any regression."
risk: critical
source: community
date_added: "2026-02-27"
---

# Refactor under passing tests

## When to Use

Use after a behavior change is green, or when simplifying legacy code under a stable contract. A new return type, changed error, reordered side effect or new asynchronous boundary deserves a separately specified behavior change.

## Prerequisites

Identify the refactoring goal, public entry points, known callers, test commands, current revision and edits already in the worktree. Confirm permission to change files and inspect test setup before executing it. No external playbook or named agent is required. Delegate only when authorized and supported.

## Describe what must stay the same

Record the current outputs for a normal case, a boundary and a failure. Include exceptions, order, mutation, persistence and externally visible calls as applicable. Verify the relevant suite passes first. If it is already failing, isolate the failure and establish which behavior can still be compared. Do not claim a green baseline.

For legacy code, capture observed behavior with characterization tests before moving it. Distinguish an intentional rule from a suspected defect. If a defect needs correction, keep that decision and its failing regression test separate from the cleanup.

## Change one thing at a time

| Signal | Small first change | Check before continuing |
| --- | --- | --- |
| A repeated calculation | Extract the shared expression | Argument evaluation, units and rounding stay the same. |
| A long branch | Name the condition or isolate one branch | Short-circuiting and error order are preserved. |
| A hard-to-test dependency | Introduce an adapter at the existing boundary | Defaults, call count and failure propagation match. |
| Several implementations of one policy | Move callers behind a common interface one at a time | Old and new paths agree on the same fixtures. |

Keep production moves separate from rewrites of their tests. Run the existing focused assertions after each step. For large changes, keep the old path available until all callers move. Compare side-effecting code using isolated fakes so the comparison cannot perform the real action twice.

## Example

> Extract the count formatting from this label function without changing how it handles zero or an omitted count.

A formatter joins a label and an optional count. Zero is meaningful. Extract the suffix without changing the public signature or output.

Before the extraction

```typescript
function label(name: string, count?: number): string {
  return name + (count === undefined ? "" : " (" + count + ")");
}
```

After the extraction

```typescript
function countSuffix(count?: number): string {
  return count === undefined ? "" : " (" + count + ")";
}

function label(name: string, count?: number): string {
  return name + countSuffix(count);
}
```

The two snippets are alternatives. Through the public function, expect `label("Inbox")` to return `"Inbox"`, `label("Inbox", 0)` to return `"Inbox (0)"`, and `label("Inbox", 3)` to return `"Inbox (3)"`. A truthiness check would silently drop zero. If extraction offers no readability or reuse benefit, retain the original form.

## Verify and recover

When a result changes, keep the failing fixture, locate the first divergent step and narrow or undo only your own isolated edit. Preserve pre-existing changes and avoid broad resets. Rerun the affected callers and the repository's required suite.

## Outputs

Report the original problem, changed boundary, preserved observations, commands and results, remaining risks and any checks that could not run.

## Safety and side effects

Keep writes confined to the agreed code and test files. Committing, publishing and modifying shared environments require their own authorization.

## Limitations

Passing cases establish agreement only for the exercised inputs. Performance work needs comparable measurements and explicit workload assumptions. Caching, new network calls, background jobs and retries may change semantics. Do not add them as incidental cleanup.
