# Select a calendar day by instant

Save as `verify_day.py` and run with DuckDB 2.0.1 in a scratch Python environment. The US Pacific reporting day is March 9, 2025. The rows mark the boundaries of the UTC day and the reporting day.

```python
import argparse
import json
from contextlib import closing

import duckdb


EVENTS = [
    (1, "2025-03-09 07:59:59+00"),
    (2, "2025-03-09 08:00:00+00"),
    (3, "2025-03-10 06:59:59+00"),
    (4, "2025-03-10 07:00:00+00"),
]

IMPLICIT = """
    SELECT id FROM events
    WHERE occurred >= DATE '2025-03-09' AND occurred < DATE '2025-03-10'
    ORDER BY id
"""

BOUNDS = """
    SELECT timezone('America/Los_Angeles', CAST(? AS DATE)::TIMESTAMP) AS start_at,
           timezone('America/Los_Angeles', (CAST(? AS DATE) + 1)::TIMESTAMP) AS end_at
"""


def verify(implicit):
    results = {}
    for zone in ("UTC", "America/Los_Angeles"):
        with closing(duckdb.connect(":memory:")) as db:
            db.execute("SET autoinstall_known_extensions = false")
            db.execute("SET autoload_known_extensions = false")
            db.execute("LOAD icu")
            db.execute("SET TimeZone = ?", [zone])
            db.execute("CREATE TABLE events (id INTEGER, occurred TIMESTAMPTZ)")
            db.executemany("INSERT INTO events VALUES (?, ?::TIMESTAMPTZ)", EVENTS)
            day = "2025-03-09"
            duration = db.execute(
                f"SELECT (epoch(end_at) - epoch(start_at)) / 3600 FROM ({BOUNDS})", [day, day],
            ).fetchone()[0]
            query = IMPLICIT if implicit else f"""
                SELECT events.id FROM events CROSS JOIN ({BOUNDS}) AS bounds
                WHERE occurred >= start_at AND occurred < end_at ORDER BY events.id
            """
            params = [] if implicit else [day, day]
            rows = db.execute(query, params).fetchall()
            results[zone] = {"ids": [row[0] for row in rows], "day_hours": duration}

    print(json.dumps({"duckdb": duckdb.__version__, "sessions": results}), flush=True)
    for result in results.values():
        assert result == {"ids": [2, 3], "day_hours": 23}, "report must use fixed calendar bounds"


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--implicit-date", action="store_true")
    options = parser.parse_args()
    verify(options.implicit_date)
```

```text
python verify_day.py --implicit-date
python verify_day.py
```

The first command deliberately applies implicit date promotion. The UTC session selects IDs 1 and 2 while the Pacific session selects 2 and 3. The explicit queries select 2 and 3 on both connections. The instant difference between the two named-zone midnights is 23 hours.

## Check a repeated midnight and a split date

Save this example as `verify_transition.py` with the same DuckDB 2.0.1 and local ICU support. Havana repeats the first hour of November 1, 2020. In St. John's on October 30, 1988, the local date starts briefly, rolls back to the previous date, then starts again.

```python
import argparse
import json
from contextlib import closing

import duckdb


CASES = (
    ("America/Havana", "2020-11-01", (
        "2020-11-01 03:59:59+00",
        "2020-11-01 04:30:00+00",
        "2020-11-01 05:30:00+00",
        "2020-11-02 05:00:00+00",
    ), [2, 3]),
    ("America/St_Johns", "1988-10-30", (
        "1988-10-30 01:30:30+00",
        "1988-10-30 01:31:30+00",
        "1988-10-30 03:30:00+00",
    ), [1, 3]),
)

parser = argparse.ArgumentParser()
parser.add_argument("mode", choices=("midnight-range", "local-date"))
args = parser.parse_args()
results = {}

with closing(duckdb.connect(":memory:")) as db:
    db.execute("SET autoinstall_known_extensions = false")
    db.execute("SET autoload_known_extensions = false")
    db.execute("LOAD icu")
    db.execute("CREATE TABLE events (id INTEGER, occurred TIMESTAMPTZ)")
    for zone, day, points, expected in CASES:
        db.execute("DELETE FROM events")
        db.executemany("INSERT INTO events VALUES (?, ?::TIMESTAMPTZ)", enumerate(points, 1))
        if args.mode == "midnight-range":
            rows = db.execute("""
                SELECT id FROM events
                WHERE occurred >= timezone(?, ?::DATE::TIMESTAMP)
                  AND occurred < timezone(?, (?::DATE + 1)::TIMESTAMP)
                ORDER BY id
            """, [zone, day, zone, day]).fetchall()
        else:
            rows = db.execute("""
                SELECT id FROM events
                WHERE CAST(timezone(?, occurred) AS DATE) = ?::DATE
                ORDER BY id
            """, [zone, day]).fetchall()
        results[zone] = {"selected": [row[0] for row in rows], "expected": expected}

print(json.dumps(results), flush=True)
assert all(case["selected"] == case["expected"] for case in results.values()), "Missing local-date members"
```

```text
python verify_transition.py midnight-range
python verify_transition.py local-date
```

`midnight-range` exits 1 after missing the first included instant in each zone. `local-date` exits 0 with IDs `[2, 3]` for Havana and `[1, 3]` for St. John's. The middle St. John's instant belongs to the previous date.
