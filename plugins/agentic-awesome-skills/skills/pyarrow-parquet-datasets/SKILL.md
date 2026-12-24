---
name: pyarrow-parquet-datasets
description: "Use when Python Parquet datasets lose columns after schema changes, alter zero-padded Hive partition IDs, or scan unexpected files in PyArrow."
category: data
risk: critical
source: self
source_type: self
date_added: "2026-12-01"
author: ShianMike
tags: [pyarrow, parquet, hive-partitioning, schema-evolution, data-engineering]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/7d2e339e8f8ce8b1a829794c02ff60f32011579c/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2817. Code and third-party material have separate terms."
---

# PyArrow Parquet Datasets

## When to Use

- A directory scan omits a column that is present in a recently written Parquet file.
- Hive partition values such as `station_id=001` appear as integers or fail to match a string filter.
- Old and new producers write to the same dataset and you need to verify which fragments a filter selects.

## Prerequisites

- Record the Python and PyArrow versions. The example was tested with Python 3.11.14 and PyArrow 26.0.1.
- Identify the dataset root, expected partition keys, payload fields, and allowed schema changes. Obtain a bounded list of files from the correct batch or snapshot.
- Inspect local files with read access. Use a separate writable scratch directory for the example or a trial rewrite.

## 1. Inventory file schemas and path keys

1. Record relative paths and read the Arrow schema of each file with `pyarrow.parquet.read_schema` before scanning rows. A default `dataset()` discovery can infer the payload schema from the first file, so a column present only later can be absent from the dataset schema.
2. Compare file fields and types with the intended payload contract. For an inventory, `pa.unify_schemas(file_schemas)` reports the union by field name and rejects incompatible types by default. Check required fields per file because a union can hide their absence in individual fragments.
3. Compare path-derived keys with physical fields. Resolve any name collision before scanning. Review file paths for missing, misspelled, or unexpected keys because Hive parsing can ignore missing and unrecognized fields.

## 2. Declare both schemas

1. Give `ds.partitioning(partition_schema, flavor="hive")` an explicit schema for path keys. Use `pa.string()` for identifiers whose spelling matters, including numeric-looking values with leading zeros.
2. Pass the full logical schema to `ds.dataset(..., schema=logical_schema, partitioning=partitioning, partition_base_dir=root)`. Include the path-derived fields in the logical schema. For an explicit file list, keep all resolved files inside the chosen root. `partition_base_dir` defines the path prefix for parsing and files outside it can still be included.
3. Allow missing values only for declared optional fields. Check required values separately when scanning. If a producer changed a type, decide on and verify a conversion with representative values before reading or rewriting the full batch.

## 3. Verify the resulting scan

1. Assert field names, Arrow types, row identities, and the expected value or null for fields added by a later producer.
2. Apply a typed filter such as `ds.field("station_id") == "001"`. Compare `dataset.get_fragments(filter=predicate)` against expected file paths, then assert the projected rows with that same filter.
3. Use `scanner.to_batches()` for datasets that exceed memory. Report the observed schema and row differences with file paths and the runtime version.

## Example

Run the [mixed-schema Hive partition reproduction](references/mixed-schema-hive-partitions.md) against two temporary Parquet files.

```text
Input files     station_id=001/old.parquet and station_id=010/new.parquet
Expected scan   station_id stays a string and quality_flag is null only on the old row
Expected filter station_id == "001" selects the old fragment and returns one row
```

## Limitations

- This workflow covers the PyArrow Dataset API over Parquet files. Table formats with catalog-managed snapshots require their own reader and metadata semantics.
- Footer checks can detect declared field types and missing columns. Row checks are needed for invalid values, nullability, and lossy conversions.
- Fragment selection verifies which files pass the partition constraint. Measuring row-group pruning, bytes read, or remote I/O requires separate evidence.

## Safety and Side Effects

- Schema inventory and scans read the selected files. Keep input paths within the intended dataset and report metadata without exposing private row values.
- The example creates only synthetic files in a fresh temporary directory and removes them on exit. It uses no network or credentials.
- Any conversion writes should go to an approved separate destination. Validate schema and row identities before replacing an existing dataset.

## Related Skills and Documentation

- For SQL scans and plan-based partition pruning, see [DuckDB Analytics](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/duckdb-analytics/SKILL.md).
- For expressions and lazy DataFrame pipelines, see [Polars](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/polars/SKILL.md).
- Apache Arrow documents [dataset discovery](https://arrow.apache.org/docs/python/dataset.html#dataset-discovery), [the dataset() API](https://arrow.apache.org/docs/python/generated/pyarrow.dataset.dataset.html), and [Hive partitioning](https://arrow.apache.org/docs/python/generated/pyarrow.dataset.HivePartitioning.html).
- See [unify_schemas()](https://arrow.apache.org/docs/python/generated/pyarrow.unify_schemas.html) for field merging and metadata precedence.
