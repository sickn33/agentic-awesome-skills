# Duplicate-order walkthrough

This is an illustrative use of Light RSI on a CSV order importer. No command
output or pass count below is a measured result of this skill.

## The failure to catch

An importer passes a test that loads two orders into an empty database. The
second run of the same file inserts those orders again. The implementer's test
never exercises the second run, and their summary says the empty-database case
passed. A reviewer who receives that summary can repeat the same incomplete
check.

The project has a command that imports a CSV into a selected test database. It
also has a way to read order IDs and amounts from that database. Those are the
raw surfaces the evaluator needs. The example does not assume a language,
database library or implementation.

## Ask for the project loop

```text
Set up Light RSI for this CSV order importer. Use only a disposable test
database. The done criteria are: one file with synthetic orders 1001 and 1002
creates exactly those two rows; importing the same file again leaves exactly
those two rows with the same IDs and amounts; importing a file with a new order
adds one row. Concurrency and correcting an existing order are non-goals.
Use a fresh evaluator for the replay check.
```

After the user authorizes the project files, setup creates `.light-rsi/` and
the instruction pointer described in the protocol. The resulting goal is short
and testable:

```text
- Status: active
- Objective: Import each order once when the same CSV is applied again.
- Done criteria:
  1. Importing a fixture with orders 1001 and 1002 into an empty test database
     yields exactly two rows with those IDs and their original amounts.
  2. Importing that fixture again into the same database still yields exactly
     those two rows with unchanged IDs and amounts.
  3. Importing a fixture with only new order 1003 adds one row and preserves
     the existing two rows.
- Constraints: Use disposable test data and databases only.
- Non-goals: Concurrent imports and editing an existing order.
```

The fixture file, import command and query command are project artifacts. Their
paths belong in the project's run record. The goal does not contain the
implementer's proposed fix.

## First evaluation

The implementer changes the importer and runs the first criterion. Their
summary says it passed. That summary is not part of the evaluator brief.

The main agent starts a fresh session, gives it the evaluator prompt and sends
only the goal, fixture paths, disposable database path and approved import and
query commands. An illustrative brief is:

```text
Goal: /work/orders/.light-rsi/goal.md
Constraints: use the disposable database at /tmp/orders-review.db; reset only
this fixture between independent runs.
Artifacts: /work/orders/importer and /work/orders/fixtures/two-orders.csv
Commands: the project import and row-query commands recorded in RUN-12.
Check all three criteria and return the evaluator report.
```

The evaluator runs the first import and observes exactly two rows with the
expected IDs and amounts. It runs the same command against the same database
and observes four rows, with IDs 1001 and 1002 appearing twice. It then checks
whether the third case was exercised and reports `not verified` when it was
not. Its verdict is `cannot stop` because criterion 2 failed.

The evidence names the command, CSV content or digest, query result and database
fixture identity. It does not say that the first test “looks right” or rely on
the implementer's explanation.

## Fix and fresh re-check

The main agent first reproduces the four-row result and checks the evaluator's
evidence. It changes the importer to prevent an existing order from being
inserted again, using the project's existing storage design, and adds a check
that performs the second import. It also exercises the new-order case so the
simple fix “ignore every import” cannot pass.

Those changes invalidate the earlier evaluation. A new fresh session receives
the same goal and updated artifacts and commands. It resets only its disposable
database and checks all three criteria. In this illustration, it observes two
rows after the first import, two after the second and three after the third,
with the original IDs and amounts unchanged. It reports `can stop` only if no
other blocker or required check remains unknown.

The main agent records the evaluator's evidence outside `.light-rsi/`, marks
the goal `done`, and reviews loop memory. A useful candidate from this example
is “test an operation twice against the same state when replay is part of the
contract.” It belongs in loop memory only after the project confirms the check
distinguished the failing and fixed behavior.

## What the walkthrough demonstrates

- The acceptance criteria describe observable behavior and include the failure
  the implementer's first test missed.
- The fresh reviewer receives the fixture and commands, not the implementer's
  confidence.
- A failed replay stops the loop even though the first import passed.
- A fix gets a new fresh review; the old passing result does not clear it.
- The example covers only the stated serial replay cases. It gives no evidence
  about concurrent imports or corrections, which remain explicit non-goals.
