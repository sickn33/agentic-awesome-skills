---
name: database-migration
description: "Master database schema and data migrations across ORMs (Sequelize, TypeORM, Prisma), including rollback strategies and zero-downtime deployments."
risk: critical
source: community
date_added: "2026-02-27"
---

# Database migration across application versions

## When to Use

Plan a schema change, ORM switch, data transformation, database move or engine upgrade that must preserve application behavior. Use this guide to coordinate application releases, data movement and recovery. For engine-specific locking and index work, review the target engine's migration procedures as well.

## Prerequisites

Identify the source and destination, schema revision, engine, ORM and runner versions, affected clients, permitted downtime and recovery evidence.

## Network and side effects

Plan from supplied schemas. Connecting to a database can expose records. Schema changes, data copies, traffic shifts and restores need explicit authorization.

## Establish the migration contract

List every reader and writer, including background jobs, imports and older clients. Record the row count, largest partitions, active write rate, replication lag, maintenance window and allowed data loss.

Agree on invariants with the owner. For each changed field specify its physical name, type, units, null behavior, default, precision, uniqueness, relationships and conversion rule. Decide how to handle rejected values and conflicting writes. Keep sensitive records out of examples and logs.

Before any write, require authorization for that target, a reviewed migration artifact and a tested recovery path. Verify the backup chain and restoration on an isolated destination, including indexes, sequences, constraints, grants and application compatibility. A table copy alone cannot provide this recovery evidence.

## Separate expansion, backfill and cutover

| Phase | Change under review | Evidence needed to proceed |
| --- | --- | --- |
| Expand | Add compatible structures while retaining the current representation. | Generated SQL inspected for locks, rewrites, unexpected data loss and implicit commits. Old readers and writers still work. |
| Update writers | Keep the old value authoritative. Update both representations atomically where possible, or capture changes with an ordered, replayable stream. | All writers covered, including updates and deletes. Record how retries and older deployments are handled. |
| Backfill | Process bounded batches using a stable key. Guard against overwriting a newer edit. | Each committed range has a checkpoint, exceptions and retry outcome. Latency and lag stay within agreed limits. |
| Reconcile | Compare keys, transformed values, nulls, constraints and domain totals at a shared snapshot or change-stream position. | No unexplained differences, unprocessed changes or unowned exceptions. |
| Switch reads | Compare old and new reads for a small cohort, then expand only after checks pass. | Correct results and healthy service metrics. Old reads still work if traffic returns. |
| Retire | Schedule the old representation for a separate, explicitly authorized change. | No remaining clients, agreed retention satisfied and a recovery plan for data written since cutover. |

Keep each independently deployable change in its own versioned migration. Set stop thresholds for lock waits, lag, error rate and batch duration. Reconcile a timeout or unknown commit outcome against the schema, migration history and stored data before retrying.

## Example — add a display name

A project stores `users.name` and wants `users.display_name`. For this example the new value is an exact copy, including nulls. Check that the new type and collation preserve all accepted values. If the change only affects an application property, consider mapping it to the existing column without a physical migration.

Choose **one** adapter for the expansion. These fragments assume a compatible disposable schema and an existing project migration runner. They illustrate only the additional nullable column.

### Sequelize

Inside a reviewed migration's `up` function, use the project's query interface. Inspect the emitted SQL for the configured dialect.

```javascript
await queryInterface.addColumn('users', 'display_name', {
  type: Sequelize.STRING(200),
  allowNull: true
});
```

### TypeORM

With `TableColumn` imported from the installed TypeORM package and the project's `QueryRunner`, check the physical table and column names against the naming strategy.

```typescript
await queryRunner.addColumn("users", new TableColumn({
  name: "display_name",
  type: "varchar",
  length: "200",
  isNullable: true
}));
```

### Prisma

For an existing model mapped to `users`, keep the old field and add the following field inside the model. Confirm the provider supports the native type. Inspect the draft SQL before deployment to catch a destructive interpretation of a rename.

```prisma
displayName String? @map("display_name") @db.VarChar(200)
```

### Check the race

Suppose a batch reads `Ari` at row version 7. A concurrent writer saves `Ari Lee` to both columns and advances to version 8. An unconditional copy of the value held by the batch would undo that edit.

- Require a matching row version when applying the prepared value, or derive it from a locked, current row. A zero-row conditional write needs a fresh read and a decision about a conflict or deletion.
- Do not use a null destination alone as a progress marker when null is a legitimate result. Track committed key ranges and reconcile concurrent changes separately.
- In the fixture, the final pair must be `Ari Lee` in both fields. A deleted row must stay absent and a row with two valid nulls must count as processed. Replaying a committed range must preserve all three outcomes.

## Handle transformations and transfers

- For text-to-integer conversions, check signs, range, empty strings, leading zeros and invalid input. Keep the original value when a round trip loses information. An address with embedded commas needs a defined parser and a review path for ambiguous cases.
- When switching ORMs, compare table mappings, implicit defaults, cascades, relation loading, transaction boundaries and generated SQL. Assign migration history to a single owner and verify schema equivalence before baselining a new runner.
- For PostgreSQL to MySQL transfers, build fixtures for time zones, decimal precision, case-sensitive uniqueness, JSON values versus SQL nulls and generated identifiers. Verify the next generated key and foreign keys after transfer. Do not rely on equal row counts.
- For a blue-green move, establish a consistent source snapshot and its change position, replay changes through cutover and prevent two independent writers. A traffic switch back requires accounting for writes accepted by the new system.

## Recovery

A failed transactional step can roll back only the statements covered by that transaction. Verify actual engine and runner behavior. After commit, prefer reverting reads while compatible writes remain intact. Supply a reverse migration only if it preserves data. Otherwise document the forward repair or tested restore, the loss boundary and who authorizes it. Never replace a live database automatically after a failed migration.

## Output

Deliver a compatibility matrix, versioned steps, backfill checkpoints, reconciliation checks, a cutover decision and recovery options for each application version.

This bundle contains the inline guide only. No external scripts, templates or credentials are required to draft the plan. Verify project-specific tools, permissions and licenses before any execution. Report the exact checks observed, remaining assumptions and whether the downtime objective has been demonstrated.

## Limitations

This guide cannot guarantee zero downtime, automatic reversal or cross-engine equivalence. If the writer inventory, reconciliation point or recovery evidence is incomplete, report the gap and stop before cutover.
