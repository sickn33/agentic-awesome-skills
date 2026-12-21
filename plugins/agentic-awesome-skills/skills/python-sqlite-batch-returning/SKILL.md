---
name: python-sqlite-batch-returning
description: Fix Python sqlite3 batches that write rows but discard RETURNING records. Collect generated values and verify the transaction result.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [python, sqlite, returning, transactions, data-integrity]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/171a5ce2a2ec2735e88191933182902bf31367bd/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3071. Code and third-party material have separate terms."
---

# Python sqlite3 batch RETURNING

Use a result-producing execution path when later code needs generated IDs or other values from a SQLite write. Do not rely on `sqlite3.executemany()` to collect `RETURNING` rows. The CPython 3.11 example discards them. Other driver builds can raise an exception partway through a batch.

## When to Use

- A batch insert updates the database but `fetchall()` returns an empty list after `executemany()`.
- A batch raises `InterfaceError` after an earlier parameter set has already modified the current transaction.
- The caller needs an identifier or generated value for each successful input row.
- A batch rewrite must preserve the current rollback and conflict behavior.

## Prerequisites

- The driver, SQL statement, bound parameters and effective transaction mode.
- SQLite 3.35 or later for `RETURNING`. Inspect the version actually linked to the running Python driver.
- The expected result for inserted, skipped and failed inputs, including how responses map to inputs.

## 1. Verify whether the driver collected rows

1. Reproduce the statement against a disposable database. Compare the records written with the records actually received through the cursor.
2. Confirm whether the call uses `executemany()` or `execute()`. The choice matters even when their SQL text is the same.
3. Locate where the caller consumes identifiers and what happens after a partial or conflicting batch. On error, propagate the exception to the transaction owner. Roll back the failed unit of work before retrying. If prior writes may have committed, reconcile them first to avoid duplicate inserts.

## 2. Collect results inside the transaction

- For a bounded batch, call parameterized `execute()` per input inside one transaction and consume its `RETURNING` rows before advancing or committing.
- Validate each result against the operation's contract. `ON CONFLICT DO NOTHING` can legitimately produce no returned row, and a returned row does not by itself prove the enclosing transaction committed.
- For a justified multi-value `INSERT`, bind each value and respect the SQLite variable limit. Return a stable correlation key because SQLite leaves `RETURNING` row order unspecified.
- Publish identifiers to callers after the transaction succeeds. Ensure exceptions reach the rollback boundary and preserve the caller's retry contract.

## 3. Verify results and stored state

- Assert the returned ID and correlation key for each accepted input. Compare them with independently queried rows after commit.
- Trigger a known failure after one successful statement and assert that the earlier write rolled back.
- Test a deliberately skipped input separately when the application uses a conflict policy that permits skips.

## Example

[Collect IDs while preserving batch rollback](references/verify-returning-records-and-rollback.md) shows an empty result with successfully stored rows, then verifies individual result collection and rollback on a duplicate.

## Limitations

- The fixture uses CPython 3.11 and its default implicit transaction handling with a single connection. Verify the configured transaction behavior of newer Python versions and other DB-API drivers.
- Conflict skipping, multi-value statement limits, triggers and concurrent writers need their own cases.

## Safety and Side Effects

The example writes synthetic rows in an in-memory SQLite database. Verify changes against a disposable database and use the application's existing authorization and transaction boundaries for real writes.

## Related Skills and Documentation

- [SQLite development](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/sqlite-development/SKILL.md) for general SQLite workflows.
- [Python sqlite3 executemany](https://docs.python.org/3.11/library/sqlite3.html#sqlite3.Cursor.executemany) for the result-discard rule.
- [SQLite RETURNING](https://www.sqlite.org/lang_returning.html) for statement outputs, ordering and commit behavior.
