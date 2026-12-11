# Detect a stale update across two SQLite connections

Use Python 3.11 and a writable scratch directory. Save as `verify_versioned_writes.py`. Each invocation creates a separate database. Both connections finish their reads before either write.

```python
import argparse
import json
import sqlite3
import tempfile
from contextlib import closing
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("mode", choices=("overwrite", "reject-stale", "recompute"))
mode = parser.parse_args().mode
scratch = Path(tempfile.mkdtemp(prefix="sqlite-versioned-", dir="."))
database = scratch / "inventory.sqlite"


def read(connection):
    return connection.execute(
        "SELECT quantity, version FROM stock WHERE id = ?", (1,)
    ).fetchone()


def write(connection, snapshot, delta):
    quantity, version = snapshot
    if mode == "overwrite":
        cursor = connection.execute(
            "UPDATE stock SET quantity = ?, version = version + 1 WHERE id = ?",
            (quantity + delta, 1),
        )
    else:
        cursor = connection.execute(
            "UPDATE stock SET quantity = ?, version = version + 1 WHERE id = ? AND version = ?",
            (quantity + delta, 1, version),
        )
    return cursor.rowcount


with (
    closing(sqlite3.connect(database, isolation_level=None)) as first,
    closing(sqlite3.connect(database, isolation_level=None)) as second,
):
    first.execute("CREATE TABLE stock (id INTEGER PRIMARY KEY, quantity INT, version INT)")
    first.execute("INSERT INTO stock VALUES (1, 10, 0)")
    first_read, second_read = read(first), read(second)
    assert first_read == second_read == (10, 0)

    first_write = write(first, first_read, 2)
    stale_write = write(second, second_read, 3)
    after_stale = read(first)

    retry_write = None
    if mode == "recompute" and stale_write == 0:
        retry_write = write(second, read(second), 3)
    final = read(first)

print(json.dumps({
    "mode": mode, "sqlite": sqlite3.sqlite_version, "first_write": first_write,
    "stale_write": stale_write, "after_stale": after_stale,
    "retry_write": retry_write, "final": final,
}))
assert first_write == 1
assert stale_write == 0 and after_stale == (12, 1), "Stale write replaced the first edit"
if mode == "recompute":
    assert retry_write == 1 and final == (15, 2)
else:
    assert retry_write is None and final == (12, 1)
```

```powershell
python verify_versioned_writes.py overwrite
python verify_versioned_writes.py reject-stale
python verify_versioned_writes.py recompute
```

- `overwrite` exits 1. Both writes affect one row, and the stored quantity becomes 13 after losing the first increment.
- `reject-stale` exits 0. The stale write affects zero rows and keeps quantity 12 at version 1.
- `recompute` exits 0. The fresh read and safe reapplication produce quantity 15 at version 2.
