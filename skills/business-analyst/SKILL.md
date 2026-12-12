---
name: business-analyst
description: "Define KPIs, reconcile conflicting reports and compare business options with explicit decision thresholds, assumptions and owners."
risk: safe
source: community
date_added: '2026-02-27'
---

# Business analysis

## When to Use

Use this skill when two reports disagree, a stakeholder asks for a dashboard or a team needs to choose between competing actions. Start with the decision that would change. For a predictive model, agree on the business cost of errors here and take the model evaluation to `data-scientist`.

## Prerequisites

Ask for the decision owner, date, alternatives, constraints and approved evidence. A table with definitions and a few redacted rows can be enough to diagnose a disputed KPI. With no data, deliver the measurement design and list the missing inputs. Keep private records in their authorized environment.

## Define the metric

Write the metric in words before calculating it. For each KPI record the unit of analysis, numerator, denominator, eligible population, exclusions, reporting window, time zone, currency if applicable, source, refresh lag and owner. State how to handle corrections, zero denominators and incomplete periods.

Map the main outcome to a small set of drivers and one guardrail. For example, split acquired customers into qualified prospects and their conversion rate. Track first-month cancellations alongside new customers so that a promotion cannot appear successful solely by increasing signups.

## Reconcile the reports

1. Freeze both extracts at a common cutoff. Compare source filters, time boundaries, duplicate keys, missing fields and the expected grain of each table.
2. Count rows, distinct business keys and additive totals before and after each join. List unmatched keys on each side. Aggregate a many-side table to the intended grain before attaching measures from the one-side table.
3. Starting from one reported total, change one definition at a time. Show the contribution of each change and the unexplained residual. Test a boundary case against the source. Stop comparisons built on an unresolved denominator.
4. Calculate rates from pooled counts when reporting a population rate. Show segment sizes and compare like-for-like cohorts. Check whether a change in the population mix explains a movement in the headline.

## Choose a deliverable

| Request | What to deliver | Test that affects the decision |
| --- | --- | --- |
| Executive dashboard | One headline, driver breakdown, trend, guardrail and refresh status | Do drill-down totals agree with the headline under identical filters? |
| Process improvement | Volumes, wait times and handoffs by stage, including rework | Does removing a bottleneck simply move the queue downstream? |
| Customer retention | Cohorts by entry date and tenure, with counts still observable | Do all compared cohorts have the same follow-up time? |
| Market sizing or forecast | Source-backed eligible population, adoption assumptions, time horizon and scenarios | At what input value would the preferred option change? |
| Acquisition spend | Reconciled spend, acquired customers, contribution and uncertainty by channel | Does the choice hold under plausible attribution changes? |

See `resources/implementation-playbook.md` for a worked acquisition comparison and a threshold check. Use the existing SQL or BI environment when available. Specify filters, calculation order, accessible labels, freshness indicators and who can see each breakdown before publishing a dashboard.

## Example

A synthetic support report counts 120 closed tickets on Monday. Another counts 132 resolution events. Tracking each ticket shows that 12 tickets were reopened once and then resolved again. The event total reconciles as 108 single resolutions plus 24 resolutions for the reopened tickets.

For throughput, report 120 distinct tickets closed at the agreed cutoff. For workload, report 132 resolution events. Show the 12 reopened tickets separately and test a ticket still open at the cutoff before adopting either query. The difference alone gives no basis for a staffing change.

## Output

Return a decision brief with the proposed action, its owner and the condition for taking it. Attach the reconciled calculations, residual discrepancies, the strongest competing option, assumptions that could reverse the choice and a dated follow-up measure. Distinguish observed values from forecasts and document any unverified query or dashboard behavior.

## Network and side effects

A redacted extract supports offline analysis. Publishing reports, sending alerts and changing business rules require separate authorization.

## Limitations

Aggregate trends cannot establish individual causes. Avoid tiny identifying segments and unsupported benchmarks. Ask the owner to resolve conflicting definitions or permissions.
