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

## Roll back a script-owned transaction

Save this example as `verify_sql_rollback.py`. In Python 3.12 or later, `autocommit=True` leaves an explicit SQL transaction under SQL control. A failed insert leaves the explicit transaction open in this example.

```python
import argparse
import json
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory


parser = argparse.ArgumentParser()
parser.add_argument("mode", choices=("connection-method", "sql"))
args = parser.parse_args()

with TemporaryDirectory(dir=".") as folder:
    path = Path(folder) / "jobs.db"
    with closing(sqlite3.connect(path, autocommit=True)) as writer:
        writer.execute("CREATE TABLE jobs (id INTEGER PRIMARY KEY)")
        try:
            writer.executescript("""
                BEGIN;
                INSERT INTO jobs VALUES (1);
                INSERT INTO jobs VALUES (1);
                COMMIT;
            """)
        except sqlite3.IntegrityError:
            assert writer.in_transaction
            if args.mode == "sql":
                writer.execute("ROLLBACK")
            else:
                writer.rollback()
        else:
            raise AssertionError("The duplicate must fail")

        still_open = writer.in_transaction
        writer_rows = writer.execute("SELECT id FROM jobs").fetchall()
        with closing(sqlite3.connect(path, autocommit=True)) as reader:
            reader_rows = reader.execute("SELECT id FROM jobs").fetchall()

        print(json.dumps({"open": still_open, "writer_rows": writer_rows,
                          "reader_rows": reader_rows}), flush=True)
        assert not still_open and writer_rows == reader_rows == [], "SQL transaction was left open"
```

```text
python verify_sql_rollback.py connection-method
python verify_sql_rollback.py sql
```

`connection-method` exits 1 with an open transaction and an uncommitted row visible to the writer. `sql` exits 0 with a closed transaction and no rows visible to either connection. Check the outcome before closing the writer, since closing can hide the missing rollback.

## Preserve an existing caller transaction

Save as `verify_transaction_owner.py`. The caller starts a transaction and writes row `10` before the import is attempted. The guarded path rejects that connection before executing the script.

```python
import argparse
import json
import sqlite3
from contextlib import closing


SCRIPT = """
    BEGIN;
    INSERT INTO jobs VALUES (1);
    INSERT INTO jobs VALUES (1);
    COMMIT;
"""


def run_import(db, guard):
    if guard and db.in_transaction:
        raise RuntimeError("The import requires an idle connection")

    try:
        db.executescript(SCRIPT)
    except sqlite3.DatabaseError:
        if db.in_transaction:
            db.execute("ROLLBACK")
        raise


parser = argparse.ArgumentParser()
parser.add_argument("mode", choices=("unconditional", "guarded"))
args = parser.parse_args()

with closing(sqlite3.connect(":memory:", autocommit=True)) as db:
    db.execute("CREATE TABLE jobs (id INTEGER PRIMARY KEY)")
    db.execute("BEGIN")
    db.execute("INSERT INTO jobs VALUES (10)")
    try:
        run_import(db, args.mode == "guarded")
    except (sqlite3.DatabaseError, RuntimeError) as error:
        outcome = type(error).__name__
    else:
        raise AssertionError("The import must stop with an open caller transaction")

    active = db.in_transaction
    rows = db.execute("SELECT id FROM jobs").fetchall()
    print(json.dumps({"open": active, "rows": rows, "outcome": outcome}), flush=True)
    assert active and rows == [(10,)], "The caller's transaction must survive"
    assert outcome == "RuntimeError"
    db.execute("COMMIT")
    assert not db.in_transaction
    assert db.execute("SELECT id FROM jobs").fetchall() == [(10,)]
```

```text
python verify_transaction_owner.py unconditional
python verify_transaction_owner.py guarded
```

`unconditional` exits 1 after the nested `BEGIN` fails and the import rolls back row `10`. `guarded` exits 0, leaves the caller transaction open, and lets the caller commit its own row.
