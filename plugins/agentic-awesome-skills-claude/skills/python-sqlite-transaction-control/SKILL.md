---
name: python-sqlite-transaction-control
description: Fix partial SQLite writes in Python after an error. Trace sqlite3 autocommit and executescript boundaries, then verify rollback from a separate connection.
category: database
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [python, sqlite, sqlite3, transactions, rollback]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/171a5ce2a2ec2735e88191933182902bf31367bd/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3071. Code and third-party material have separate terms."
---

# Python sqlite3 transaction control

Trace a unit of work from its first SQL statement through commit or rollback. The Python driver's transaction mode and the SQL's own boundaries determine what persists when a later statement fails.

## When to Use

- A Python SQLite import or migration reports an error and still leaves some records changed.
- `Connection.executescript()` runs inside a caller-managed transaction or `with connection:` block.
- A Python upgrade, connection factory change, or driver swap changes how tests and production open transactions.

## Prerequisites

Identify the CPython and linked SQLite versions, the connection factory, the `autocommit` mode, and all calls that can open, commit, or roll back a transaction. Use a disposable file-backed SQLite database for persistence tests. The `autocommit` connection parameter requires Python 3.12 or later.

When upgrading to [Python 3.15](https://docs.python.org/3.15/library/sqlite3.html#sqlite3.connect), check wrappers that forward positional arguments to `sqlite3.connect()`. Only `database` can still be positional. For example, change `connect(path, 10.0)` to `connect(path, timeout=10.0)`. Preserve the existing transaction mode when converting arguments.

## 1. Trace what commits the work

- Map each logical unit of work to an actual connection, including helper and retry paths. `with connection:` handles commit or rollback when applicable. Its entry does not itself begin a transaction, and its exit does not close the connection.
- In `LEGACY_TRANSACTION_CONTROL`, check `isolation_level`, any explicit SQL transaction commands, and `executescript()`. A pending transaction is committed before that method runs a script in legacy mode. SQLite can then persist successful script statements before a later failure when the script supplies no new transaction boundary.
- Distinguish `Connection.autocommit` from the current low-level SQLite state exposed by `Connection.in_transaction`. Choose the driver mode explicitly for code that depends on it.

## 2. Keep related writes in one unit

- For driver-managed transactions on Python 3.12 or later, configure `autocommit=False` and group parameterized `execute()` and `executemany()` calls on one connection. Let exceptions reach the rollback boundary. Return or retry only after rollback has finished.
- When a reviewed script owns `BEGIN` and `COMMIT`, use `autocommit=True` with an idle connection dedicated to the operation. Check `in_transaction` before entering the script's error handler. If a caller transaction is already open, stop and leave it to its owner. After a script failure, roll back only the transaction the script started. If that transaction is still open, issue SQL `ROLLBACK` on the same connection, then propagate the error. Python's `Connection.rollback()` and the connection context manager have no effect in this mode. Audit the script's transaction statements. Pass untrusted values through separate parameterized statements.
- Configure transaction-sensitive connection settings at the appropriate boundary. For example, SQLite must enable or disable `foreign_keys` outside an open transaction. Toggling the Python driver's `autocommit` can itself affect transaction state.

## 3. Verify persistence after failure

- Inject a failure after an initial valid write. Reopen the database with an independent connection and assert the complete expected state, including records written before the failing helper.
- Exercise the successful path and a retry against the expected initial state. Compare complete values and schema changes when they are part of the same unit.
- Document version, driver mode, error, observed rows, and transaction ownership. Include savepoint behavior separately when callers can nest the operation.

## Example

Run the [partial write and rollback fixture](references/check-what-survives-a-failed-import.md) to verify actual committed rows from a separate connection and check SQL `ROLLBACK` for a script-owned transaction and preservation of caller-owned work.

## Limitations

- The reference covers driver-managed and script-owned transactions in the CPython `sqlite3` module with a unique constraint failure and one local writer. Check SQLAlchemy, other drivers, nested savepoints, concurrent writes, and DDL behavior in their actual environments.
- Projects on Python 3.11 or earlier use the legacy connection interface. Test changes on every supported runtime before replacing transaction handling.

## Safety and Side Effects

Use synthetic rows or an authorized copy for failure injection. The fixture creates a temporary SQLite file under its working directory and closes each connection before cleanup. Applying a transaction change to real data requires the project's approved migration and rollback process.

## Related Skills and Documentation

- [CPython sqlite3 transaction control](https://docs.python.org/3.14/library/sqlite3.html#transaction-control)
- [SQLite transaction semantics](https://www.sqlite.org/lang_transaction.html)
- [SQLite Development](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/sqlite-development/SKILL.md)
