---
name: sql-running-totals-tied-order
description: "Fix SQL running totals that jump or vary when events share a timestamp. Specify the window frame, stable row order, partition, and report cutoff."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-05"
author: ShianMike
tags: [sql, analytics, window-functions, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/171a5ce2a2ec2735e88191933182902bf31367bd/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3071. Code and third-party material have separate terms."
---

# SQL Running Totals With Tied Order Values

## Overview

Make a cumulative report use the intended grain when multiple events share the same sort value. With a peer-inclusive default frame, rows with the same timestamp can all show the balance after the entire group. A row-by-row ledger instead needs an ordering that determines which event comes first within the tie.

## When to Use

- Two transactions at the same timestamp display the same running balance even though both change the total.
- A running value changes when rows sharing the same sort key arrive in a different order.
- A date-filtered report omits the opening balance or mixes totals across accounts.

## Prerequisites

Identify the partition key, the business order within each partition, the intended report grain, and the history needed for an opening balance. Use a stable sequenced field as a tie-break only if the product accepts that order. The fixture uses Python's standard library and SQLite window functions.

## How It Works

### 1. Choose an event or group result

For an event-by-event total, make the window order unique within each partition and use `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. Include the real event order for same-time rows. An outer `ORDER BY` sorts the report after the window has run and cannot determine the order inside it.

For an end-of-timestamp or end-of-day total, give all records at that grain their intentional shared total. Use an explicit peer-inclusive frame on the group key, or aggregate to one row per group first and then accumulate. A deterministic tie-break inside a peer-inclusive window changes which rows count as peers.

### 2. Keep calculation history separate from display filters

A query's `WHERE` limits the input seen by window functions at that query level. For a report that displays only recent events but needs a full running balance, calculate over the relevant history in a common table expression or subquery and apply the display cutoff to its output. If the report intentionally starts from zero at its lower bound, apply that bound inside the calculation. When using an opening snapshot, include only events after the snapshot's exact sequence boundary.

### 3. Verify ties, partitions, and the opening balance

Compare exact expected values for the first and second events in a tie, including a negative adjustment. Run the same logical input in a different insertion order. Use a second partition and at least one pre-cutoff event. Where the intended report is group-based, check the tied peers' shared total as well.

## Examples

An account starts at 100 and has a debit of 15 followed by a credit of 25 at the same timestamp. The expected per-event balances are 85 and 110. A window ordered only by timestamp can produce 110 for both. Run the [worked SQLite example](references/verify-running-totals.md) to distinguish the two contracts.

## Limitations

- A stable sequence yields deterministic results under the chosen contract. A historical event order cannot be reconstructed from two tied timestamps alone.
- Explicit frames do not solve duplicate input rows, gaps in source history, or incorrect partition keys.
- The fixture tests prefix sums in SQLite. Window syntax, NULL ordering, arithmetic overflow, and query costs should be verified on the intended engine and schema.

## Safety and side effects

The fixture creates a synthetic in-memory SQLite database and prints the results to standard output. It needs no credentials, production data, or network access. Read the report contract before changing a persisted or customer-facing calculation.

## Sources and related skills

- [SQLite window frame specifications](https://www.sqlite.org/windowfunctions.html#frame_specifications)
- [PostgreSQL window function examples](https://www.postgresql.org/docs/current/tutorial-window.html)
- [SQL optimization patterns](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/sql-optimization-patterns/SKILL.md) covers execution and query performance.
