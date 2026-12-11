---
name: sqlite-versioned-write-conflicts
description: Prevent stale reads from overwriting newer SQLite changes. Use versioned conditional writes and verify the conflict path with separate connections.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [sqlite, concurrency, versioning, data-integrity, optimistic-locking]
---

# SQLite versioned write conflicts

Make a stale edit observable by including the expected version in the database update. A write can succeed at the SQL level while silently replacing another writer's changes if the application reads state and later writes a derived value.

## When to Use

- Two editors save successfully, but one overwrites a change made after its read.
- A handler reads a record, computes a replacement and stores it outside the original read.
- The UI or API needs a conflict response so the user can reload or merge a newer revision.

## Prerequisites

- The read and write entry points and every path that changes the protected fields.
- A version or equivalent concurrency token and a way to identify the intended row.
- A decision about conflicts, deletions and actions that are safe to recompute.

## 1. Reproduce an interleaved edit

1. Read the same version through two independent connections or request contexts.
2. Commit the first edit before submitting the second one with the original version.
3. Measure both affected-row counts and reread persisted state. Confirm whether a successful second update discarded the first editor's intent.

## 2. Make the check and write one operation

- Use an update shaped like `UPDATE ... SET value = ?, version = version + 1 WHERE id = ? AND version = ?`, with bound parameters. Apply the same version discipline to all writers of those fields.
- Interpret zero affected rows as an unmatched precondition. If the protocol distinguishes deletion from a changed version, determine that outcome through the service's existing read and authorization rules.
- Report a conflict and reload for edits that need a fresh decision. Recompute and retry only when the operation can safely apply to the newer state and a retry is part of its contract.
- For a pure counter delta that need not preserve a user's previously viewed version, consider a database-side expression such as `value = value + ?`. Keep grouped changes and external effects inside the existing consistency design.

## 3. Verify success and conflict behavior

- Check that the first write advances the version, the stale attempt changes zero rows and the first edit remains stored.
- If the operation can safely recompute, reload the row, retry with the fresh token and verify the combined result.
- Run the actual caller's conflict path and inspect what a user sees after reloading. Verify handling of contention errors separately from version conflicts.

## Example

[Detect a stale update across two SQLite connections](references/compare-two-versioned-edits.md) verifies the original overwrite, the conflict response and a safe recomputation for a simple additive operation.

## Limitations

- The fixture models separate application reads followed by single-statement writes. It does not cover simultaneous lock contention, multi-row invariants, schema backfills, or a production service.
- A version token detects a changed row. Idempotency, cross-service effects and conflict merges remain separate concerns.

## Safety and Side Effects

The example writes a fresh synthetic SQLite file. Verify all writers and use a migration plan before adding a concurrency token to a deployed schema.

## Related Skills and Documentation

- [SQLite development](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/sqlite-development/SKILL.md) for general SQLite workflows.
- [Frontend optimistic mutations](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/frontend-optimistic-mutations/SKILL.md) for client-side reconciliation when a server reports a conflict.
- [SQLite UPDATE](https://www.sqlite.org/lang_update.html) for predicates and affected rows.
- [Python sqlite3 Cursor.rowcount](https://docs.python.org/3.11/library/sqlite3.html#sqlite3.Cursor.rowcount) for the statement outcome.
