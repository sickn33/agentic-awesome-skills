# Local NetCDF CF-Conventions Time Audit Harness

This self-contained Python `pytest` module creates and reads real `.nc` NetCDF4 files using `netCDF4==1.7.4`, `xarray==2026.9.0` (`CFDatetimeCoder(use_cftime=True)`), and `cftime==1.6.6` to verify CF reference units, `360_day` (including Feb 30), `noleap` vs. Gregorian behavior, `time_bnds` consistency, NetCDF round-trips, and explicit rejection of invalid units/calendars and lossy datetime coercions.

## Run the test (pinned tested dependencies)

Tested on Python `3.12.10` with `xarray==2026.9.0`, `cftime==1.6.6`, `netCDF4==1.7.4`, `scipy==1.18.1`, `numpy==2.5.3`, and `pytest==9.1.1`:

```bash
pip install xarray==2026.9.0 cftime==1.6.6 netCDF4==1.7.4 scipy==1.18.1 numpy==2.5.3 pytest==9.1.1
pytest -W error -v test_netcdf_cf_time.py
```

### Extracting and saving the runnable Markdown code block

No external `extract_blocks.py` helper is needed. Substitute the reviewed 40-char commit SHA into `COMMIT_SHA` (or use `"HEAD"` inside a checked-out worktree), save the committed Markdown byte-for-byte, and extract the first `python` fenced block with Python's standard library:

```bash
COMMIT_SHA="<full-40-char-commit-sha>"
PATH_IN_REPO="skills/netcdf-cf-time-audit/references/netcdf-cf-time-harness.md"
git show "${COMMIT_SHA}:${PATH_IN_REPO}" > reference.md
```

```bash
mkdir -p out
python3 - reference.md out python <<'PY'
import pathlib, re, sys
md = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8-sig")
out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
lang = sys.argv[3]; ext = {"javascript": "mjs", "python": "py", "bash": "sh"}.get(lang, "txt")
blocks = re.findall(r"(?ms)^```" + re.escape(lang) + r"[ \t]*\n(.*?)^```[ \t]*$", md)
for i, body in enumerate(blocks, 1):
    (out / f"block{i}.{ext}").write_bytes(body.encode("utf-8"))
    print(out / f"block{i}.{ext}", len(body.encode("utf-8")))
PY
cp out/block1.py test_netcdf_cf_time.py
sha256sum out/block1.py
```

## Runnable Python Harness and Tests

```python
from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
import re

import cftime
import netCDF4
import numpy as np
import pytest
import xarray as xr


SUPPORTED_CALENDARS = {"standard", "gregorian", "proleptic_gregorian", "360_day", "noleap", "365_day", "all_leap", "366_day"}
FIXED_UNIT_RE = re.compile(r"^(seconds|minutes|hours|days)\s+since\s+(.+)$", re.IGNORECASE)
NON_FIXED_UNIT_RE = re.compile(r"^(months|years)\s+since\s+(.+)$", re.IGNORECASE)


@dataclass(frozen=True)
class AuditFinding:
    code: str
    severity: str
    message: str


@dataclass
class CfTimeAuditReport:
    status: str  # "PASS" | "FAIL" | "INVALID_INPUT" | "UNSUPPORTED"
    calendar: str | None = None
    units: str | None = None
    is_monotonic: bool = False
    monotonic_direction: str | None = None
    decoded_tuples: list[tuple[int, int, int, int, int, int]] = field(default_factory=list)
    decoded_timestamps_us: list[tuple[int, int, int, int, int, int, int]] = field(default_factory=list)
    findings: list[AuditFinding] = field(default_factory=list)


def _cftime_tuple_us(t: Any) -> tuple[int, int, int, int, int, int, int]:
    return (int(t.year), int(t.month), int(t.day), int(t.hour), int(t.minute), int(t.second), int(getattr(t, "microsecond", 0)))


def audit_netcdf_cf_time(path: Path, *, time_var: str = "time", allow_decreasing: bool = False) -> CfTimeAuditReport:
    if not path.is_file():
        return CfTimeAuditReport(status="INVALID_INPUT", findings=[AuditFinding("FILE_NOT_FOUND", "ERROR", f"Missing file: {path}")])

    bounds_vals: np.ndarray | None = None
    missing_bounds_var = False
    try:
        with netCDF4.Dataset(path, mode="r") as nc:
            if time_var not in nc.variables:
                return CfTimeAuditReport(
                    status="FAIL",
                    findings=[AuditFinding("MISSING_TIME_VARIABLE", "ERROR", f"Variable {time_var!r} absent from NetCDF file")],
                )
            var = nc.variables[time_var]
            units = getattr(var, "units", None)
            calendar = getattr(var, "calendar", "standard")
            bounds_name = getattr(var, "bounds", None)
            raw_data = var[:]
            if np.ma.isMaskedArray(raw_data) and np.ma.count_masked(raw_data) > 0:
                return CfTimeAuditReport(
                    status="FAIL",
                    calendar=calendar if isinstance(calendar, str) else None,
                    units=units if isinstance(units, str) else None,
                    findings=[AuditFinding("MASKED_TIME_VALUES", "ERROR", "CF time coordinate contains masked/missing values")],
                )
            raw_vals = np.asarray(raw_data, dtype=float)
            if bounds_name is not None:
                if not isinstance(bounds_name, str) or not bounds_name.strip():
                    return CfTimeAuditReport(
                        status="FAIL",
                        findings=[AuditFinding("INVALID_TIME_ATTRIBUTES", "ERROR", f"Malformed time.bounds attribute: {bounds_name!r}")],
                    )
                if bounds_name in nc.variables:
                    b_raw = nc.variables[bounds_name][:]
                    if np.ma.isMaskedArray(b_raw) and np.ma.count_masked(b_raw) > 0:
                        return CfTimeAuditReport(
                            status="FAIL",
                            findings=[AuditFinding("INVALID_TIME_BOUNDS", "ERROR", f"Bounds variable {bounds_name!r} contains masked values")],
                        )
                    bounds_vals = np.asarray(b_raw, dtype=float)
                else:
                    missing_bounds_var = True
    except (OSError, ValueError, TypeError) as exc:
        return CfTimeAuditReport(status="INVALID_INPUT", findings=[AuditFinding("INVALID_NETCDF", "ERROR", str(exc))])

    if raw_vals.ndim != 1 or raw_vals.size == 0:
        return CfTimeAuditReport(
            status="FAIL",
            findings=[AuditFinding("INVALID_TIME_DIMENSION", "ERROR", f"CF time coordinate must be non-empty 1-D, got shape {raw_vals.shape}")],
        )
    if not np.all(np.isfinite(raw_vals)):
        return CfTimeAuditReport(
            status="FAIL",
            findings=[AuditFinding("NONFINITE_TIME_VALUES", "ERROR", "CF time coordinate contains NaN or infinite values")],
        )

    if not isinstance(units, str) or not units.strip():
        return CfTimeAuditReport(
            status="FAIL",
            calendar=calendar if isinstance(calendar, str) else None,
            findings=[AuditFinding("INVALID_TIME_UNITS", "ERROR", f"CF time units must be a non-empty string, got {units!r}")],
        )
    if NON_FIXED_UNIT_RE.match(units.strip()):
        return CfTimeAuditReport(
            status="UNSUPPORTED",
            calendar=calendar if isinstance(calendar, str) else None,
            units=units,
            findings=[AuditFinding("UNSUPPORTED_NON_FIXED_UNIT", "ERROR", f"Non-fixed duration unit {units!r} is outside supported seconds/minutes/hours/days subset")],
        )
    if not FIXED_UNIT_RE.match(units.strip()):
        return CfTimeAuditReport(
            status="FAIL",
            calendar=calendar if isinstance(calendar, str) else None,
            units=units,
            findings=[AuditFinding("INVALID_TIME_UNITS", "ERROR", f"Malformed CF time units {units!r}")],
        )

    if not isinstance(calendar, str) or not calendar.strip():
        return CfTimeAuditReport(
            status="FAIL",
            units=units,
            findings=[AuditFinding("INVALID_TIME_ATTRIBUTES", "ERROR", f"Malformed CF calendar attribute: {calendar!r}")],
        )
    cal_norm = calendar.strip().lower()
    if cal_norm not in SUPPORTED_CALENDARS:
        return CfTimeAuditReport(
            status="UNSUPPORTED",
            calendar=calendar,
            units=units,
            findings=[AuditFinding("UNSUPPORTED_CALENDAR", "ERROR", f"Unsupported CF calendar {calendar!r}")],
        )

    findings: list[AuditFinding] = []
    diffs = np.diff(raw_vals)
    if len(raw_vals) == 1:
        is_monotonic, direction = True, "single"
    elif np.all(diffs > 0):
        is_monotonic, direction = True, "increasing"
    elif np.all(diffs < 0):
        is_monotonic = allow_decreasing
        direction = "decreasing"
        if not allow_decreasing:
            findings.append(AuditFinding("INVALID_TIME_ORDER", "ERROR", "CF time coordinate is strictly decreasing when increasing axis is required"))
    elif np.all(diffs == 0):
        is_monotonic, direction = False, "constant"
        findings.append(AuditFinding("INVALID_TIME_ORDER", "ERROR", "CF time coordinate has duplicate/constant steps"))
    else:
        is_monotonic, direction = False, "non_monotonic"
        findings.append(AuditFinding("INVALID_TIME_ORDER", "ERROR", "CF time coordinate is non-monotonic (reverses or repeats steps)"))

    try:
        decoded_raw = cftime.num2date(raw_vals, units=units, calendar=cal_norm, only_use_cftime_datetimes=True)
    except (ValueError, TypeError, OverflowError) as exc:
        return CfTimeAuditReport(
            status="FAIL",
            calendar=cal_norm,
            units=units,
            is_monotonic=is_monotonic,
            monotonic_direction=direction,
            findings=[AuditFinding("INVALID_TIME_UNITS", "ERROR", f"cftime failed to parse units/epoch {units!r}: {exc}")],
        )

    try:
        with xr.open_dataset(path, engine="netcdf4", decode_times=xr.coders.CFDatetimeCoder(use_cftime=True)) as ds:
            xr_times = ds[time_var].values
    except Exception as exc:
        findings.append(AuditFinding("XARRAY_DECODE_ERROR", "ERROR", f"xarray CFDatetimeCoder failed: {exc}"))
        return CfTimeAuditReport(
            status="FAIL",
            calendar=cal_norm,
            units=units,
            is_monotonic=is_monotonic,
            monotonic_direction=direction,
            findings=findings,
        )

    raw_tuples_us = [_cftime_tuple_us(t) for t in decoded_raw]
    xr_tuples_us = [_cftime_tuple_us(t) for t in xr_times]
    if xr_tuples_us != raw_tuples_us:
        findings.append(AuditFinding("DECODE_MISMATCH", "ERROR", "xarray CFDatetimeCoder output disagreed with cftime.num2date"))

    if missing_bounds_var:
        findings.append(AuditFinding("MISSING_BOUNDS_VARIABLE", "ERROR", f"Declared bounds variable {bounds_name!r} is missing"))
    elif bounds_vals is not None:
        if bounds_vals.ndim != 2 or bounds_vals.shape != (len(raw_vals), 2) or not np.all(np.isfinite(bounds_vals)):
            findings.append(
                AuditFinding("INVALID_TIME_BOUNDS", "ERROR", f"Bounds must be finite with shape ({len(raw_vals)}, 2), got {bounds_vals.shape}")
            )
        else:
            for idx, (t_val, (b0, b1)) in enumerate(zip(raw_vals, bounds_vals)):
                decreasing = direction == "decreasing"
                if (b0 <= b1 if decreasing else b0 >= b1):
                    findings.append(AuditFinding(
                        "INVALID_TIME_BOUNDS", "ERROR", f"Bounds order disagrees with the time axis at index {idx}"
                    ))
                    continue
                low, high = (b1, b0) if decreasing else (b0, b1)
                if not (low < high and low <= t_val <= high):
                    findings.append(
                        AuditFinding("INVALID_TIME_BOUNDS", "ERROR", f"Bounds inconsistent at index {idx}: time={t_val}, bounds=[{b0}, {b1}]")
                    )

    tuples = [t[:6] for t in xr_tuples_us]
    return CfTimeAuditReport(
        status="FAIL" if any(f.severity == "ERROR" for f in findings) else "PASS",
        calendar=cal_norm,
        units=units,
        is_monotonic=is_monotonic,
        monotonic_direction=direction,
        decoded_tuples=tuples,
        decoded_timestamps_us=xr_tuples_us,
        findings=findings,
    )


def test_360_day_february_30_and_xarray_roundtrip(tmp_path: Path) -> None:
    nc_path = tmp_path / "model_360day.nc"
    cftime_vals = [
        cftime.Datetime360Day(2025, 2, 29, 0, 0, 0),
        cftime.Datetime360Day(2025, 2, 30, 0, 0, 0),
        cftime.Datetime360Day(2025, 3, 1, 0, 0, 0),
    ]
    ds = xr.Dataset({"tas": ("time", np.array([280.5, 281.0, 281.5]))}, coords={"time": cftime_vals})
    ds.to_netcdf(nc_path, engine="netcdf4", encoding={"time": {"units": "days since 2025-01-01 00:00:00", "calendar": "360_day"}})

    report = audit_netcdf_cf_time(nc_path)
    assert report.status == "PASS"
    assert report.calendar == "360_day"
    assert report.decoded_tuples == [
        (2025, 2, 29, 0, 0, 0),
        (2025, 2, 30, 0, 0, 0),
        (2025, 3, 1, 0, 0, 0),
    ]
    # Coercing non-Gregorian Feb 30 to standard Python datetime/datetime64 must fail cleanly, never silently shift
    with pytest.raises(ValueError):
        np.array([np.datetime64(f"{t[0]:04d}-{t[1]:02d}-{t[2]:02d}") for t in report.decoded_tuples])


def test_noleap_vs_gregorian_leap_day_decoding(tmp_path: Path) -> None:
    nc_noleap = tmp_path / "noleap_2024.nc"
    nc_std = tmp_path / "gregorian_2024.nc"
    for target, cal in [(nc_noleap, "noleap"), (nc_std, "proleptic_gregorian")]:
        with netCDF4.Dataset(target, "w") as ds:
            ds.createDimension("time", 2)
            tvar = ds.createVariable("time", "f8", ("time",))
            tvar.units = "days since 2024-02-28 00:00:00"
            tvar.calendar = cal
            tvar[:] = [0.0, 1.0]

    r_noleap = audit_netcdf_cf_time(nc_noleap)
    r_std = audit_netcdf_cf_time(nc_std)
    assert r_noleap.status == "PASS" and r_std.status == "PASS"
    assert r_noleap.decoded_tuples == [(2024, 2, 28, 0, 0, 0), (2024, 3, 1, 0, 0, 0)]
    assert r_std.decoded_tuples == [(2024, 2, 28, 0, 0, 0), (2024, 2, 29, 0, 0, 0)]


def test_time_bounds_consistency_valid_and_broken(tmp_path: Path) -> None:
    nc_ok = tmp_path / "bounds_ok.nc"
    ds_ok = xr.Dataset(
        {
            "tas": ("time", np.array([280.0, 281.0])),
            "time_bnds": (("time", "nv"), np.array([[0.0, 6.0], [6.0, 12.0]])),
        },
        coords={
            "time": (
                "time",
                np.array([3.0, 9.0]),
                {"units": "hours since 2025-05-01 00:00:00", "calendar": "standard", "bounds": "time_bnds"},
            )
        },
    )
    ds_ok.to_netcdf(nc_ok, engine="scipy")
    assert audit_netcdf_cf_time(nc_ok).status == "PASS"

    nc_bad = tmp_path / "bounds_bad.nc"
    ds_bad = xr.Dataset(
        {
            "tas": ("time", np.array([280.0, 281.0])),
            "time_bnds": (("time", "nv"), np.array([[0.0, 6.0], [6.0, 12.0]])),
        },
        coords={
            "time": (
                "time",
                np.array([3.0, 15.0]),  # 15.0 falls outside [6.0, 12.0]
                {"units": "hours since 2025-05-01 00:00:00", "calendar": "standard", "bounds": "time_bnds"},
            )
        },
    )
    ds_bad.to_netcdf(nc_bad, engine="scipy")

    r_bad = audit_netcdf_cf_time(nc_bad)
    assert r_bad.status == "FAIL"
    assert "INVALID_TIME_BOUNDS" in {f.code for f in r_bad.findings}


def test_invalid_units_unsupported_calendar_and_corrupt_file(tmp_path: Path) -> None:
    nc_bad_units = tmp_path / "bad_units.nc"
    with netCDF4.Dataset(nc_bad_units, "w") as ds:
        ds.createDimension("time", 1)
        tvar = ds.createVariable("time", "f8", ("time",))
        tvar.units = "months since 2025-01-01"
        tvar.calendar = "standard"
        tvar[:] = [1.0]
    r_units = audit_netcdf_cf_time(nc_bad_units)
    assert r_units.status == "UNSUPPORTED"
    assert "UNSUPPORTED_NON_FIXED_UNIT" in {f.code for f in r_units.findings}

    nc_bad_cal = tmp_path / "bad_cal.nc"
    with netCDF4.Dataset(nc_bad_cal, "w") as ds:
        ds.createDimension("time", 1)
        tvar = ds.createVariable("time", "f8", ("time",))
        tvar.units = "days since 2025-01-01"
        tvar.calendar = "mars_sol"
        tvar[:] = [1.0]
    assert audit_netcdf_cf_time(nc_bad_cal).status == "UNSUPPORTED"

    corrupt = tmp_path / "corrupt.nc"
    corrupt.write_bytes(b"NOT_NETCDF")
    assert audit_netcdf_cf_time(corrupt).status == "INVALID_INPUT"


def test_nonmonotonic_masked_nan_and_fractional_seconds(tmp_path: Path) -> None:
    nc_rev = tmp_path / "non_mono.nc"
    with netCDF4.Dataset(nc_rev, "w") as ds:
        ds.createDimension("time", 3)
        tvar = ds.createVariable("time", "f8", ("time",))
        tvar.units = "days since 2025-01-01 00:00:00"
        tvar.calendar = "standard"
        tvar[:] = [0.0, 2.0, 1.0]
    r_rev = audit_netcdf_cf_time(nc_rev)
    assert r_rev.status == "FAIL"
    assert r_rev.is_monotonic is False
    assert "INVALID_TIME_ORDER" in {f.code for f in r_rev.findings}

    nc_dec = tmp_path / "decreasing.nc"
    with netCDF4.Dataset(nc_dec, "w") as ds:
        ds.createDimension("time", 2)
        tvar = ds.createVariable("time", "f8", ("time",))
        tvar.units = "days since 2025-01-01 00:00:00"
        tvar.calendar = "standard"
        tvar[:] = [2.0, 1.0]
    assert audit_netcdf_cf_time(nc_dec).status == "FAIL"
    r_dec_ok = audit_netcdf_cf_time(nc_dec, allow_decreasing=True)
    assert r_dec_ok.status == "PASS" and r_dec_ok.monotonic_direction == "decreasing"

    nc_nan = tmp_path / "nan_time.nc"
    with netCDF4.Dataset(nc_nan, "w") as ds:
        ds.createDimension("time", 2)
        tvar = ds.createVariable("time", "f8", ("time",))
        tvar.units = "days since 2025-01-01 00:00:00"
        tvar.calendar = "standard"
        tvar[:] = [0.0, np.nan]
    assert "NONFINITE_TIME_VALUES" in {f.code for f in audit_netcdf_cf_time(nc_nan).findings}

    nc_subsec = tmp_path / "subsec.nc"
    with netCDF4.Dataset(nc_subsec, "w") as ds:
        ds.createDimension("time", 2)
        tvar = ds.createVariable("time", "f8", ("time",))
        tvar.units = "seconds since 2025-01-01 00:00:00"
        tvar.calendar = "proleptic_gregorian"
        tvar[:] = [0.25, 0.75]
    r_sub = audit_netcdf_cf_time(nc_subsec)
    assert r_sub.status == "PASS"
    assert r_sub.decoded_timestamps_us == [
        (2025, 1, 1, 0, 0, 0, 250000),
        (2025, 1, 1, 0, 0, 0, 750000),
    ]

@pytest.mark.parametrize(
    ("bounds", "status"),
    [([[2.5, 1.5], [1.5, 0.5]], "PASS"), ([[1.5, 2.5], [0.5, 1.5]], "FAIL")],
)
def test_decreasing_axis_requires_decreasing_bounds(tmp_path, bounds, status):
    filename = tmp_path / "decreasing-bounds.nc"
    ds = xr.Dataset(
        {"time_bnds": (("time", "nv"), np.asarray(bounds))},
        coords={"time": ("time", np.array([2.0, 1.0]), {
            "units": "days since 2025-01-01 00:00:00",
            "calendar": "standard",
            "bounds": "time_bnds",
        })},
    )
    ds.to_netcdf(filename, engine="scipy")
    result = audit_netcdf_cf_time(filename, allow_decreasing=True)
    assert result.status == status
    if status == "FAIL":
        assert any(f.code == "INVALID_TIME_BOUNDS" for f in result.findings)
```
