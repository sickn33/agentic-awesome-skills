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
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/171a5ce2a2ec2735e88191933182902bf31367bd/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3071. Code and third-party material have separate terms."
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

## 2. Choose a predicate for the reporting calendar

- Use a fixed reporting zone or bind it from report configuration. The exact membership test is `CAST(timezone(report_zone, event_time) AS DATE) = report_date` when `event_time` is a `TIMESTAMPTZ` instant.
- Use `event_time >= day_start AND event_time < next_day_start` when the reporting date occupies one contiguous interval with verified midnight boundaries. Compute both midnights separately in the reporting zone and convert each with `timezone(zone, local_timestamp)`. A fixed 24-hour interval can include or omit rows on a daylight-saving transition.
- When local midnight is repeated, skipped, or a clock change moves back into the previous date, use the local-date predicate unless the required instant ranges are verified. A single midnight conversion can miss the first occurrence, and one range can fail to represent a split date.
- If pushdown matters, inspect the actual plan. A proven wider instant bound can prune candidate rows before applying the local-date predicate. Parse incoming wall clocks using the source's own zone and ambiguity policy.

## 3. Verify by instant

- Include points immediately before and at each boundary. Compare result IDs and UTC instant values rather than formatted timestamps.
- Verify adjacent report days do not double-count the upper boundary. Cover short and long days, and include samples on both sides of a midnight transition when the reporting zone and date range include one.
- Check display formatting separately from membership in the report. Document the session settings, reporting zone, fixture rows, and the validated time-zone data version when relevant.

## Example

Run the [two-session reporting fixture](references/select-a-calendar-day-by-instant.md). It checks an explicit 23-hour calendar day and compares the two predicates on a repeated midnight and a split reporting date.

## Limitations

- The fixtures use DuckDB's ICU support for the reported dates and zones. Validate your deployment's time-zone data and any date range that depends on historical transitions or a future rule change.
- The fixtures check row membership. Query performance and filter pushdown on external Parquet files require a separate check.
- Local wall-clock timestamps that arrive without zone or offset information require an ingest policy before this filter can establish their instant.

## Safety and Side Effects

Reproduce with synthetic timestamps in memory. Session `SET` commands affect subsequent operations on that connection. In a pool, restore session settings or confine deliberate comparison tests to their own connections.

## Related Skills and Documentation

- [DuckDB timestamp promotion and time zones](https://duckdb.org/docs/stable/guides/sql_features/timestamps.html)
- [DuckDB TIMESTAMPTZ functions](https://duckdb.org/docs/stable/sql/functions/timestamptz.html)
- [DuckDB Analytics](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/duckdb-analytics/SKILL.md)
