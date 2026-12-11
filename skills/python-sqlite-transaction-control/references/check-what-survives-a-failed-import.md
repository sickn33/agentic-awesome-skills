# Check what survives a failed import

Save as `verify_transactions.py` and run in a disposable working directory with Python 3.12 or later. The test uses a unique primary key to fail the final insert. It reads results from a separate reopened connection.

```python
import argparse
import json
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory


def read_rows(path):
    with closing(sqlite3.connect(path, autocommit=True)) as reader:
        return reader.execute("SELECT id, status FROM jobs ORDER BY id").fetchall()


def atomic_import(db, rows):
    with db:
        db.execute("UPDATE jobs SET status = ? WHERE id = ?", ("new", 1))
        db.executemany("INSERT INTO jobs VALUES (?, ?)", rows)


def legacy_import(db):
    with db:
        db.execute("UPDATE jobs SET status = ? WHERE id = ?", ("new", 1))
        assert db.in_transaction
        db.executescript("""
            INSERT INTO jobs VALUES (2, 'queued');
            INSERT INTO jobs VALUES (1, 'duplicate');
        """)


def verify(path, legacy):
    with closing(sqlite3.connect(path, autocommit=True)) as setup:
        setup.execute("CREATE TABLE jobs (id INTEGER PRIMARY KEY, status TEXT NOT NULL)")
        setup.execute("INSERT INTO jobs VALUES (?, ?)", (1, "old"))

    mode = sqlite3.LEGACY_TRANSACTION_CONTROL if legacy else False
    with closing(sqlite3.connect(path, autocommit=mode)) as writer:
        try:
            if legacy:
                legacy_import(writer)
            else:
                atomic_import(writer, [(2, "queued"), (1, "duplicate")])
        except sqlite3.IntegrityError as error:
            assert error.sqlite_errorname == "SQLITE_CONSTRAINT_PRIMARYKEY"
        else:
            raise AssertionError("the duplicate must abort the import")

    after_error = read_rows(path)
    print(json.dumps({"sqlite": sqlite3.sqlite_version, "after_error": after_error}), flush=True)
    assert after_error == [(1, "old")], "the original row set must survive a failed import"

    with closing(sqlite3.connect(path, autocommit=False)) as writer:
        atomic_import(writer, [(2, "queued"), (3, "ready")])
    after_retry = read_rows(path)
    assert after_retry == [(1, "new"), (2, "queued"), (3, "ready")]
    print(json.dumps({"after_retry": after_retry}), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--legacy-script", action="store_true")
    options = parser.parse_args()
    with TemporaryDirectory(dir=".") as directory:
        verify(Path(directory) / "jobs.db", options.legacy_script)
```

```text
python verify_transactions.py --legacy-script
python verify_transactions.py
```

The legacy example is expected to fail. The reopened database contains `[[1,"new"],[2,"queued"]]` because the update was committed before the script and the first insert also committed. With explicit driver-managed transactions, the duplicate rolls back both statements. The same application path with valid records then commits all three expected rows.
