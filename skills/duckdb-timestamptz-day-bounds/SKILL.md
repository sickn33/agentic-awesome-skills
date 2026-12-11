---
name: duckdb-timestamptz-day-bounds
description: Fix DuckDB TIMESTAMPTZ filters whose results change with the session time zone. Define calendar-day bounds explicitly and verify DST and boundary rows.
category: data
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [duckdb, sql, timestamp, timezone, dst, analytics]
---

# DuckDB time-zone-aware day boundaries

A calendar date does not identify an instant until it is interpreted in a time zone. DuckDB can promote a date to `TIMESTAMPTZ` using the session zone, so a filter can return different rows under identical application SQL.

## When to Use

- A daily DuckDB report returns different row counts in a local session and in CI.
- A `TIMESTAMPTZ` filter compares event instants with a `DATE` value or a timestamp without an offset.
- A reporting day must remain accurate on daylight-saving transition dates.

## Prerequisites

Record the DuckDB version and `TimeZone` setting. Inspect the storage type and the source's timestamp contract. Identify the reporting zone independently from the ingest zone or the GUI display zone. Confirm named-zone support in the deployed DuckDB package.

## 1. Trace implicit conversions

- Inspect the types of the timestamp column, bound parameters, and computed expressions. `TIMESTAMPTZ` represents an instant. Rendering or casting it to local fields can depend on a session zone.
- Review comparisons and interval arithmetic for conversions that rely on that session. Run the same query with at least two different `TimeZone` values against unchanged rows and compare IDs.
- Establish whether the intended period is a UTC day, a calendar day in a named zone, or a rolling duration. These define different boundaries.

## 2. Compute each boundary in the reporting zone

- For a calendar day, form the requested date and the next date as wall-clock midnights, then use `timezone(zone, local_timestamp)` to turn each into an instant. Use a fixed name or an explicit parameter from the report configuration.
- Filter `event_time >= day_start AND event_time < next_day_start`. A fixed 24-hour interval added to the lower instant can admit or exclude records during a daylight-saving transition.
- Keep conversion of the two constants outside the event column expression where possible, and inspect the actual plan if pushdown matters. Parse incoming wall clocks using the source's own zone and ambiguity policy.

## 3. Verify by instant

- Include points immediately before and at each boundary. Compare result IDs and UTC instant values rather than formatted timestamps.
- Verify adjacent report days do not double-count the upper boundary. Include both short and long calendar days for a zone that observes daylight saving.
- Check display formatting separately from membership in the report. Document the session settings, reporting zone, fixture rows, and the validated time-zone data version when relevant.

## Example

Run the [two-session reporting fixture](references/select-a-calendar-day-by-instant.md). It compares implicit promotion across two zones and verifies an explicit 23-hour calendar day.

## Limitations

- The fixture uses named zones from DuckDB's ICU support and tests one spring-forward day. It does not exercise ambiguous midnight transitions, different time-zone databases, or query performance against external Parquet files.
- Local wall-clock timestamps that arrive without zone or offset information require an ingest policy before this filter can establish their instant.

## Safety and Side Effects

Reproduce with synthetic timestamps in memory. Session `SET` commands affect subsequent operations on that connection. In a pool, restore session settings or confine deliberate comparison tests to their own connections.

## Related Skills and Documentation

- [DuckDB timestamp promotion and time zones](https://duckdb.org/docs/stable/guides/sql_features/timestamps.html)
- [DuckDB TIMESTAMPTZ functions](https://duckdb.org/docs/stable/sql/functions/timestamptz.html)
- [DuckDB Analytics](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/duckdb-analytics/SKILL.md)
