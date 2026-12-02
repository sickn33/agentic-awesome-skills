# Read-Only iCalendar (`.ics`) Recurrence Audit Harness

This self-contained Python `pytest` module expands and audits `.ics` files using maintained RFC 5545 libraries (`icalendar==7.3.2` and `recurring-ical-events==3.8.2`, with `python-dateutil==2.9.0.post0` and `tzdata==2026.6`) — with **no custom `RRULE` or MIME parser**.

## Run the test (pinned tested dependencies)

Tested on Python 3.12.10 with `icalendar==7.3.2`, `recurring-ical-events==3.8.2`, `python-dateutil==2.9.0.post0`, `tzdata==2026.6`, `pytest==9.1.1`. Pin every tested dependency in the reference setup command (no unpinned resolution):

```bash
pip install icalendar==7.3.2 recurring-ical-events==3.8.2 python-dateutil==2.9.0.post0 tzdata==2026.6 pytest==9.1.1
pytest -W error -v test_icalendar_recurrence.py
```

### Extracting and saving the runnable Markdown code blocks

The runnable `pytest` module is a fenced `python` block inside this Markdown, not a separate repository file. `bash` blocks are setup; `text` blocks are illustrative. **No separate `extract_blocks.py` helper file is required**; the extractor below is a self-contained inline `python3` read on stdin (no unpublished local helper, no sibling reference, no network).

```bash
HEAD=<full-40-char-commit-sha>
PATH_IN_REPO=skills/icalendar-recurrence-audit/references/icalendar-recurrence-harness.md
git show "$HEAD:$PATH_IN_REPO" > reference.md            # bash/git-bash; PowerShell 5.1: git show "$HEAD`:$PATH_IN_REPO" | Out-File -Encoding utf8 reference.md
mkdir -p out
python3 - reference.md out python <<'PY'
import pathlib, re, sys
md = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
lang = sys.argv[3]; ext = {"javascript": "mjs", "python": "py", "bash": "sh"}.get(lang, "txt")
blocks = re.findall(r"(?ms)^```" + re.escape(lang) + r"[ \t]*\n(.*?)^```[ \t]*$", md)
for i, body in enumerate(blocks, 1):
    (out / f"block{i}.{ext}").write_bytes(body.encode("utf-8"))
    print(out / f"block{i}.{ext}", len(body.encode("utf-8")))
PY
cp out/block1.py test_icalendar_recurrence.py   # block1 = first python block = runnable test module
sha256sum out/block1.py                         # confirm byte-for-byte reproduction (SHA-256)
pytest -W error -v test_icalendar_recurrence.py
```

Writes UTF-8 with `\n`, preserving block bytes. On Windows PowerShell 7, use a `@" ... "@` heredoc piped to `python3 -`, or run the identical extractor saved once as `extract_blocks.py`. This inline form does not depend on any unpublished local `extract_blocks.py`. 

### Window overlap semantics (precise, pinned recurring-ical-events==3.8.2)

- `window_start` and `window_end` must both be `datetime` with `window_start < window_end`, sharing timezone awareness (both aware or both naive; mixed aware + naive returns a structured `TIMEZONE_MISMATCH` error rather than an unhandled `TypeError`). Two aware bounds may use different timezones.
- `recurring_ical_events.of(cal, skip_bad_series=False).paginate(earliest_end=window_start, latest_start=window_end)` inspects occurrences **overlapping the window in chronological order** (for non-empty occurrences: `occurrence_end > window_start` and `occurrence_start <= window_end`).
- Boundary behavior under pinned `recurring-ical-events==3.8.2`: an occurrence ending exactly at `window_start` is excluded; an occurrence starting at `window_start` or spanning either edge is included; an occurrence **starting exactly at `window_end` is emitted** (library cuts off strictly after `start > window_end`). Callers requiring strict half-open `[window_start, window_end)` on start should post-filter `occurrence_start < window_end`.
- `max_occurrences` counts **all inspected occurrences (active + cancelled)**; cancelled occurrences do not bypass the ceiling.

### Output limits vs hard CPU/memory limits

- `max_occurrences` is an **output/inspection limit** (`truncated=True` when more occurrences exist); it is **not** a hard CPU, memory, or wall-clock limit. Pathological `RRULE`/`RDATE`/`EXDATE` series or large `VTIMEZONE` graphs can still consume CPU/memory.
- This skill is **read-only and offline; it is not a sandbox**. For **unusually expensive or untrusted calendars, wrap execution in an external timeout** (e.g., `timeout`, subprocess kill, `asyncio.wait_for`, or `RLIMIT_CPU`/`RLIMIT_AS`) plus input size caps.

```python
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

import icalendar
import pytest
import recurring_ical_events


@dataclass
class OccurrenceRecord:
    uid: str
    summary: str
    kind: str  # "timed_tz" | "floating_local" | "all_day"
    status: str | None
    local_iso: str
    utc_iso: str | None
    tzid: str | None


@dataclass
class RecurrenceAuditReport:
    library_versions: dict[str, str]
    active_occurrences: list[OccurrenceRecord] = field(default_factory=list)
    cancelled_occurrences: list[OccurrenceRecord] = field(default_factory=list)
    floating_count: int = 0
    all_day_count: int = 0
    inspected_occurrences: int = 0  # total active + cancelled occurrences inspected, bounded by max_occurrences
    truncated: bool = False
    warnings: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    structured_errors: list[dict] = field(default_factory=list)


def _format_utc(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def _add_error(report: RecurrenceAuditReport, code: str, message: str, **details: Any) -> None:
    """Append both a human-readable string and a machine-readable structured error."""
    report.errors.append(message)
    report.structured_errors.append({"code": code, "message": message, **details})


def _is_aware(dt: datetime) -> bool:
    return dt.tzinfo is not None and dt.utcoffset() is not None


def audit_ics_recurrences(
    ics_text: str | bytes,
    window_start: datetime,
    window_end: datetime,
    *,
    max_occurrences: int = 100,
) -> RecurrenceAuditReport:
    report = RecurrenceAuditReport(
        library_versions={
            "icalendar": getattr(icalendar, "__version__", "unknown"),
        }
    )

    # ---- Structured input validation (BEFORE any parsing/expansion) ----
    # Window bounds must be real datetimes (not date, not str, not None); a
    # `datetime` is checked explicitly because it subclasses `date`.
    if not isinstance(window_start, datetime):
        _add_error(
            report, "INVALID_WINDOW_TYPE",
            f"Invalid window_start type {type(window_start).__name__!r}; expected datetime",
            parameter="window_start", value=repr(window_start),
        )
        return report
    if not isinstance(window_end, datetime):
        _add_error(
            report, "INVALID_WINDOW_TYPE",
            f"Invalid window_end type {type(window_end).__name__!r}; expected datetime",
            parameter="window_end", value=repr(window_end),
        )
        return report

    # Timezone compatibility: both bounds must share timezone awareness.
    # Mixed timezone-aware + timezone-naive bounds would otherwise raise an
    # unhandled TypeError on comparison; return a structured error instead.
    if _is_aware(window_start) != _is_aware(window_end):
        _add_error(
            report, "TIMEZONE_MISMATCH",
            "Invalid expansion window: mixed timezone-aware and timezone-naive window bounds; "
            "window_start and window_end must both be timezone-aware or both timezone-naive "
            f"(window_start tzinfo={window_start.tzinfo!r}, window_end tzinfo={window_end.tzinfo!r})",
            window_start=window_start.isoformat(), window_end=window_end.isoformat(),
        )
        return report

    # Positive integer limit: reject bool, non-int, zero, negative.
    if isinstance(max_occurrences, bool) or not isinstance(max_occurrences, int) or max_occurrences < 1:
        _add_error(
            report, "INVALID_MAX_OCCURRENCES",
            f"Invalid max_occurrences ({max_occurrences!r}); expected positive integer",
            parameter="max_occurrences", value=repr(max_occurrences),
        )
        return report

    # Window ordering (safe now that awareness matches).
    if window_start >= window_end:
        _add_error(
            report, "INVALID_WINDOW",
            f"Invalid expansion window: start ({window_start}) >= end ({window_end})",
            window_start=window_start.isoformat(), window_end=window_end.isoformat(),
        )
        return report

    try:
        cal = icalendar.Calendar.from_ical(ics_text)
    except Exception as exc:
        _add_error(report, "PARSE_ERROR", f"Failed to parse VCALENDAR: {exc}", exception=type(exc).__name__)
        return report

    if not any(comp.name == "VEVENT" for comp in cal.walk()):
        report.warnings.append("No VEVENT components present in VCALENDAR")

    try:
        query = recurring_ical_events.of(cal, skip_bad_series=False)
        pages = query.paginate(
            page_size=min(max_occurrences + 1, 100),
            earliest_end=window_start,
            latest_start=window_end,
        )

        def _iter_components():
            for page in pages:
                for comp in page:
                    yield comp

        # TOTAL inspected-occurrence ceiling covering BOTH active and cancelled
        # occurrences. `max_occurrences` bounds len(active) + len(cancelled);
        # inspect at most `max_occurrences` components; a further component
        # marks `truncated`. Cancelled occurrences are NOT appended before the
        # ceiling check (finding: cancelled previously bypassed max_occurrences).
        inspected = 0
        for comp in _iter_components():
            if inspected >= max_occurrences:
                report.truncated = True
                break

            dt_val = comp.decoded("DTSTART")
            uid = str(comp.get("UID", ""))
            summary = str(comp.get("SUMMARY", ""))
            status_raw = comp.get("STATUS")
            status = str(status_raw).upper() if status_raw is not None else None

            if isinstance(dt_val, datetime):
                if dt_val.tzinfo is None:
                    kind = "floating_local"
                    local_iso = dt_val.isoformat()
                    utc_iso = None
                    tzid = None
                else:
                    kind = "timed_tz"
                    local_iso = dt_val.isoformat()
                    utc_iso = _format_utc(dt_val)
                    tzid = getattr(dt_val.tzinfo, "key", None) or str(dt_val.tzinfo)
            elif isinstance(dt_val, date):
                kind = "all_day"
                local_iso = dt_val.isoformat()
                utc_iso = None
                tzid = None
            else:
                _add_error(
                    report, "UNSUPPORTED_OCCURRENCE",
                    f"Unsupported DTSTART decoded type for UID={uid!r}: {type(dt_val).__name__}",
                    uid=uid, decoded_type=type(dt_val).__name__,
                )
                continue

            rec = OccurrenceRecord(
                uid=uid,
                summary=summary,
                kind=kind,
                status=status,
                local_iso=local_iso,
                utc_iso=utc_iso,
                tzid=tzid,
            )
            inspected += 1
            report.inspected_occurrences = inspected

            if kind == "floating_local":
                report.floating_count += 1
            elif kind == "all_day":
                report.all_day_count += 1

            if status == "CANCELLED":
                report.cancelled_occurrences.append(rec)
            else:
                report.active_occurrences.append(rec)
    except Exception as exc:
        _add_error(report, "EXPANSION_ERROR", f"Recurrence expansion error: {type(exc).__name__}: {exc}", exception=type(exc).__name__)
        return report

    if report.floating_count > 0:
        report.warnings.append(
            f"Found {report.floating_count} floating local datetime occurrence(s) without TZID or UTC Z suffix"
        )
    return report


def test_dst_spring_forward_rrule_rdate_exdate_override_and_cancellation():
    ics = """BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Test//RecurrenceAudit//EN
BEGIN:VEVENT
UID:standup-ny
DTSTAMP:20260301T000000Z
DTSTART;TZID=America/New_York:20260306T090000
DURATION:PT30M
RRULE:FREQ=DAILY;COUNT=4
EXDATE;TZID=America/New_York:20260307T090000
RDATE;TZID=America/New_York:20260311T090000
SUMMARY:Daily Standup
END:VEVENT
BEGIN:VEVENT
UID:standup-ny
DTSTAMP:20260301T000000Z
RECURRENCE-ID;TZID=America/New_York:20260308T090000
DTSTART;TZID=America/New_York:20260308T103000
DURATION:PT30M
SUMMARY:Standup Shifted (DST Morning)
END:VEVENT
BEGIN:VEVENT
UID:standup-ny
DTSTAMP:20260301T000000Z
RECURRENCE-ID;TZID=America/New_York:20260309T090000
DTSTART;TZID=America/New_York:20260309T090000
DURATION:PT30M
STATUS:CANCELLED
SUMMARY:Standup Cancelled
END:VEVENT
END:VCALENDAR
"""
    report = audit_ics_recurrences(
        ics,
        datetime(2026, 3, 6, 0, 0, tzinfo=timezone.utc),
        datetime(2026, 3, 13, 0, 0, tzinfo=timezone.utc),
    )

    assert report.errors == []
    assert report.truncated is False

    # 2026-03-07 excluded by EXDATE; 2026-03-09 moved to cancelled_occurrences;
    # 2026-03-08 shifted by RECURRENCE-ID to 10:30 EDT (14:30Z); 2026-03-11 added by RDATE at 09:00 EDT (13:00Z).
    assert [(o.local_iso, o.utc_iso, o.summary) for o in report.active_occurrences] == [
        ("2026-03-06T09:00:00-05:00", "2026-03-06T14:00:00Z", "Daily Standup"),
        ("2026-03-08T10:30:00-04:00", "2026-03-08T14:30:00Z", "Standup Shifted (DST Morning)"),
        ("2026-03-11T09:00:00-04:00", "2026-03-11T13:00:00Z", "Daily Standup"),
    ]
    assert [(o.local_iso, o.utc_iso, o.status) for o in report.cancelled_occurrences] == [
        ("2026-03-09T09:00:00-04:00", "2026-03-09T13:00:00Z", "CANCELLED"),
    ]


def test_dst_fall_back_preserves_local_time_and_shifts_utc():
    ics = """BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Test//RecurrenceAudit//EN
BEGIN:VEVENT
UID:fallback-ny
DTSTAMP:20261001T000000Z
DTSTART;TZID=America/New_York:20261031T090000
DURATION:PT1H
RRULE:FREQ=DAILY;COUNT=3
SUMMARY:Morning Sync
END:VEVENT
END:VCALENDAR
"""
    report = audit_ics_recurrences(
        ics,
        datetime(2026, 10, 31, 0, 0, tzinfo=timezone.utc),
        datetime(2026, 11, 3, 23, 59, tzinfo=timezone.utc),
    )

    assert report.errors == []
    assert [(o.local_iso, o.utc_iso) for o in report.active_occurrences] == [
        ("2026-10-31T09:00:00-04:00", "2026-10-31T13:00:00Z"),
        ("2026-11-01T09:00:00-05:00", "2026-11-01T14:00:00Z"),
        ("2026-11-02T09:00:00-05:00", "2026-11-02T14:00:00Z"),
    ]


def test_floating_times_and_all_day_events():
    ics = """BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Test//RecurrenceAudit//EN
BEGIN:VEVENT
UID:floating-reminder
DTSTAMP:20260301T000000Z
DTSTART:20260501T083000
DURATION:PT15M
RRULE:FREQ=DAILY;COUNT=2
SUMMARY:Floating Alarm
END:VEVENT
BEGIN:VEVENT
UID:all-day-holiday
DTSTAMP:20260301T000000Z
DTSTART;VALUE=DATE:20260502
DURATION:P1D
SUMMARY:Company Holiday
END:VEVENT
END:VCALENDAR
"""
    report = audit_ics_recurrences(
        ics,
        datetime(2026, 5, 1, 0, 0, tzinfo=timezone.utc),
        datetime(2026, 5, 4, 0, 0, tzinfo=timezone.utc),
    )

    assert report.errors == []
    assert report.floating_count == 2
    assert report.all_day_count == 1
    assert any("floating local datetime" in w for w in report.warnings)
    assert [(o.kind, o.local_iso, o.utc_iso) for o in report.active_occurrences] == [
        ("floating_local", "2026-05-01T08:30:00", None),
        ("all_day", "2026-05-02", None),
        ("floating_local", "2026-05-02T08:30:00", None),
    ]


def test_unbounded_rrule_is_capped_by_window_and_max_occurrences():
    ics = """BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Test//RecurrenceAudit//EN
BEGIN:VEVENT
UID:unbounded-minutely
DTSTAMP:20260101T000000Z
DTSTART;TZID=UTC:20260101T100000Z
DURATION:PT1M
RRULE:FREQ=MINUTELY
SUMMARY:Infinite Minutely
END:VEVENT
END:VCALENDAR
"""
    # A 10-year window holds >5.2M theoretical occurrences; lazy paginate stops after collecting 5 active items
    report = audit_ics_recurrences(
        ics,
        datetime(2026, 1, 1, 0, 0, tzinfo=timezone.utc),
        datetime(2036, 1, 1, 0, 0, tzinfo=timezone.utc),
        max_occurrences=5,
    )

    assert report.errors == []
    assert report.truncated is True
    assert len(report.active_occurrences) == 5


def test_malformed_ics_invalid_window_and_readonly_file_preservation(tmp_path: Path):
    ics_file = tmp_path / "broken.ics"
    raw_content = (
        "BEGIN:VCALENDAR\n"
        "VERSION:2.0\n"
        "PRODID:-//Test//Broken//EN\n"
        "BEGIN:VEVENT\n"
        "UID:missing-dtstart\n"
        "DTSTAMP:20260101T000000Z\n"
        "SUMMARY:No DTSTART\n"
        "END:VEVENT\n"
        "END:VCALENDAR\n"
    )
    ics_file.write_text(raw_content, encoding="utf-8")
    before_bytes = ics_file.read_bytes()

    bad_event_rep = audit_ics_recurrences(
        ics_file.read_bytes(),
        datetime(2026, 1, 1, 0, 0, tzinfo=timezone.utc),
        datetime(2026, 1, 5, 0, 0, tzinfo=timezone.utc),
    )
    assert len(bad_event_rep.errors) == 1
    assert "Recurrence expansion error" in bad_event_rep.errors[0]
    assert ics_file.read_bytes() == before_bytes

    bad_cal_rep = audit_ics_recurrences(
        "NOT A VALID VCALENDAR FILE",
        datetime(2026, 1, 1, 0, 0, tzinfo=timezone.utc),
        datetime(2026, 1, 5, 0, 0, tzinfo=timezone.utc),
    )
    assert any("Failed to parse VCALENDAR" in e for e in bad_cal_rep.errors)

    bad_win_rep = audit_ics_recurrences(
        raw_content,
        datetime(2026, 1, 5, 0, 0, tzinfo=timezone.utc),
        datetime(2026, 1, 1, 0, 0, tzinfo=timezone.utc),
    )
    assert any("Invalid expansion window" in e for e in bad_win_rep.errors)


def test_cancelled_occurrences_count_toward_total_inspected_ceiling():
    # Finding B1: cancelled occurrences must NOT bypass max_occurrences.
    # 10 cancelled components + max_occurrences=5 -> total inspected <= 5.
    events = []
    for day in range(1, 11):
        events.append(
            "BEGIN:VEVENT\n"
            "UID:cxl\n"
            "DTSTAMP:20260101T000000Z\n"
            f"RECURRENCE-ID:202601{day:02d}T100000Z\n"
            f"DTSTART:202601{day:02d}T100000Z\n"
            "STATUS:CANCELLED\n"
            f"SUMMARY:Cancelled {day}\n"
            "END:VEVENT"
        )
    ics = "BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Test//Cancelled//EN\n" + "\n".join(events) + "\nEND:VCALENDAR\n"

    report = audit_ics_recurrences(
        ics,
        datetime(2026, 1, 1, 0, 0, tzinfo=timezone.utc),
        datetime(2026, 2, 1, 0, 0, tzinfo=timezone.utc),
        max_occurrences=5,
    )

    assert report.errors == []
    assert len(report.active_occurrences) + len(report.cancelled_occurrences) == 5
    assert report.inspected_occurrences == 5
    assert len(report.cancelled_occurrences) == 5
    assert report.truncated is True


def test_cancelled_recurring_series_regression():
    # Cancelled recurring-series regression: RRULE daily series + cancelled
    # RECURRENCE-ID overrides; total inspected (active + cancelled) is capped.
    ics = """BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Test//CancelledSeries//EN
BEGIN:VEVENT
UID:rec
DTSTAMP:20260101T000000Z
DTSTART:20260101T100000Z
DURATION:PT30M
RRULE:FREQ=DAILY;COUNT=10
SUMMARY:Daily
END:VEVENT
"""
    for day in range(2, 11):
        ics += (
            "BEGIN:VEVENT\n"
            "UID:rec\n"
            "DTSTAMP:20260101T000000Z\n"
            f"RECURRENCE-ID:202601{day:02d}T100000Z\n"
            f"DTSTART:202601{day:02d}T100000Z\n"
            "DURATION:PT30M\n"
            "STATUS:CANCELLED\n"
            f"SUMMARY:Daily cancelled {day}\n"
            "END:VEVENT\n"
        )
    ics += "END:VCALENDAR\n"

    report = audit_ics_recurrences(
        ics,
        datetime(2026, 1, 1, 0, 0, tzinfo=timezone.utc),
        datetime(2026, 2, 1, 0, 0, tzinfo=timezone.utc),
        max_occurrences=5,
    )

    assert report.errors == []
    assert len(report.active_occurrences) + len(report.cancelled_occurrences) == 5
    assert report.inspected_occurrences == 5
    assert report.truncated is True
    # active series occurrence is emitted first chronologically; cancellations are retained, not dropped silently
    assert [o.local_iso for o in report.active_occurrences] == ["2026-01-01T10:00:00+00:00"]
    assert len(report.cancelled_occurrences) == 4


def test_mixed_timezone_aware_and_naive_window_bounds_return_structured_error():
    # Finding B2: mixed aware + naive window bounds must NOT raise unhandled TypeError.
    ics = (
        "BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Test//Tz//EN\n"
        "BEGIN:VEVENT\nUID:a\nDTSTAMP:20260101T000000Z\nDTSTART:20260306T100000Z\nDURATION:PT30M\nEND:VEVENT\nEND:VCALENDAR\n"
    )
    report = audit_ics_recurrences(
        ics,
        datetime(2026, 3, 6, 0, 0),  # naive
        datetime(2026, 3, 7, 0, 0, tzinfo=timezone.utc),  # aware
    )
    assert report.errors  # structured, not raised
    assert any(e["code"] == "TIMEZONE_MISMATCH" for e in report.structured_errors)
    assert report.active_occurrences == [] and report.cancelled_occurrences == []

    # reverse order (aware start, naive end) also structured
    report2 = audit_ics_recurrences(
        ics,
        datetime(2026, 3, 6, 0, 0, tzinfo=timezone.utc),
        datetime(2026, 3, 7, 0, 0),
    )
    assert any(e["code"] == "TIMEZONE_MISMATCH" for e in report2.structured_errors)

    # both naive is fine (no TypeError)
    ok = audit_ics_recurrences(ics, datetime(2026, 3, 6, 0, 0), datetime(2026, 3, 7, 0, 0))
    assert ok.errors == []


def test_invalid_window_types_and_positive_integer_limits_return_structured_errors():
    ics = "BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Test//T//EN\nEND:VCALENDAR\n"
    ws = datetime(2026, 3, 6, 0, 0, tzinfo=timezone.utc)
    we = datetime(2026, 3, 7, 0, 0, tzinfo=timezone.utc)

    # window type validation
    for bad_ws, bad_we in [
        ("2026-03-06", we),          # str
        (date(2026, 3, 6), we),      # date, not datetime
        (None, we),
        (ws, 12345),
        (ws, "2026-03-07"),
    ]:
        rep = audit_ics_recurrences(ics, bad_ws, bad_we)  # type: ignore[arg-type]
        assert rep.errors and any(e["code"] == "INVALID_WINDOW_TYPE" for e in rep.structured_errors), (bad_ws, bad_we)
        assert rep.active_occurrences == []

    # positive integer limit validation: reject bool, non-int, zero, negative
    for bad_max in [0, -1, -100, 1.5, 0.0, "5", None, True, False]:
        rep = audit_ics_recurrences(ics, ws, we, max_occurrences=bad_max)  # type: ignore[arg-type]
        assert rep.errors and any(e["code"] == "INVALID_MAX_OCCURRENCES" for e in rep.structured_errors), bad_max
        assert rep.active_occurrences == [] and rep.cancelled_occurrences == []

    # valid positive integer still works
    ok = audit_ics_recurrences(ics, ws, we, max_occurrences=1)
    assert ok.errors == []
```
