---
name: promql-alert-noise-auditor
description: "Audit a Prometheus alert rule for noisy pages, unstable label sets and silent failures. Trace PromQL results across evaluations and propose a minimal change with regression cases."
category: reliability
technologies: [prometheus, promql, yaml]
risk: safe
source: https://github.com/rajrules21/sre-agent-skills/tree/22aeaa9a0ee1c0ad96a34e54c868872f15473e65/skills/promql-alert-noise-auditor
source_type: community
source_repo: rajrules21/sre-agent-skills
upstream_commit: 22aeaa9a0ee1c0ad96a34e54c868872f15473e65
author: Rajeev Mishra
license: MIT
license_source: https://github.com/rajrules21/sre-agent-skills/blob/22aeaa9a0ee1c0ad96a34e54c868872f15473e65/LICENSE
date_added: "2027-01-01"
tags: [prometheus, promql, alerting, alert-fatigue, observability, sre]
---

# PromQL Alert Noise Auditor

## When to Use

Use when a Prometheus rule pages on healthy traffic, repeatedly opens new alerts, or stays pending during a sustained incident. Review supplied rule YAML, metric types, sample label sets, scrape and evaluation intervals, and the intended operator response. A partial rule supports a partial diagnosis. Keep this review offline and redact identifying labels.

## Trace the alert

1. **Define what deserves a page.** Identify the affected service, user symptom, urgency, owner and immediate action. Ask what would be missed by delaying this page. Flag resource warnings with no urgent response for separate review. Preserve early warnings for imminent exhaustion.
2. **Inspect the final vector.** For a healthy sample, a breach and missing data, list the returned series and values. Prometheus considers each returned element active, even one whose value is zero. A final comparison using `bool` can therefore activate healthy series. Check counter resets, rate windows relative to scrape frequency, denominator validity and unmatched labels before changing thresholds.
3. **Follow one alert identity.** Write out the labels remaining after aggregation and rule labels. Trace that same set at each evaluation. Changing a templated value in a label can start a fresh pending alert each time. Put changing diagnostic values in annotations. Retain the dimensions needed to distinguish affected services and route responsibility.
4. **Check timing and gaps.** Compare the query window, evaluation cadence and `for` duration with the tolerated detection delay. Trace a brief spike, a sustained breach, recovery and a missing scrape. Record whether the expression actually goes empty. A missing scrape may still leave samples in the window. If configured, account for `keep_firing_for` after the condition clears.
5. **Separate firing from delivery.** Multiple firing identities and repeated notifications for one stable identity need different fixes. For the latter, request redacted grouping and repeat settings before attributing noise to PromQL. Check that the summary names the impact and that a responder can find the owner and runbook.

Return a verdict, the smallest supporting trace, the minimal proposed edit, its detection trade-off and a regression table. Preserve the supplied metric names and units. If the schema is unknown, name what must be verified before offering a rewrite. Never deploy a rule, silence an alert or contact a receiver.

## Examples

**Request** — “Why does a queue at depth 4 page us? Only a depth above 100 for two minutes should page.” The supplied gauge has one series per service and evaluations run every minute.

```yaml
alert: QueueBacklog
expr: queue_depth > bool 100
for: 2m
```

**Illustrative finding** — A steady depth of 4 returns a series with value 0 at minutes 0, 1 and 2. Its labels persist, so the alert can fire at minute 2. Propose only `expr: queue_depth > 100`. The filtered comparison drops healthy series, preserves the delay and returns the actual depth for breaches. Check any annotation that previously expected a binary value.

| Depth at minutes 0, 1, 2 | Expected state at minute 2 after the edit |
| --- | --- |
| 4, 4, 4 | Inactive |
| 101, 100, 101 | Pending again, because equality cleared the earlier breach |
| 101, 105, 110 | Firing if labels stay stable |
| No series at any evaluation | Inactive, with telemetry loss still unresolved |

**Second case** — If the rule also sets a label to `{{ $value }}`, the last breach sequence now produces three identities. Move the changing value to an annotation and verify that no receiver depends on that label before recommending the edit.

## Limitations

- These traces assume a fresh alert and the stated evaluation times. They cannot establish historical page counts, delivery or live metric availability.
- Request replay against representative redacted series before rollout. Use `prometheus-alert-rule-testing` for executable rule fixtures.
- Confirm the deployed version's [alerting semantics](https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/) and [comparison operators](https://prometheus.io/docs/prometheus/latest/querying/operators/) when reviewing version-specific behavior.

## Source Provenance

Adapted from [Rajeev Mishra, SRE Agent Skills](https://github.com/rajrules21/sre-agent-skills/tree/22aeaa9a0ee1c0ad96a34e54c868872f15473e65/skills/promql-alert-noise-auditor) under the [MIT license](LICENSE). This version focuses on read-only Prometheus rule review, adds evaluation traces and separates alert identity from notification delivery.
