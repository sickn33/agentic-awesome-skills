# Verify SQLite WAL Concurrency, Foreign Keys, and STRICT Tables

This self-contained Python `pytest` example uses the standard-library `sqlite3` module to reproduce four common production SQLite bugs and verify the fixes on a temporary local database:

1. Forgetting per-connection `PRAGMA foreign_keys = ON` allows orphan child rows until checked with `PRAGMA foreign_key_check`.
2. `STRICT` tables reject wrong storage types (such as text in an `INTEGER` column) instead of silently storing them.
3. Upgrading a `BEGIN DEFERRED` read transaction to a write while another writer holds the lock fails immediately with `SQLITE_BUSY`, whereas `WAL` + `busy_timeout` + `BEGIN IMMEDIATE` serializes concurrent writers cleanly.
4. Running `PRAGMA foreign_keys = OFF` inside a table-rebuild transaction is ignored by SQLite (triggering `ON DELETE CASCADE` when dropping the old parent table), and renaming the replacement table fails if dependent views are still attached; disabling foreign keys **before** `BEGIN`, dropping and recreating dependent views around `DROP TABLE`/`RENAME`, and restoring `ON` after `COMMIT` preserves referencing child rows and views cleanly.

## Run the test

Save this file as `test_sqlite_patterns.py` in a scratch directory and run `pytest -v test_sqlite_patterns.py`. Requires Python 3.11+ linked against SQLite 3.37+ (for `STRICT` tables) and `pytest`.

```python
import sqlite3
import threading
import pytest


def connect(db_path: str) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path, timeout=5.0, isolation_level=None)
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA busy_timeout = 5000")
    conn.execute("PRAGMA journal_mode = WAL")
    conn.execute("PRAGMA synchronous = NORMAL")
    return conn


def init_schema(conn: sqlite3.Connection) -> None:
    conn.executescript(
        """
        CREATE TABLE accounts (
            id INTEGER PRIMARY KEY,
            email TEXT NOT NULL UNIQUE
        ) STRICT;

        CREATE TABLE orders (
            id INTEGER PRIMARY KEY,
            account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
            cents INTEGER NOT NULL CHECK (cents > 0)
        ) STRICT;
        """
    )


def test_default_connection_allows_orphan_without_foreign_keys_pragma(tmp_path):
    db = str(tmp_path / "app.db")
    setup = connect(db)
    init_schema(setup)
    setup.close()

    # A new connection without PRAGMA foreign_keys = ON silently accepts orphan rows
    unsafe = sqlite3.connect(db)
    unsafe.execute("INSERT INTO orders (id, account_id, cents) VALUES (1, 999, 500)")
    unsafe.commit()
    issues = unsafe.execute("PRAGMA foreign_key_check").fetchall()
    unsafe.close()
    assert len(issues) == 1

    # Enforcing PRAGMA foreign_keys = ON rejects the orphan row immediately
    safe = connect(db)
    with pytest.raises(sqlite3.IntegrityError):
        safe.execute("INSERT INTO orders (id, account_id, cents) VALUES (2, 999, 500)")
    safe.close()


def test_strict_table_rejects_wrong_storage_type(tmp_path):
    db = str(tmp_path / "strict.db")
    conn = connect(db)
    init_schema(conn)
    conn.execute("INSERT INTO accounts (id, email) VALUES (1, 'a@example.com')")
    with pytest.raises(sqlite3.IntegrityError):
        conn.execute("INSERT INTO orders (id, account_id, cents) VALUES (1, 1, 'fifty')")
    conn.close()


def test_deferred_upgrade_fails_fast_while_begin_immediate_serializes(tmp_path):
    db = str(tmp_path / "concurrency.db")
    setup = connect(db)
    init_schema(setup)
    setup.execute("INSERT INTO accounts (id, email) VALUES (1, 'a@example.com')")
    setup.close()

    # Reproduce SQLITE_BUSY on read->write upgrade under a DEFERRED transaction
    c1 = connect(db)
    c2 = connect(db)
    c1.execute("BEGIN DEFERRED")
    c2.execute("BEGIN DEFERRED")
    c1.execute("SELECT COUNT(*) FROM orders").fetchone()
    c2.execute("SELECT COUNT(*) FROM orders").fetchone()
    c1.execute("INSERT INTO orders (id, account_id, cents) VALUES (1, 1, 100)")
    with pytest.raises(sqlite3.OperationalError, match="locked"):
        c2.execute("INSERT INTO orders (id, account_id, cents) VALUES (2, 1, 200)")
    c1.execute("COMMIT")
    c2.execute("ROLLBACK")
    c1.close()
    c2.close()

    # BEGIN IMMEDIATE + WAL + busy_timeout serializes concurrent writers cleanly
    errors: list[Exception] = []

    def writer(order_id: int) -> None:
        w = connect(db)
        try:
            w.execute("BEGIN IMMEDIATE")
            w.execute("INSERT INTO orders (id, account_id, cents) VALUES (?, 1, 300)", (order_id,))
            w.execute("COMMIT")
        except Exception as exc:
            errors.append(exc)
        finally:
            w.close()

    threads = [threading.Thread(target=writer, args=(i,)) for i in range(10, 20)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

    assert errors == []
    check = connect(db)
    count = check.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
    check.close()
    assert count == 11


def test_parent_table_rebuild_disables_foreign_keys_outside_transaction(tmp_path):
    def setup_cascade_db(name: str) -> sqlite3.Connection:
        conn = connect(str(tmp_path / name))
        conn.executescript(
            """
            CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL) STRICT;
            CREATE TABLE sessions (
                id INTEGER PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
            ) STRICT;
            CREATE VIEW user_names AS SELECT id, name FROM users;
            INSERT INTO users (id, name) VALUES (1, 'Ada');
            INSERT INTO sessions (id, user_id) VALUES (10, 1);
            """
        )
        return conn

    # Pitfall 1: PRAGMA foreign_keys = OFF inside BEGIN is ignored, so DROP TABLE cascades deletes
    bad = setup_cascade_db("rebuild_bad.db")
    bad.execute("BEGIN IMMEDIATE")
    bad.execute("PRAGMA foreign_keys = OFF")
    bad.execute("DROP VIEW user_names")
    bad.execute("CREATE TABLE users_new (id INTEGER PRIMARY KEY, name TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1) STRICT")
    bad.execute("INSERT INTO users_new (id, name) SELECT id, name FROM users")
    bad.execute("DROP TABLE users")
    bad.execute("ALTER TABLE users_new RENAME TO users")
    bad.execute("COMMIT")
    assert bad.execute("SELECT COUNT(*) FROM sessions").fetchone()[0] == 0
    bad.close()

    # Pitfall 2: renaming while a dependent view still exists fails view validation
    bad_view = setup_cascade_db("rebuild_bad_view.db")
    bad_view.execute("PRAGMA foreign_keys = OFF")
    bad_view.execute("BEGIN IMMEDIATE")
    bad_view.execute("CREATE TABLE users_new (id INTEGER PRIMARY KEY, name TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1) STRICT")
    bad_view.execute("INSERT INTO users_new (id, name) SELECT id, name FROM users")
    bad_view.execute("DROP TABLE users")
    with pytest.raises(sqlite3.OperationalError, match="user_names"):
        bad_view.execute("ALTER TABLE users_new RENAME TO users")
    bad_view.execute("ROLLBACK")
    bad_view.execute("PRAGMA foreign_keys = ON")
    bad_view.close()

    # Fix: disable foreign_keys BEFORE BEGIN, drop dependent views before DROP/RENAME, then recreate
    good = setup_cascade_db("rebuild_good.db")
    good.execute("PRAGMA foreign_keys = OFF")
    try:
        good.execute("BEGIN IMMEDIATE")
        view_sql = good.execute(
            "SELECT sql FROM sqlite_schema WHERE type = 'view' AND name = 'user_names'"
        ).fetchone()[0]
        good.execute("DROP VIEW user_names")
        good.execute("CREATE TABLE users_new (id INTEGER PRIMARY KEY, name TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1) STRICT")
        good.execute("INSERT INTO users_new (id, name) SELECT id, name FROM users")
        good.execute("DROP TABLE users")
        good.execute("ALTER TABLE users_new RENAME TO users")
        good.execute(view_sql)
        assert good.execute("PRAGMA foreign_key_check").fetchall() == []
        good.execute("COMMIT")
    except Exception:
        good.execute("ROLLBACK")
        raise
    finally:
        good.execute("PRAGMA foreign_keys = ON")

    assert good.execute("SELECT COUNT(*) FROM sessions").fetchone()[0] == 1
    assert good.execute("SELECT id, name FROM user_names").fetchall() == [(1, "Ada")]
    good.close()
```

Expect all four tests to pass. For production deployments, also verify checkpoint behavior, backup procedures (`VACUUM INTO`), and process-level concurrency under the target OS filesystem.
