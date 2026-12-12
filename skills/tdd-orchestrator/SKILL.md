---
name: tdd-orchestrator
description: "Coordinate test-driven changes across modules or teams with shared contracts, focused failure evidence, disjoint ownership and an integrated acceptance check."
risk: critical
source: community
date_added: '2026-02-27'
---

# Coordinate test-driven development across components

## When to Use

A feature spans several modules, services or teams and the unit tests could pass while the assembled behavior fails. Use this guide to organize the order of work and verify the seams. For a single local rule, a focused red-green-refactor cycle is usually enough.

## Prerequisites

Read the acceptance criteria, project instructions, change scope, test runners and affected interfaces. Record the starting revisions and existing failures. Confirm which work is authorized and which environments are disposable. Work sequentially by default. Split ownership only when delegation is authorized and the host supports it.

## Plan around one observable outcome

1. Write a short acceptance example from a caller's perspective. Include an error path, boundary values and the state that must remain unchanged on failure.
2. Trace the example through the actual modules. For each boundary record who produces the data, who consumes it, which fields and errors are contractual, and where a change would first be visible.
3. Choose the most useful starting point. Start outside-in when the user-facing contract is uncertain. Start inside-out when an isolated rule controls several consumers. In both cases retain a final test through the assembled path.
4. Give each check one purpose. A unit case can exercise a decision table, a contract test can protect formats and an integration check can catch wiring errors. Use a user-level test for the behavior that must survive all three.

## Coordinate the cycles

- Assign one owner to a shared schema, fixture or helper. Freeze its agreed shape before parallel work. Use separate synthetic records, clock controls and cleanup for independent tests.
- For each missing behavior, record the newly failing assertion against the baseline. Resolve harness and setup failures first. Retain passing controls. A legacy characterization case may already pass.
- Introduce the smallest change that satisfies the new assertion. Rerun the same check, then its callers. Refactor only while relevant tests pass.
- When a boundary changes, revisit both sides. A fake that agrees with its own consumer cannot establish the real provider's behavior. Recheck the contract with an isolated real adapter when available.
- Integrate in dependency order. Rerun the shared acceptance case and required suite against the combined revision. Preserve a blocked or failing state when evidence is missing, even if each component owner reported success.

## Example

> Plan the TDD work for an all-day calendar event that must keep its original date in every time zone. Show which tests should already pass and which should fail first.

Consider this fixture. The importer accepts `2028-02-29` and the API returns calendar dates. A client currently interprets the value as midnight UTC, moving the visible day back for some users.

| Owner | Fixture | Acceptance check |
| --- | --- | --- |
| Importer | Leap day and an invalid date | Preserve the valid date and reject the invalid one without writing a record. |
| API | Stored all-day event | Return the agreed date-only representation. |
| Client | Same response in UTC and UTC−08:00 | Display February 29 in both views. |
| Integration | Import, retrieve and display a synthetic event | Verify the date across the complete path and preserve timed-event behavior. |

If the importer and API already meet the contract, keep those checks green. A failing client check at UTC−08:00 directs the change to the client. A passing client test that uses a full timestamp fixture would leave the original contract untested.

## Outputs

For each slice report the owner, starting revision, affected files, observed red result or passing baseline, implementation, green result and refactor outcome. Add the integrated revision, actual checks, open conflicts and any unverified environment. Name the next decision and who can make it.

## Safety and side effects

Authorized cycles may change tests, production code and disposable fixtures. Inspect commands before execution. Obtain separate authorization for uploads, paid services, shared infrastructure changes, load or fault tests. Never discard unrelated edits to restore a cycle.

## Limitations

A test count or coverage percentage cannot prove test-first history or complete integration. Track timing, mutation or coverage data only when collected with comparable settings.
