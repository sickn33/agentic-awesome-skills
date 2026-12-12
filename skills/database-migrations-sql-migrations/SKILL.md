---
name: database-migrations-sql-migrations
description: "SQL database migrations with zero-downtime strategies for PostgreSQL, MySQL, and SQL Server. Focus on data integrity and rollback plans."
risk: critical
source: community
date_added: "2026-02-27"
---

# SQL migration review

## When to Use

Review a proposed SQL change for PostgreSQL, MySQL or SQL Server. Focus on the actual DDL, lock behavior, bounded data movement, validation and recovery. Use an application migration plan as well when old and new clients overlap.

## Prerequisites

Obtain the exact dialect and version, schema, proposed SQL, runner transaction settings, table sizes, service limits and evidence of a tested recovery path.

## Network and side effects

Review supplied SQL locally. Live queries can consume resources. DDL, backfills and restores can lock tables or change data and require target-specific approval.

## Prepare a change record

1. Bind the exact database, engine version, deployment runner, migration ID and current schema. Identify the largest table, its stable key, long transactions, replicas, all writers and the available maintenance window.
2. Inventory dependencies, including views, indexes, foreign keys, permissions, triggers and jobs. Decide which statements can share a transaction and which require a separate deployment. Review generated SQL for unexpected rebuilds or discarded values.
3. For each phase record the precondition, proposed statement, expected result, lock and lag budget, recovery action and person authorized to decide. A plan alone grants no permission to change a database.
4. Rehearse on an approved disposable copy. Verify backup restoration, compatibility with existing clients, a failed batch, a restart and an edit concurrent with the backfill. Redact data and connection details.
5. Compare source and destination keys and values at the same logical point. Include missing, extra, duplicate, null and mismatched rows. Keep exceptions visible and delay cutover until every discrepancy is resolved.

Read the [implementation playbook](resources/implementation-playbook.md) for a bounded PostgreSQL backfill, SQL reconciliation, runner-specific checks, index handling and recovery. For SQLite WAL, foreign keys and table rebuilds, see [SQLite Development](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/sqlite-development/SKILL.md).

## Example

A source contains order IDs 11, 12 and 13. A target contains 11, 13 and 14. Both counts are three. A keyed comparison must report missing 12 and unexpected 14. If order 13 has a changed amount, report that third discrepancy separately. Hold the read switch, inspect the copy checkpoint and determine whether any concurrent edits account for the differences.

## Output

Return the ordered migration and recovery plan, SQL for the agreed dialect, validation queries, thresholds and the evidence available for each gate. Label each step as proposed, rehearsed or observed on the named target. Keep irreversible cleanup separate.

## Limitations

This bundle provides guidance and illustrative SQL. Lock behavior, implicit commits and online operations depend on the exact engine, edition, runner and table layout. Stop on unknown commit status, unavailable recovery evidence or an unverified target. Never promise zero downtime from a script alone.
