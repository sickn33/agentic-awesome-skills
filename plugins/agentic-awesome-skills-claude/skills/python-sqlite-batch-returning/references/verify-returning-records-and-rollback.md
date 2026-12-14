# Collect IDs while preserving batch rollback

Use Python 3.11 with SQLite 3.35 or later. Save as `verify_batch_returning.py`. Each run uses a separate in-memory database.

```python
import argparse
import json
import sqlite3
from contextlib import closing

parser = argparse.ArgumentParser()
parser.add_argument("mode", choices=("batch", "per-row", "rollback"))
mode = parser.parse_args().mode
insert = "INSERT INTO items (label) VALUES (?) RETURNING id, label"
inputs = [("first",), ("second",)]
if mode == "rollback":
    inputs = [("first",), ("first",)]

returned = []
failure = None
with closing(sqlite3.connect(":memory:")) as database:
    database.execute(
        "CREATE TABLE items (id INTEGER PRIMARY KEY, label TEXT NOT NULL UNIQUE)"
    )
    try:
        with database:
            if mode == "batch":
                returned = database.executemany(insert, inputs).fetchall()
            else:
                for values in inputs:
                    returned.extend(database.execute(insert, values).fetchall())
    except sqlite3.IntegrityError as error:
        if mode != "rollback":
            raise
        failure = type(error).__name__

    stored = database.execute("SELECT id, label FROM items ORDER BY id").fetchall()

print(json.dumps({
    "mode": mode,
    "sqlite": sqlite3.sqlite_version,
    "returned_before_outcome": returned,
    "stored": stored,
    "error": failure,
}))
if mode == "rollback":
    assert failure == "IntegrityError"
    assert returned == [(1, "first")]
    assert stored == [], "An earlier statement escaped rollback"
else:
    assert stored == [(1, "first"), (2, "second")]
    assert returned == stored, "Written rows had no matching RETURNING output"
```

```powershell
python verify_batch_returning.py batch
python verify_batch_returning.py per-row
python verify_batch_returning.py rollback
```

These expected results apply to the CPython 3.11 fixture. In a separate two-row test on CPython 3.13 with SQLite 3.45.3 and CPython 3.15 with SQLite 3.54.1, the batch raised `InterfaceError` with one uncommitted row visible on the writing connection. A second connection saw zero rows. Rolling back removed the partial write. Record the runtime and transaction mode when comparing results.

- `batch` exits 1. Both rows are committed and the cursor returns no generated IDs.
- `per-row` exits 0. Both generated IDs and labels match the rows queried after commit.
- `rollback` exits 0. The first statement produced a row before the duplicate raised `IntegrityError`. The final query shows an empty table.
