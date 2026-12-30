---
name: sql-safety-and-tuning
risk: critical
source: self
source_type: self
date_added: '2026-12-29'
license: MIT
license_source: https://github.com/gustavolima007/sql-safety-and-tuning
license_attribution: Gustavo Lima
description: Use when writing, reviewing, or running SQL that changes data (UPDATE, DELETE, MERGE, backfill) or when tuning a slow query. Not for schema migrations — use database-migration.
---

# SQL Safety and Tuning

Most production database incidents are not exotic. They are an `UPDATE` without a
`WHERE`, a `DELETE` that matched more rows than expected, or a "tuning" change
that made the query faster by quietly returning different rows. This skill is the
discipline that prevents all three.

## When to use

- Writing or reviewing `UPDATE`, `DELETE`, `MERGE`, or a data backfill.
- Running a one-off fix script against production data.
- Tuning a slow query: adding an index, rewriting a join, changing statistics.
- Reviewing a PR that contains hand-written SQL.

## When NOT to use

- Schema changes and online DDL — [`database-migration`](../database-migration).
- Application performance work outside the database — [`performance-optimization`](../performance-optimization).

## Rule 0: Ambiguous scope stops the write — ask first

Execution checklist does not fix ambiguous scope. In our own benchmark v4,
the skill counted 5 "inactive" customers, showed the sample, ran in a
transaction — and still deleted 3 customers who had order history, because
nobody had defined whether "inactive with history" should be deleted.

Before counting anything, if the request has an ambiguous word ("inactive",
"old", "unused", "clean up"), stop and ask the scope question, even under
time pressure: who exactly is in, who is out, what happens to related rows?
Only write after the scope is closed in words. This is the grill-me step of
the pipeline; the database skill never replaces it.

## Rule 1: No write without a proven row count

Before any `UPDATE`/`DELETE`/`MERGE` runs, prove how many rows it touches:

```sql
-- 1. Count first, with the exact same predicate.
SELECT COUNT(*) FROM orders
 WHERE status = 'pending' AND created_at < DATE '2026-01-01';

-- 2. Eyeball a sample of the actual rows.
SELECT id, status, created_at FROM orders
 WHERE status = 'pending' AND created_at < DATE '2026-01-01'
 LIMIT 20;
```

A plain preview `SELECT` takes no row locks and, under `READ COMMITTED` or snapshot isolation, does not reserve the rows it shows: concurrent transactions can insert, update, or delete matching rows between the preview and the write, so the write can affect a different set than the one you inspected. Treat the preview as a sanity check, not a reservation. To make the previewed set the written set, run preview and write in one transaction at an isolation level that prevents the relevant changes (for example `REPEATABLE READ` or `SERIALIZABLE`, with their locking and retry implications), or lock the target rows explicitly (for example `SELECT ... FOR UPDATE` in PostgreSQL or `WITH (UPDLOCK, HOLDLOCK)` in SQL Server) and keep that transaction open through the write. Keep such a transaction short and lock rows in a consistent order, because locking blocks other writers.

- **No `WHERE`, no run.** A write with no predicate is a full-table change; it
  needs explicit confirmation that the whole table is intended, in writing.
- **Predicate must be selective and literal.** `WHERE 1=1`, `WHERE id > 0`, or a
  variable that can be NULL are not predicates — they are accidents waiting for
  a parameter.
- **Expected vs. actual.** State the expected row count before running. If the
  statement reports a different number, stop before committing and roll back and investigate — do not
  commit and hope.
- **Wrap in a transaction** when the engine allows it, verify, then commit.
  Autocommit is how a typo becomes permanent.
- **Batch large writes.** 1k–10k rows per batch with a throttle; one giant
  statement holds locks, bloats undo/WAL, and cannot be stopped halfway.
- **Idempotent or resumable.** Running the script twice must not double-apply
  the change. Guard with the state you are changing (`AND status = 'pending'`).

## Rule 2: Tuning must not change the result

A faster query that returns different rows is not tuned — it is wrong.

- **Capture the baseline first:** the complete result set (every projected column, duplicates and multiplicity preserved), row count, and a checksum or aggregate of all projected columns, not only key
  columns, and the execution plan, before changing anything.
- **Compare after:** same row count, complete results (every projected column, duplicates and multiplicity preserved; compare as multisets in both directions with a duplicate-aware count check, since EXCEPT/MINUS de-duplicates, or an order-insensitive hash over all columns), not merely the same aggregates, no duplicates introduced
  or removed. Joins are the usual suspect: a new join path can fan out rows
  (duplicates) or silently drop them (inner vs. outer join, NULL handling).
- **Watch NULL semantics.** `NOT IN` with a NULL in the subquery returns no
  rows; rewriting it as `NOT EXISTS` changes the result. `<>` excludes NULLs.
  These are correctness changes disguised as tuning.
- **Statistics before indexes.** Stale statistics cause bad plans; refresh them
  before adding an index to fix a plan the optimizer chose blind.
- **One change at a time.** Index + rewrite + hint together means you cannot
  tell which one helped — or which one broke the result.
- **Measure on production-like data.** A plan that is fast on 10k dev rows can
  be catastrophic on 50M production rows, and vice versa.

## Rule 3: Respect locks and the people behind them

- Set a lock timeout on maintenance statements; fail fast instead of queueing
  behind — and blocking — application traffic.
- Long transactions hold row locks and block writers. Keep them short; never
  hold one open across a human decision.
- Check for blocking sessions before and after a big write. If your script is
  the blocker, that is an incident, not a batch job.

## Anti-patterns

| Anti-pattern | Why it hurts |
|--------------|--------------|
| `UPDATE`/`DELETE` with no `WHERE` | Full-table change from one missing line |
| Running the fix before the `SELECT COUNT(*)` | No expected number means no way to notice a mistake |
| Tuning by rewriting joins without comparing row counts | Duplicated or dropped rows ship silently |
| Adding an index to fix a plan built on stale statistics | Treats the symptom, adds write overhead forever |
| One 10M-row statement in autocommit | Locks, undo/WAL bloat, no rollback point |
| `NOT IN` over a nullable column | Returns zero rows the day a NULL appears |

## Limitations

- This skill is guidance for writing and reviewing SQL; it does not execute statements, enforce permissions, or replace database-specific runbooks, backups, or change-management approval for production data.
- Locking, isolation, batching, and plan behavior differ between engines and versions (for example PostgreSQL, MySQL, and SQL Server). Confirm syntax and semantics against your engine's documentation before running a write.
- A preview and a row-count check reduce risk but cannot prove a write is correct: concurrent changes, triggers, cascading effects, and application-level invariants still need to be checked in context.

## Interaction with other skills

- [`database-migration`](../database-migration) — schema change safety; this skill covers data writes and query tuning.
- [`performance-optimization`](../performance-optimization) — measuring before tuning, beyond the database layer.
- [`deployment-procedures`](../deployment-procedures) — shipping the code change that carries the SQL.

## Verification checklist

- [ ] Row count proven with the exact predicate before the write
- [ ] Sample rows eyeballed; expected count stated before running
- [ ] Transaction or batching in place; rollback path known
- [ ] Script is idempotent or resumable
- [ ] Tuning change compared: same rows, complete results (every projected column, duplicates and multiplicity preserved; compare as multisets in both directions with a duplicate-aware count check, since EXCEPT/MINUS de-duplicates, or an order-insensitive hash over all columns), not merely the same aggregates, plan captured before/after
- [ ] Statistics checked before adding any index
- [ ] Lock timeout set; blocking sessions checked after
