---
name: database-optimizer
description: Expert database optimizer specializing in modern performance tuning, query optimization, and scalable architectures.
risk: critical
source: community
date_added: '2026-02-27'
---

# Database performance diagnosis

## When to Use

Investigate a slow request, an expensive query, connection waits, a plan regression or a database cost increase. If the only symptom is an outage, establish service safety with the on-call owner first.

## Prerequisites

Bring the engine and version, redacted query shape, representative parameter classes, schema, existing indexes, workload and a measurable objective.

## Network and side effects

Prefer supplied plans. Live profiling can expose query data or add load. Execution, schema changes, cache invalidation and load tests require scoped approval.

## Measure the right unit

1. Define one operation and correctness contract. Include ordering, pagination, duplicate rows, null handling, tenant boundaries, transaction isolation and freshness. Set a latency or throughput goal and a budget for writes, storage and cost.
2. Collect the baseline window, request count, concurrency, dataset size and skew, cache state, deployment revision, retries and error rate. Separate queue and connection acquisition time from server execution, transfer and client decoding.
3. Identify the largest contributors to total time and the slow tail separately. Group statements by normalized signature. For PostgreSQL use approved statistics such as `pg_stat_statements` if enabled. For MySQL, SQL Server or a managed service, use the corresponding performance view. Record any sampling or reset interval. Avoid exporting literal parameters and never reset shared counters to simplify measurement.
4. Read the estimated plan first. Identify the first expensive fan-out, repeated scan, sort, spill or unnecessary transfer. Compare estimated rows to observed rows only when runtime data exists. Account for repeated loops and avoid adding parent and child timings that already overlap.

In PostgreSQL, `EXPLAIN ANALYZE` executes the statement and can cause writes, side effects or heavy load. Require a reviewed target, authorized sandbox or window, timeouts and a recovery plan for any execution. A surrounding transaction cannot undo every side effect.

## Choose a change from the evidence

| Observation | Check before proposing a change | Candidate and downside |
| --- | --- | --- |
| The query count grows with the number of parent rows | Trace a single request through its ORM or GraphQL resolvers | Batch by key or use scoped eager loading. A broad join can multiply rows and break pagination. |
| A selective filter scans many rows | Check distribution, stale statistics, casts, sort order and the actual predicates | Compare a composite, covering or partial index against existing indexes. Record write amplification and extra storage. |
| Only some parameter values are slow | Compare rare and common values, partition pruning and plan reuse | Revisit estimates or query shape. An index that helps a rare value may hurt a broad scan. |
| CPU is low but requests wait | Inspect pool queues, lock waits, open transaction age and timeout chains | Shorten the transaction or bound concurrency. More connections may increase contention. |
| The same expensive read repeats | Verify freshness, authorization scope and invalidation during a write | Consider a bounded cache with a tenant-aware key. Test stale reads, cold starts and simultaneous misses. |
| A few partitions dominate | Compare rows, traffic, bytes scanned and cross-partition reads by key | Revisit the access path or key distribution before proposing repartitioning or sharding. |

For a document store inspect the number of documents examined and where aggregation expands the result. For a columnar warehouse compare partitions and bytes read. For read replicas account for lag and read-after-write requirements. A lower unit cost may still raise total cost when retries or fan-out increase.

## Example

A fictional endpoint returns 20 orders with line items. One query fetches the page and one per order fetches details. That is 21 statements per request. A proposed join orders the rows by order ID, then limits the result to 20 rows. If the first order has 20 items, the page contains just that order.

Instead, page the parent IDs using a stable order with a unique tie-breaker, fetch details for those IDs in a bounded batch and map results back in parent order. Preserve parents without items and apply the same authorization filters to both reads. If one consistent snapshot is required, ensure the two reads can share it. The expected count is two statements for a nonempty page within one batch. Latency still needs measurement.

## Output

Return the baseline, suspected bottleneck, plan evidence, proposed change, correctness checks, observed or expected cost and rollback condition.

Compare baseline and candidate under equivalent load, parameter mix and cache state. Include empty, dense and skewed cases. Compare result keys, values, order and duplicates before interpreting latency. Report counts, p50 and p95 or p99 where supported by the sample, throughput, errors, database IO, write latency and memory. Repeat comparable trials and distinguish observed improvements from estimates. Reject a faster result that changes semantics or exceeds a guardrail.

## Limitations

This skill ships no tuning scripts. Treat load tests, index builds or removals, statistics changes, migrations and cache invalidation as separate authorized operations. Document the exact target, stop threshold and tested rollback. When you lack comparable data, return a prioritized hypothesis and the least intrusive check that could disprove it.
