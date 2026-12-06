# Preserve old values when renaming a column

Use a scratch Python environment with `pyiceberg[pyarrow,sql-sqlite]==0.12.0`, `pyarrow==26.0.1`, and `sqlalchemy==2.1.9`. The following script uses the in-memory SQL catalog with a temporary local file warehouse. It passes a native absolute path so the tested PyArrow file IO recognizes the Windows drive letter. Save it as `verify_field_identity.py`.

```python
import argparse
import json
from pathlib import Path
from tempfile import TemporaryDirectory

import pyarrow as pa
from pyiceberg.catalog.memory import InMemoryCatalog
from pyiceberg.schema import Schema
from pyiceberg.types import LongType, NestedField, StringType


def file_paths(table):
    return {task.file.file_path for task in table.scan().plan_files()}


def verify(catalog, drop_and_add):
    identifier = "example.readings"
    catalog.create_namespace("example")
    table = catalog.create_table(
        identifier,
        schema=Schema(
            NestedField(1, "record_id", LongType(), required=True),
            NestedField(2, "reading", StringType(), required=False),
        ),
        properties={"format-version": "2"},
    )
    table.append(pa.Table.from_pylist(
        [{"record_id": 1, "reading": "before"}], schema=table.schema().as_arrow(),
    ))
    original_id = table.schema().find_field("reading").field_id
    original_schema_id = table.schema().schema_id
    original_snapshot_id = table.current_snapshot().snapshot_id
    original_files = file_paths(table)
    assert original_files

    with table.update_schema() as update:
        if drop_and_add:
            update.delete_column("reading")
            update.add_column("signal", StringType())
        else:
            update.rename_column("reading", "signal")

    after = catalog.load_table(identifier)
    changed_id = after.schema().find_field("signal").field_id
    old_rows = after.scan(selected_fields=("record_id", "signal")).to_arrow().to_pylist()
    assert file_paths(after) == original_files
    assert after.current_snapshot().snapshot_id == original_snapshot_id
    assert after.schema().schema_id != original_schema_id
    print(json.dumps({"original_id": original_id, "current_id": changed_id,
                      "old_rows": old_rows}), flush=True)
    assert old_rows == [{"record_id": 1, "signal": "before"}], "old files must supply the renamed value"
    assert changed_id == original_id, "the renamed field must retain its ID"

    after.append(pa.Table.from_pylist(
        [{"record_id": 2, "signal": "after"}], schema=after.schema().as_arrow(),
    ))
    current = catalog.load_table(identifier)
    rows = sorted(current.scan().to_arrow().to_pylist(), key=lambda row: row["record_id"])
    assert rows == [{"record_id": 1, "signal": "before"}, {"record_id": 2, "signal": "after"}]
    print(json.dumps({"rows": rows}), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--drop-and-add", action="store_true")
    options = parser.parse_args()
    with TemporaryDirectory(dir=".") as directory:
        warehouse = str(Path(directory).resolve())
        catalog = InMemoryCatalog("fixture", warehouse=warehouse)
        try:
            verify(catalog, options.drop_and_add)
        finally:
            catalog.close()
```

```text
python verify_field_identity.py --drop-and-add
python verify_field_identity.py
```

The first command must fail the historical value assertion. The new column has a different ID, and the scan returns a null for the old row. The second command verifies a metadata-only rename keeps the original data file paths, snapshot, and field ID. After a new append, the reader sees both values under `signal`.
