# Verify Running Totals With Tied Events

Save the Python block as `verify_running_totals.py` in a disposable folder. Run both modes with a Python runtime that bundles SQLite with window-function support.

```console
python verify_running_totals.py implicit
python verify_running_totals.py explicit
```

Both modes run on the same input with two account partitions. The January 1 events contribute to the opening balance and are filtered out of the displayed rows. January 2 has tied event dates in both accounts.

```python
import argparse
import sqlite3
import sys
from contextlib import closing


EVENTS = [
    ("A", 10, "2026-01-01", 100),
    ("A", 20, "2026-01-02", -15),
    ("A", 30, "2026-01-02", 25),
    ("A", 40, "2026-01-03", -10),
    ("B", 1, "2026-01-01", 40),
    ("B", 10, "2026-01-02", -5),
    ("B", 20, "2026-01-02", 1),
]
CUTOFF = "2026-01-02"
ROW_TOTALS = [
    ("A", 20, 85), ("A", 30, 110), ("A", 40, 100),
    ("B", 10, 35), ("B", 20, 36),
]
GROUP_TOTALS = [
    ("A", 20, 110), ("A", 30, 110), ("A", 40, 100),
    ("B", 10, 36), ("B", 20, 36),
]
WINDOWS = {
    "implicit": "PARTITION BY account ORDER BY occurred_on",
    "explicit": (
        "PARTITION BY account ORDER BY occurred_on, event_id "
        "ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW"
    ),
    "group": (
        "PARTITION BY account ORDER BY occurred_on "
        "RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW"
    ),
}


def report(events, mode):
    with closing(sqlite3.connect(":memory:")) as connection:
        connection.execute("""
            CREATE TABLE events (
                account TEXT NOT NULL,
                event_id INTEGER NOT NULL,
                occurred_on TEXT NOT NULL,
                delta INTEGER NOT NULL,
                PRIMARY KEY (account, event_id)
            )
        """)
        connection.executemany("INSERT INTO events VALUES (?, ?, ?, ?)", events)
        window = WINDOWS[mode]
        return connection.execute(f"""
            WITH accumulated AS (
                SELECT account, event_id, occurred_on,
                       SUM(delta) OVER ({window}) AS balance
                FROM events
            )
            SELECT account, event_id, balance
            FROM accumulated
            WHERE occurred_on >= ?
            ORDER BY account, occurred_on, event_id
        """, (CUTOFF,)).fetchall()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("implicit", "explicit"))
    mode = parser.parse_args().mode
    print(f"Python {sys.version.split()[0]}; SQLite {sqlite3.sqlite_version}")
    observed = report(EVENTS, mode)
    print(f"{mode}: {observed}")
    if mode == "implicit":
        assert observed == GROUP_TOTALS
        assert observed == ROW_TOTALS, "The first event in each tie includes a later row"
    else:
        assert observed == ROW_TOTALS
        assert report(reversed(EVENTS), mode) == ROW_TOTALS
        assert report(EVENTS, "group") == GROUP_TOTALS
        print("Verified event order, opening history, independent partitions, and group totals")


if __name__ == "__main__":
    main()
```

The implicit baseline should exit 1. The first A event on January 2 displays 110 in place of 85, and the first B event displays 36 in place of 35. The corrected query should exit 0 and return the expected balances in both insertion orders. Its explicit group contract is a separate passing control. The query selects its frame from a fixed dictionary and binds the report cutoff as a value.
