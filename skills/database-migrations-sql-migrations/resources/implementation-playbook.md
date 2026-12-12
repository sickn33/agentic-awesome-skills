# SQL migration implementation playbook

Use these patterns to review a proposed migration with the database owner. The named tables are fictional. Adapt them only to an authorized disposable fixture after confirming the engine, schema, recovery method and resource limits. The SQL examples assume PostgreSQL. Re-derive transaction and locking behavior for any other engine.

## Choose a deployment strategy

| Situation | Approach | Stop condition |
| --- | --- | --- |
| Old and new clients overlap | Expand the schema, deploy compatible writers, backfill, reconcile and then switch reads. | An old writer can bypass synchronization or a reader cannot tolerate the expanded schema. |
| A table must be rebuilt | Consider a parallel table with a consistent snapshot, change capture and a controlled switch. | Source changes cannot be ordered, replayed and reconciled, including deletes. |
| Writers can pause within an agreed window | Rehearse a bounded maintenance operation with the application quiesced. | Quiescence cannot be verified or the remaining window is too short for recovery. |

Before each step verify the expected schema, runner version and migration ledger. Review lock acquisition and duration separately. A short metadata operation may still queue behind a long transaction. Set approved wait and statement limits before the rehearsal. Capture a baseline for service latency, replication lag, disk headroom and the batch write rate.

## Example — backfill a verified state

The fixture has a unique, immutable `users.id` and an authoritative `email_verified_at`. The owner has confirmed that a null timestamp means unverified and that the timestamp is cleared on revocation. A pending token, email address or signup date is insufficient proof. If history has gaps or the state has additional meanings, stop and resolve them before deriving any authentication field.

1. Plan a nullable boolean `email_verified` with no default. Null represents an unprocessed row in this particular conversion.
2. Deploy compatible writes that maintain the timestamp and boolean together. Test verification and revocation. Keep readers on the authoritative timestamp. Confirm that no legacy writer can change the timestamp alone.
3. Review the following **single-batch** statement. Use an approved transaction per batch. Choose the batch size from a rehearsal and stop when lock, latency, disk or replica limits are exceeded.

```sql
WITH batch AS (
    SELECT id
    FROM users
    WHERE email_verified IS NULL
    ORDER BY id
    LIMIT 500
    FOR UPDATE SKIP LOCKED
)
UPDATE users AS u
SET email_verified = (u.email_verified_at IS NOT NULL)
FROM batch
WHERE u.id = batch.id
  AND u.email_verified IS NULL;
```

Log the committed count, elapsed time and any exceptions. The null predicate makes a retry skip completed rows. A worker can see zero available rows while another transaction holds locks. Never use a skipped row to advance a permanent high-water mark. After workers finish, reconcile without skipping locks.

```sql
SELECT count(*) FILTER (WHERE email_verified IS NULL) AS pending,
       count(*) FILTER (
           WHERE email_verified IS NOT NULL
             AND email_verified IS DISTINCT FROM (email_verified_at IS NOT NULL)
       ) AS mismatched
FROM users;
```

For a fixture with one verified row, one unverified row and one locked pending row, the first two derive true and false. While the third remains pending, the read switch is blocked even if the latest worker processed zero rows. After it becomes available, repeat the bounded step and verify both counters are zero on a consistent view. A later revocation must still update both fields.

Only then consider enforcing the invariant for all writers. Review the cost of constraint validation and the final lock before scheduling either step. Where supported, a staged check constraint can separate validating existing rows from enforcement on new writes. Confirm that the final schema actually declares the intended nullability. Retain the original evidence through the rollback and retention window.

## Reconcile a parallel table

For a move from `orders` to `v2_orders`, document how each field maps. Include customer, amount, status, timestamps and any metadata. A target default must not silently overwrite an original creation time. Use one consistent source snapshot tied to a change position, then replay inserts, updates and deletes in order. Decide how to detect stale updates, retries and deletes that arrive during the copy. A late initial copy must never resurrect a deleted row.

In this fixture the keys are unique and non-null. The only intended change is renaming two fields. Verify both relations at the same cutover point. Adapt the comparison for any additional fields or transformations. Use `IS DISTINCT FROM` so that a null on only one side still counts as a difference.

```sql
SELECT
    count(*) FILTER (WHERE t.id IS NULL) AS missing,
    count(*) FILTER (WHERE s.id IS NULL) AS unexpected,
    count(*) FILTER (
        WHERE s.id IS NOT NULL AND t.id IS NOT NULL
          AND (s.customer_id IS DISTINCT FROM t.customer_id
            OR s.amount IS DISTINCT FROM t.total_amount
            OR s.state IS DISTINCT FROM t.status
            OR s.created_at IS DISTINCT FROM t.created_at
            OR s.metadata IS DISTINCT FROM t.metadata)
    ) AS mismatched
FROM orders AS s
FULL OUTER JOIN v2_orders AS t ON s.id = t.id;
```

Assume comparable types, including `jsonb` for metadata on both sides. A full join may exceed the production budget. Rehearse the plan, partition large checks by complete key ranges and reconcile their union against the same snapshot. Compare domain totals and constraint coverage separately. Tests must include an empty source, a partial last batch, an update to a copied row and deletion followed by restart.

## Track progress and retries

- For serial keyset batches, use a unique immutable ordering. Persist the last key actually processed in the same commit as the corresponding writes where possible. If the checkpoint lives elsewhere, design the replay for the gap between commits. A second query with an offset can select a different row after concurrent edits.
- For composite keys use every ordering component. Validate a positive batch limit. Use an explicit start state for the first page. Avoid assumptions about gaps, key density or integer arithmetic on UUIDs.
- For parallel processing, allocate disjoint half-open ranges, bound worker and connection counts, and reconcile every range. Give each worker a separate transaction and connection with cleanup on failure. Define a cancellation and drain procedure.
- Keep SQL fixed. Bind values through the driver. If an identifier must vary, use an explicit reviewed allowlist and the driver's identifier API. Never interpolate caller-supplied SQL fragments, raw identifiers or migration IDs.

## Integrate the runner

**Flyway.** Keep versioned schema changes separate from long data jobs. Check the migration name, checksum, ordering and transaction mode against the project's history. Avoid a manual commit inside a runner-managed transaction. A pre-existing object with the expected name may have the wrong definition, so compare its actual schema before accepting it.

**Alembic.** Verify the revision and parent IDs, generated upgrade operations and configured transaction scope. Review defaults, foreign keys and delete behavior for the selected dialect. For example, when introducing preferences keyed by user ID, decide how a missing row is interpreted before adding a bulk seed. If users have written custom settings, undoing the table creation would discard those choices. Document a forward repair or data-preserving recovery instead.

**Indexes.** Inventory dependencies, constraints, storage and required query paths. Review each index individually. Submit PostgreSQL `CREATE INDEX CONCURRENTLY` outside an enclosing transaction and procedural block. Confirm the runner supports that mode. On failure check catalog validity and exact definition before retrying. Verify the plan and write cost before a separately approved retirement of a replaced index. See [PostgreSQL CREATE INDEX](https://www.postgresql.org/docs/current/sql-createindex.html).

## Recovery record

Capture the approved target, migration ID, previous and current schema, last committed batch, backup point, replay boundary, owner and test evidence. For an uncommitted transactional failure, roll back through the runner and verify the resulting state. For an ambiguous response, inspect schema, ledger and data before retrying. For a committed change, coordinate the application read and write paths before selecting a reverse migration, forward repair or isolated restore.

Use only a reviewed artifact from the trusted migration inventory. Reject unknown IDs and caller-supplied paths. Require the exact target and approval for recovery. Use stop-on-error behavior and preserve the original failure. A failed reconciliation leaves recovery incomplete. Keep the backup until the agreed retention boundary and never restore the live database automatically after a generic error.

## Limitations

This playbook provides no executable migration runner, backup adapter or parallel scheduler. Engine syntax, available lock modes and transactional DDL differ across PostgreSQL, MySQL and SQL Server. A successful rehearsal on a small fixture cannot certify production downtime or capacity.
