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

## Check a reused row ID

Save this example as `verify_reinsert.py`. A second connection replaces row `1` with a new generation and the same initial version. The first connection then tries to write from its old snapshot.

```python
import argparse
import json
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory


parser = argparse.ArgumentParser()
parser.add_argument("mode", choices=("version-only", "with-generation"))
args = parser.parse_args()

with TemporaryDirectory(dir=".") as folder:
    path = Path(folder) / "stock.sqlite"
    with (
        closing(sqlite3.connect(path, isolation_level=None)) as editor,
        closing(sqlite3.connect(path, isolation_level=None)) as importer,
    ):
        editor.execute("""
            CREATE TABLE stock (
                id INTEGER PRIMARY KEY, generation TEXT NOT NULL,
                version INTEGER NOT NULL, quantity INTEGER NOT NULL
            )
        """)
        editor.execute("INSERT INTO stock VALUES (?, ?, ?, ?)", (1, "old", 0, 10))
        generation, version = editor.execute(
            "SELECT generation, version FROM stock WHERE id = ?", (1,)
        ).fetchone()
        importer.execute("DELETE FROM stock WHERE id = ?", (1,))
        importer.execute("INSERT INTO stock VALUES (?, ?, ?, ?)", (1, "new", 0, 30))

        update = "UPDATE stock SET quantity = ?, version = version + 1 WHERE id = ? AND version = ?"
        params = (12, 1, version)
        if args.mode == "with-generation":
            update += " AND generation = ?"
            params += (generation,)
        affected = editor.execute(update, params).rowcount
        stored = importer.execute(
            "SELECT generation, version, quantity FROM stock WHERE id = ?", (1,)
        ).fetchone()

print(json.dumps({"affected": affected, "stored": stored}), flush=True)
assert affected == 0 and stored == ("new", 0, 30), "A stale edit changed the replacement row"
```

```text
python verify_reinsert.py version-only
python verify_reinsert.py with-generation
```

`version-only` exits 1 after changing the replacement to `("new", 1, 12)`. `with-generation` exits 0 with zero affected rows and preserves `("new", 0, 30)`.
