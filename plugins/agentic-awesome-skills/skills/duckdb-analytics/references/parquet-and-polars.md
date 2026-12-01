# Verify DuckDB Hive Partition Pruning and Polars Interop

This self-contained `pytest` suite uses synthetic Parquet files and Polars DataFrames to verify:

1. `read_parquet($1, hive_partitioning = true)` with parameterized filters prunes non-matching partitions, verified via structured `EXPLAIN (FORMAT JSON)` (`Scanning Files == "2/4"` and `region = 'us'` inside `File Filters`).
2. DuckDB 2.x's Relation API (`sql(..., params=[...]).pl()`) exchanges data with Polars without triggering the DB-API extra-copy warning.
3. Registered Python DataFrames are cursor-local: a second cursor (`con.cursor()`) raises `CatalogException` until it registers its own view.

## Run the test

Save this file as `test_duckdb_patterns.py` in a scratch directory and run `pytest -W error -v test_duckdb_patterns.py`. Requires Python 3.11+, `duckdb` 2.x, `polars`, `pyarrow`, and `pytest`.

```python
import json
from pathlib import Path
import duckdb
import polars as pl
import pytest


def find_operator(nodes: list[dict], name: str) -> dict:
    for node in nodes:
        if node.get("name") == name:
            return node
        found = find_operator(node.get("children", []), name)
        if found:
            return found
    return {}


def write_partitioned_parquet(root: Path) -> None:
    rows = [
        ("us", "2026-01", 101, 120.0),
        ("us", "2026-01", 102, 45.0),
        ("eu", "2026-01", 201, 300.0),
        ("eu", "2026-02", 202, 80.0),
    ]
    for region, month, order_id, amount in rows:
        part_dir = root / f"region={region}" / f"month={month}"
        part_dir.mkdir(parents=True, exist_ok=True)
        path = part_dir / f"order_{order_id}.parquet"
        pl.DataFrame({"order_id": [order_id], "amount": [amount]}).write_parquet(path)


def test_hive_partition_pruning_and_parameterized_query(tmp_path: Path):
    data_root = tmp_path / "orders"
    write_partitioned_parquet(data_root)
    glob_path = (data_root / "**" / "*.parquet").as_posix()

    con = duckdb.connect(":memory:")
    con.execute("SET memory_limit = '512MB'")
    con.execute("SET threads = 2")

    plan_rows = con.execute(
        """
        EXPLAIN (FORMAT JSON)
        SELECT region, SUM(amount) AS total
        FROM read_parquet($1, hive_partitioning = true)
        WHERE region = $2 AND amount >= $3
        GROUP BY region
        """,
        [glob_path, "us", 50.0],
    ).fetchall()
    plan_json = json.loads(plan_rows[0][1])
    scan_node = find_operator(plan_json, "READ_PARQUET")
    extra = scan_node.get("extra_info", {})
    assert extra.get("Scanning Files") == "2/4"
    assert "region = 'us'" in str(extra.get("File Filters", ""))

    result = con.execute(
        """
        SELECT region, COUNT(*) AS n, SUM(amount) AS total
        FROM read_parquet($1, hive_partitioning = true)
        WHERE region = $2 AND amount >= $3
        GROUP BY region
        """,
        [glob_path, "us", 50.0],
    ).fetchall()
    con.close()
    assert result == [("us", 1, 120.0)]


def test_zero_copy_polars_join_and_cursor_registration_isolation():
    con = duckdb.connect(":memory:")
    rates = pl.DataFrame({"currency": ["USD", "EUR"], "usd_rate": [1.0, 1.1]})
    orders = pl.DataFrame(
        {"order_id": [1, 2, 3], "currency": ["USD", "EUR", "USD"], "amount": [100.0, 50.0, 25.0]}
    )

    c1 = con.cursor()
    c2 = con.cursor()
    c1.register("orders_df", orders)
    c1.register("rates_df", rates)

    out_rel = c1.sql(
        """
        SELECT o.currency, ROUND(SUM(o.amount * r.usd_rate), 2) AS usd_total
        FROM orders_df o
        JOIN rates_df r USING (currency)
        GROUP BY o.currency
        ORDER BY o.currency
        """
    ).pl()
    assert out_rel.to_dicts() == [
        {"currency": "EUR", "usd_total": 55.0},
        {"currency": "USD", "usd_total": 125.0},
    ]

    # Registered Python views are cursor-local: c2 does not see c1's registrations
    with pytest.raises(duckdb.CatalogException):
        c2.execute("SELECT COUNT(*) FROM orders_df").fetchall()

    # Registering on c2 allows parameterized relation queries directly into Polars without extra copies
    c2.register("orders_df", orders)
    c2.register("rates_df", rates)
    out_param = c2.sql(
        """
        SELECT o.currency, ROUND(SUM(o.amount * r.usd_rate), 2) AS usd_total
        FROM orders_df o
        JOIN rates_df r USING (currency)
        WHERE o.amount >= $1
        GROUP BY o.currency
        ORDER BY o.currency
        """,
        params=[50.0],
    ).pl()
    assert out_param.to_dicts() == [
        {"currency": "EUR", "usd_total": 55.0},
        {"currency": "USD", "usd_total": 100.0},
    ]
    c1.close()
    c2.close()
    con.close()
```

Expect both tests to pass with `-W error` (zero warnings). For larger-than-RAM workloads, also test `temp_directory` spill behavior and `EXPLAIN ANALYZE` timing on representative data.
