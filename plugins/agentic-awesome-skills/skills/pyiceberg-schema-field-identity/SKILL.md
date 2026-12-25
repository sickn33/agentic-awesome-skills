---
name: pyiceberg-schema-field-identity
description: Evolve Apache Iceberg columns with PyIceberg while preserving field IDs and historical values. Verify renames against real reads across schema versions.
category: data
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [python, pyiceberg, iceberg, schema-evolution, parquet, field-id]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# PyIceberg schema evolution and field IDs

An Iceberg column's ID identifies logical data across table schemas. A rename keeps the ID. Dropping a column and adding another allocates fresh identity, so data files written for the original field no longer supply values to the new field.

## When to Use

- A proposed Iceberg rename is implemented as a drop and an add in PyIceberg.
- Old files return missing values after a schema change even though the underlying records still exist.
- A lakehouse migration must preserve existing values and check how old and new writers interact with the updated schema.

## Prerequisites

Resolve the table identifier, catalog, table format version, active schema ID, and PyIceberg version. Inspect the field path and ID in the authoritative table schema. Use an isolated catalog and scratch warehouse to rehearse the change.

## 1. Decide whether the field keeps its meaning

- Compare the old and intended field's logical meaning, type, nullability, and nested path. Preserve its ID when only its name changes. Use a separate new field when identity or meaning genuinely changes.
- Check partition transforms, sort order, and any engine expressions or downstream consumers that refer to the old name. Field IDs protect Iceberg projection. External SQL references and Arrow writer schemas still need to use the correct name.
- Capture the expected ID and values from pre-change data files, along with the current snapshot and selected field names. Ensure the test starts with non-null values that would reveal data loss.

## 2. Apply the schema change through the catalog

- In PyIceberg, commit the rename on the intended field. For a standalone schema change, use a committing context or call `commit()` on the builder. If the rename is part of a larger table transaction, commit through that transaction before reloading. Treat stale commit errors as a reason to refresh and revalidate the schema before retrying.

  ```python
  with table.update_schema() as update:
      update.rename_column(old, new)
  ```
- Keep unrelated schema changes out of the commit. Verify nested field changes by full path and report any catalog compatibility restrictions.
- Coordinate reader and writer version changes explicitly. For a compatibility window, use a versioned contract or an approved compatibility projection, and verify each supported engine independently.

## 3. Verify historical and new data

- Reload the table through its catalog and compare the field ID before and after the metadata update. Scan old files by the new field name and assert values.
- Append a distinct row using the new writer schema and check both generations from a new reader. Test nullability, column projection, and any supported snapshot-specific readers in the real deployment.
- Record schema IDs, field IDs, observed rows, and the unsafe alternative's result. Check the exact current metadata before applying a reverse rename or another forward change.

## Example

Run the [rename versus drop-and-add comparison](references/preserve-old-values-when-renaming.md). It appends real Parquet data using PyIceberg and rereads the existing files after each kind of schema change.

## Limitations

- The fixture uses format v2, the in-memory SQL catalog, local file IO, and a top-level optional field. Test nested fields, field defaults, external engines, concurrent writers, and format upgrades separately.
- A rename keeps identity within Iceberg. Readers that access raw Parquet or cached schema metadata need their own checks.

## Safety and Side Effects

Schema updates and appends publish table metadata when connected to a real catalog. Keep rehearsal writes in a temporary local warehouse and use synthetic rows. The example uses no external catalog, credentials, or object storage.

## Related Skills and Documentation

- [Iceberg specification on schema evolution](https://iceberg.apache.org/spec/#schema-evolution)
- [PyIceberg schema evolution API](https://py.iceberg.apache.org/api/#schema-evolution)
- [Iceberg Snapshot Maintenance Review](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/iceberg-snapshot-maintenance-review/SKILL.md)
