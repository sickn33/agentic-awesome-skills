---
name: spark-optimization
description: "Diagnose slow Apache Spark stages from plans and task metrics. Test changes to partitioning, joins, caching or memory while preserving result semantics."
risk: critical
source: community
date_added: "2026-02-27"
---

# Apache Spark optimization

## When to Use

Use this skill when a Spark SQL or DataFrame workload has slow stages, excessive shuffles, skew, spill, memory pressure or many small output files. Identify the specific job, action and stage before changing configuration. If records are missing or duplicated, resolve the correctness problem first.

## Prerequisites

Collect the Spark version, effective configuration, input snapshot, query, expected output and Spark UI or event-log evidence. Record the distribution, deployment mode, worker layout, format and partition layout. Redact private paths, records and secrets. Without runtime evidence, return a prioritized diagnostic plan and the observation that would distinguish each hypothesis.

Use an approved environment and a bounded workload for any run. The optional PySpark snippets assume an existing session named `spark`. Keep source data read-only.

## Network and side effects

Spark can read remote data and incur charges. Obtain authorization for costly jobs, shared configuration changes, checkpoints and table writes. Use an isolated destination authorized for testing if the workload requires a write. Avoid overwriting any existing table or path.

## Establish a baseline

1. Identify the action that materializes the output. A count can skip columns or computations that a downstream consumer needs. Compare the same action and output contract before and after each change.
2. Save the formatted plan and optimizer estimates. For an executed job, capture the final adaptive plan and stage metrics separately. Estimates alone cannot establish elapsed time, memory use or rows processed.
3. For each expensive stage record input and output rows and bytes, shuffle read and write, spill, garbage collection, failed or retried tasks, and median and maximum task duration. Inspect whether the longest task also read the most data.
4. Keep input, resources, concurrency and cache state comparable. Change one factor per trial. Record cold and warm runs separately and keep the baseline available for reversal.

```python
from pyspark.sql import functions as F

# orders is an existing DataFrame with order_date, category and amount.
summary = (
    orders.where(F.col("order_date") >= F.lit("2024-01-01").cast("date"))
    .select("category", "amount")
    .groupBy("category")
    .agg(F.sum("amount").alias("total"))
)
summary.explain(mode="formatted")
summary.explain(mode="cost")
```

Look for scan filters, columns read, exchange boundaries, aggregation and join operators. For an adaptive plan, compare these with the executed plan in the SQL UI. Consult the [Spark SQL tuning guide](https://spark.apache.org/docs/latest/sql-performance-tuning.html) for the corresponding runtime.

## Choose a change from the evidence

| Observation | Investigate | Candidate change and check |
| --- | --- | --- |
| A small date range reads most files | Partition filters, casts, file layout, scan metrics | Project required columns and express filters in the source type. Confirm fewer bytes read. |
| A few tasks dominate stage time | Hot keys, unequal partition sizes, slow hosts and retries | Compare task bytes and time. Inspect adaptive skew handling before adding manual salting. |
| Many tiny tasks spend time scheduling | Small files, partition count and adaptive coalescing | Compare task startup overhead and downstream parallelism after coalescing. |
| Broad spill or prolonged garbage collection | Per-task state, wide rows, cache pressure and executor concurrency | Reduce columns and retained state. Check spill and peak usage again at equal load. |
| Repeated expensive scans | Shared intermediate, reuse count and cache eviction | Persist only the narrow shared result. Include the first materialization and cleanup in the cost. |
| Driver pressure | Large collections, oversized task metadata or a forced broadcast | Keep results distributed, bound diagnostics and revisit the join strategy. |

### Partitioning and shuffle

Distinguish source-file splits, shuffle partitions and output directory keys. `spark.sql.files.maxPartitionBytes` influences file reads. It cannot bound the size of one downstream key group. For SQL shuffles, start from observed shuffle bytes and a trial target size, then inspect the final distribution and available task slots.

For example, 1,025 MiB divided by a trial target of 128 MiB rounds **up to 9** partitions. This is a starting hypothesis. A single 700 MiB hot key would still dominate an ordinary hash partition. Check the actual distribution after adaptive query execution (AQE). Use a positive integer for Apache Spark's `spark.sql.shuffle.partitions` and check whether AQE coalesces small partitions.

- `repartition(n, "key")` redistributes by key with a shuffle. Identical keys still land together.
- `coalesce(n)` can reduce partition count without a full reshuffle. A drastic reduction can serialize work.
- Check whether a built-in aggregate already performs a partial aggregation. An extra grouping by a second key can add an exchange. Choose approximate distinct counts only when the error is acceptable and documented.
- Project and filter before joins when equivalent. A filter moved across an outer join can change unmatched-row behavior.

### Join strategy

Check the expected relation first. A dimension with duplicate keys can multiply output rows even when the join is fast. For a narrow, measured build side that fits driver and executor budgets, compare the optimizer's choice with a broadcast hint. Compressed file size alone cannot establish memory fit.

```python
# Use only after checking that the projected dimension fits the budget.
lookup = customers.select("customer_id", "region")
joined = orders.join(F.broadcast(lookup), on="customer_id", how="left")
joined.explain(mode="formatted")
```

For large inputs inspect exchanges, sorts and partition compatibility. Bucketing may help compatible repeated joins. Check the physical plan before relying on shuffle avoidance. For skew, check whether AQE actually split the expensive partitions before considering a more complex transformation.

## Example

A fictional inner join has four orders with customer keys `[7, 7, 9, null]`. The lookup keys are `[7, 7, 9, null]`. Ordinary equality produces **five rows** because the two occurrences of 7 on each side contribute four matches, 9 contributes one and nulls do not match. Deduplicating the lookup would change the answer.

If one key dominates and the lookup is small enough to replicate, test deterministic salting on a bounded fixture. This PySpark 3.4+ example requires a stable, varying `order_id`, equal customer key types and unused helper column names. It applies only to the ordinary inner equijoin shown here.

```python
from pyspark.sql import functions as F

facts = orders.select("customer_id", "order_id", "amount")
dim = customers.select("customer_id", "region")
columns = ["customer_id", "order_id", "amount", "region"]
baseline = facts.join(dim, ["customer_id"], "inner").select(*columns)

buckets = 4
left = facts.withColumn(
    "_salt", F.pmod(F.xxhash64("order_id"), F.lit(buckets)).cast("long")
)
salts = spark.range(buckets).withColumnRenamed("id", "_salt")
right = dim.crossJoin(salts)
candidate = left.join(right, ["customer_id", "_salt"], "inner").select(*columns)

# Limit these potentially expensive actions to the agreed test fixture.
assert baseline.schema == candidate.schema
assert not baseline.exceptAll(candidate).take(1)
assert not candidate.exceptAll(baseline).take(1)
```

The typed key stays in the join. Each fact receives one bucket and each lookup row is copied four times. Count the expansion cost and check whether the hot key actually spreads. For large lookups, consider isolating only the hot keys or abandoning salting. Both comparisons matter. `exceptAll` preserves multiplicity and compares columns by position. For floating-point aggregates, define justified tolerances before comparison.

### Cache and checkpoint

Persist when two actions reuse an expensive intermediate and the measured saving exceeds storage and materialization costs. Pick one storage level for the trial. A DataFrame transformation alone does not materialize its input.

```python
from pyspark import StorageLevel

# The fixture has a small, approved set of categories and regions.
active = (
    orders.where(F.col("status") == "active")
    .select("category", "region", "amount")
    .persist(StorageLevel.MEMORY_AND_DISK)
)
try:
    by_category = active.groupBy("category").count().take(20)
    by_region = active.groupBy("region").sum("amount").take(20)
finally:
    active.unpersist()
```

These actions bound rows returned to the driver, while the upstream aggregation can still scan the entire input. Use a checkpoint only when truncating long lineage justifies extra storage and I/O. Verify the approved checkpoint directory and use the DataFrame returned by `checkpoint()`.

### Memory and storage

Set executor resources at submission time where required. Check effective settings in the running application. Distinguish JVM heap, Python process memory, non-heap overhead and container limits. Spark shares memory between execution and storage. The storage fraction protects part of the shared region from eviction. It does not divide the full executor heap into fixed equal pools. Prefer supported UI metrics over private JVM access.

For Parquet, compare scan bytes, pruning, file counts and compression with the same downstream queries. Check file layout after a representative write to a fresh destination. High-cardinality directory partitioning can create many small files. Delta table maintenance and provider-specific write options require a compatible runtime, explicit permission and a recovery plan.

## Output

Show baseline and candidate plans, effective settings, task distribution, shuffle and spill, end-to-end time, resource cost, output checks and remaining uncertainty. Preserve the previous settings and decision rule for rollback. Reject an apparent speedup if row multiplicity, required schema or downstream semantics differ.

## Resources

- [Spark configuration](https://spark.apache.org/docs/latest/configuration.html)
- [Databricks optimization guide](https://docs.databricks.com/en/optimizations/index.html)

## Limitations

Values in this guide are illustrative. No Spark cluster, credentials or benchmark results are bundled. Plans and small fixtures cannot certify performance at production scale. Report untested behavior explicitly.
