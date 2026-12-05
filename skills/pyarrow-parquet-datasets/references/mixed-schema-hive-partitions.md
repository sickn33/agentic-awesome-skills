# Verify mixed-schema Hive partitions

Save the Python block as `check_parquet_dataset.py` and run `python -W error check_parquet_dataset.py` with PyArrow installed. The example was verified with Python 3.11.14 and PyArrow 26.0.1. The two input paths are deliberately ordered with the older file first so the result is independent of directory listing order.

```python
import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import pyarrow as pa
import pyarrow.dataset as ds
import pyarrow.parquet as pq


def main():
    with TemporaryDirectory() as temporary:
        root = Path(temporary)
        old = root / "station_id=001" / "old.parquet"
        new = root / "station_id=010" / "new.parquet"
        old.parent.mkdir()
        new.parent.mkdir()
        pq.write_table(pa.table({"sample_id": [1]}), old)
        pq.write_table(pa.table({"sample_id": [2], "quality_flag": [True]}), new)

        files = [old.as_posix(), new.as_posix()]
        options = {"format": "parquet", "partition_base_dir": root.as_posix()}
        inferred = ds.dataset(files, partitioning="hive", **options).to_table()
        assert pq.read_schema(new).field("quality_flag").type == pa.bool_()
        assert "quality_flag" not in inferred.column_names, inferred.schema
        assert pa.types.is_integer(inferred.schema.field("station_id").type)
        inferred_ids = sorted(inferred.column("station_id").to_pylist())
        assert inferred_ids == [1, 10], inferred_ids

        payload = pa.schema([("sample_id", pa.int64()), ("quality_flag", pa.bool_())])
        observed_payload = pa.unify_schemas([pq.read_schema(path) for path in files])
        assert observed_payload.equals(payload), observed_payload

        partition_schema = pa.schema([("station_id", pa.string())])
        logical_schema = payload.append(partition_schema.field("station_id"))
        explicit = ds.dataset(
            files,
            schema=logical_schema,
            partitioning=ds.partitioning(partition_schema, flavor="hive"),
            **options,
        )
        table = explicit.to_table()
        assert table.schema.equals(logical_schema), table.schema
        rows = sorted(table.to_pylist(), key=lambda row: row["sample_id"])
        assert rows == [
            {"sample_id": 1, "quality_flag": None, "station_id": "001"},
            {"sample_id": 2, "quality_flag": True, "station_id": "010"},
        ], rows

        predicate = ds.field("station_id") == "001"
        fragments = [Path(fragment.path) for fragment in explicit.get_fragments(filter=predicate)]
        assert fragments == [old], fragments
        filtered = explicit.to_table(columns=["sample_id", "station_id"], filter=predicate)
        assert filtered.to_pylist() == [{"sample_id": 1, "station_id": "001"}]
        print(json.dumps({
            "python": sys.version.split()[0],
            "pyarrow": pa.__version__,
            "inferred_columns": inferred.column_names,
            "inferred_station_ids": inferred_ids,
            "explicit_rows": rows,
            "filtered_fragment": fragments[0].relative_to(root).as_posix(),
        }))


if __name__ == "__main__":
    main()
```

The inferred scan has two rows and drops `quality_flag` even though the new file contains it. It also returns `1` and `10` for the partition values. With both schemas supplied, the scan includes the Boolean field, yields a null for the older row, and keeps both identifiers as strings. The `"001"` filter selects only `station_id=001/old.parquet`.

The test checks one additive field and string partition identity on a local filesystem. It does not test incompatible data conversions, null partition sentinels, row-group pruning, or object storage.
