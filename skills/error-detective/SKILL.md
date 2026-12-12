---
name: error-detective
description: Search logs and codebases for error patterns, stack traces, and anomalies. Correlates errors across systems and identifies root causes.
risk: safe
source: community
date_added: '2026-02-27'
---

# Correlate a failure across services

## When to Use

Trace a spike in failures, a specific request or a cascading timeout across authorized logs, stack traces and code changes. Use a debugger instead when you have a small local reproduction and need to step through state.

## Prerequisites

Use redacted event samples or authorized read access, a time window with time zone, a baseline and the operation affected.

## Reconstruct the timeline

1. Record the affected operation, environment, time zone, interval and data sources you can actually read. Pick a comparable healthy window. Note changes to sampling, log retention and traffic mix.
2. Preserve original timestamps alongside normalized times. Group by route, build and a stable error signature. Remove volatile IDs from the signature while keeping a separate redacted correlation key.
3. Count distinct failed operations and eligible operations in each window. Report retry attempts separately. If you have only an error stream, report counts and leave the rate unknown.
4. Follow a failing trace and a successful trace from the same route. Compare spans, durations, response codes and retries. Account for clock skew before ordering events from different hosts.
5. Look for an observation that would disprove the leading explanation. Check whether unaffected versions share the suspected dependency and whether the symptom predates the change.

## Example

A gateway records 30 timeout lines from 10 requests among 1,000 requests. Each failed request made three attempts. In a comparable earlier interval, 5 of 500 requests failed. Both failure rates are 1%. The higher log volume alone does not establish a regression.

Check whether the successful and failed traces waited on the same downstream call. Without downstream spans, label that service a hypothesis and identify the missing measurement.

## Output

Give the timeline, windows, counts and denominators, a supported explanation, contrary evidence, a redacted filter and the next check.

## Network and side effects

Keep queries read-only and within the approved log scope. Strip identifiers before exporting a trace or involving an external tool.

## Limitations

Read-only diagnosis grants no permission to instrument production, change sampling or deploy. Redact personal data, tokens, cookies and payloads. Link code only after checking the deployed revision. Missing events can reflect collection gaps. Timestamp overlap alone cannot establish cause.
