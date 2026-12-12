---
name: prometheus-configuration
description: "Complete guide to Prometheus setup, metric collection, scrape configuration, and recording rules."
risk: critical
source: community
date_added: "2026-02-27"
---

# Prometheus configuration and rules

## When to Use

Draft a scrape configuration, diagnose missing targets, build recording and alert rules, or review a monitoring rollout. Decide first whether the project owns a standalone Prometheus configuration or an operator-managed deployment.

## Prerequisites

Identify the Prometheus version, deployment owner, expected targets, metric types, label contract and scrape budget. Use a matching promtool for local validation.

## Network and side effects

A running scraper contacts targets and stores samples. Reloads, discovery access, remote writes and notification delivery require approval for the specific deployment.

## Example — a self-contained configuration

For a disposable local exercise, the two file examples below form a pair. They assume the server listens on its default local port and exposes its own metrics. The rule path is relative to the configuration file. Put both files in the same directory if you choose to validate them. No exporters, cloud credentials, Kubernetes access or alert delivery are needed for this example.

### prometheus.yml

```yaml
global:
  scrape_interval: 30s
  scrape_timeout: 10s
  evaluation_interval: 30s

rule_files:
  - local.rules.yml

scrape_configs:
  - job_name: prometheus
    static_configs:
      - targets: ["127.0.0.1:9090"]
```

### local.rules.yml

```yaml
groups:
  - name: local_scrape_health
    rules:
      - record: job:up:sum
        expr: sum by (job) (up{job="prometheus"})
      - alert: SelfScrapeFailing
        expr: up{job="prometheus"} == 0
        for: 2m
        labels:
          severity: warning
        annotations:
          summary: "Scrape failing for {{ $labels.instance }}"
      - alert: SelfScrapeMissing
        expr: absent_over_time(up{job="prometheus"}[5m])
        labels:
          severity: warning
        annotations:
          summary: "No self-scrape samples in the last five minutes"
```

### Local checks

With the matching installed tool, review the exact files before running these structural checks from their directory.

```bash
promtool check config prometheus.yml
promtool check rules local.rules.yml
```

A passing configuration check cannot prove the target is reachable or notifications are delivered. If checking a running instance is authorized, inspect the loaded rule group, target status and sample timestamps. Record which checks ran and their output. These are expected results for synthetic inputs after the relevant windows have elapsed.

| Input | Recorded healthy targets | Expected alert state |
| --- | --- | --- |
| The self-scrape succeeds repeatedly | 1 | Neither alert fires. |
| The job remains discovered and every scrape fails for over two minutes | 0 | The failing alert fires. Samples with `up = 0` still count as observations. |
| The job disappears and five minutes pass without samples | No series once stale | The missing alert fires while Prometheus is still evaluating rules. |
| The server itself stops | No new evaluations | An independent observer is needed to detect the outage. |

For multiple expected targets, compare against an independent inventory. A job-wide absence rule misses one lost instance if another is still present.

## Add application metrics separately

Verify counter names and labels against a redacted sample. Suppose `http_requests_total` has a bounded `status` label for job `api` and `http_request_duration_seconds_bucket` is a classic histogram. This optional rule group needs those metrics. After confirming the contract, indent the fragment two spaces so its `- name` lines up with `- name: local_scrape_health` in the existing `groups` list. Repeat both structural checks.

```yaml
- name: api_requests
  rules:
    - record: job:http_requests:rate5m
      expr: sum by (job) (rate(http_requests_total{job="api"}[5m]))
    - record: job:http_errors:rate5m
      expr: sum by (job) (rate(http_requests_total{job="api",status=~"5.."}[5m]))
    - record: job:http_errors:ratio5m
      expr: job:http_errors:rate5m / (job:http_requests:rate5m > 0)
    - record: job:http_duration_seconds:p95
      expr: |
        histogram_quantile(0.95,
          sum by (job, le) (
            rate(http_request_duration_seconds_bucket{job="api"}[5m])
          )
        )
    - alert: ApiErrorRatioHigh
      expr: (job:http_errors:ratio5m > 0.05) and on(job) (job:http_requests:rate5m >= 1)
      for: 5m
      annotations:
        summary: "Elevated HTTP error fraction for {{ $labels.job }}"
```

Keep dependent rules in evaluation order within one group. In a shared server, add tenant and cluster filters and retain the same grouping labels throughout. Calculate rates before aggregating counters. For classic histograms keep `le` through aggregation and report the unit used by the metric.

The thresholds are illustrative. With 2 errors per second among 20 requests per second, the ratio is 0.10, or 10%. The example alert needs that condition to persist through the configured interval. Zero total traffic yields no ratio. A missing error counter also yields no ratio. Only fill a missing numerator with zero when the instrumentation contract guarantees it, using a matching, healthy total series. Check low traffic and missing metrics independently before declaring recovery.

## Choose a target source

| Source | Required checks |
| --- | --- |
| Static targets | Confirm the address from the scraper's network namespace, scheme, port, path and TLS identity. Keep endpoints unique after relabeling. |
| File discovery | Mount the actual target file read-only. Verify refresh behavior, permissions, resulting labels and the expected target count. |
| Kubernetes discovery | Restrict namespaces and service permissions. Compare discovered labels with keep/drop rules. Review every annotation that can change the target address, scheme or path. |
| Prometheus Operator | Inspect the live selector logic for monitors and rules. Match service labels and the named metrics port. Confirm the operator accepted the resource and the target appeared. |

Preserve stable service and environment labels. Avoid raw URLs, request IDs, user IDs and secret values. For host exporters, check CPU units, memory availability and filesystem identity. Preserve mountpoint and device when diagnosing a full disk. Exclude inappropriate filesystems explicitly and handle zero capacity.

## Deployment and troubleshooting

- **Helm or containers.** Pin the chart or image and review the rendered configuration. Include mounts for every rule, discovery file and required certificate. Verify storage class, volume permissions, retention and available space. Keep the API private and protect configuration and label responses.
- **Retention and resilience.** Estimate active series, samples per scrape, ingestion rate and growth. Include headroom for compaction. Check replica labeling, deduplication and any approved remote storage or federation separately.
- **No samples.** Compare expected targets with discovered, dropped and active targets. For a known target inspect the last scrape error, timeout, DNS, authentication and TLS. For an absent job verify configuration loading and discovery before editing rules.
- **Wrong results.** Inspect the raw metric, rate, grouped series and final expression in order. Check label mismatches, counter resets, sampling intervals and the evaluation timestamp.
- **No alert received.** Distinguish a missing series, false condition, pending alert, firing alert and downstream routing problem. This example does not configure Alertmanager. Any delivery test needs an approved test receiver.
- **Rollout.** Retain the previous configuration and rules as a pair. Compare target counts, scrape failures, rule evaluation errors and resource usage before and after the approved change. Stop and use the reviewed recovery procedure if coverage drops.

## Output

Return the proposed configuration and rule files, target inventory, expected outcomes, recorded validation evidence, unresolved assumptions and rollout or reversal criteria.

## Limitations

This bundle contains inline examples only. Match all settings to the installed release and deployment model. Self-monitoring cannot detect every server failure. A successful scrape does not establish application health or the completeness of business metrics.
