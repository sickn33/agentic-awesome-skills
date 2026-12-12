---
name: service-mesh-observability
description: "Complete guide to observability patterns for Istio, Linkerd, and service mesh deployments."
risk: critical
source: community
date_added: "2026-02-27"
---

# Service mesh observability

## When to Use

Explain a latency or error spike across service boundaries, design a mesh dashboard, or review the evidence behind an alert. For policy or route changes, first establish whether the offending hop is in the application, the data plane or the control plane.

## Prerequisites

Identify the mesh, versions, deployment mode, telemetry backend, service pair, namespace, observation window and time zone. Obtain a redacted metric and label sample.

## Network and side effects

Live queries reach monitoring services. Traffic inspection can expose tenant data. Obtain approval for capture, export, collector changes and alert delivery.

## Establish the observation point

1. Map one user operation to the hops it may produce. Label each signal by what it counts, such as end-user requests, proxy attempts, completed downstream calls or connections.
2. Select a single reporter for each metric. Compare caller and destination observations side by side. Combining them can count one exchange twice while hiding attempts that never reached the destination.
3. Identify the relevant cluster, namespace, workload revision and service. Check whether a label can be absent or equal to `unknown`. Keep those series visible while diagnosing instrumentation.
4. Verify the scrape targets and freshness of both proxies, the metric type, time units and any relabeling or sampling. A monitor for the control plane alone cannot prove workload proxy coverage.
5. Establish the baseline with comparable traffic. Include request volume, errors, latency distribution and saturation. A quiet or unobserved route needs a separate state from a healthy route.

## Istio query patterns

These PromQL examples assume one cluster, an HTTP service named `catalog` in namespace `shop`, and a destination reporter with the indicated labels. Verify the actual schema. In a shared backend, filter to the approved cluster and tenant on every expression.

### Request rate and errors

```promql
sum(rate(istio_requests_total{
  reporter="destination",
  destination_service_namespace="shop",
  destination_service_name="catalog"
}[5m]))
```

Compute the fraction of observed destination attempts with HTTP 5xx responses. The comparison in the denominator filters out nonpositive traffic while retaining the actual rate.

```promql
sum(rate(istio_requests_total{
  reporter="destination",
  destination_service_namespace="shop",
  destination_service_name="catalog",
  response_code=~"5.."
}[5m]))
/
(sum(rate(istio_requests_total{
  reporter="destination",
  destination_service_namespace="shop",
  destination_service_name="catalog"
}[5m])) > 0)
```

Use percentage formatting for a fraction from zero to one. An absent error series may mean no errors or incomplete telemetry. Only assign zero when the instrumentation contract guarantees it and the matching total is present and positive. For gRPC check the application's status labels and handling of cancellations. HTTP 5xx alone may miss those failures.

### Tail latency

For a classic histogram in milliseconds, calculate per-series rates and aggregate buckets before estimating a percentile. Keep `le` and each grouping label needed to distinguish the cohorts. Check the bucket resolution around the service objective.

```promql
histogram_quantile(
  0.99,
  sum by (le, destination_workload) (
    rate(istio_request_duration_milliseconds_bucket{
      reporter="destination",
      destination_service_namespace="shop",
      destination_service_name="catalog"
    }[5m])
  )
)
```

Do not average percentiles across proxies. Display counts next to the estimate and flag sparse windows. For TCP-only traffic, use the rate of connection opens, closes and bytes transferred. A cumulative count of opens is not a gauge of active connections.

## Linkerd, traces and topology

- With an existing authorized Linkerd Viz installation, inspect the service and its edges, compare route statistics where labels exist, and verify that the reporting workloads participate in the mesh. Keep its metric names and units separate from the Istio examples.
- Check trace context through the gateway, application, asynchronous boundary and downstream service. Inspect the sampling decision and clock alignment before interpreting a missing span. Compare a healthy and a failing trace with the same route and revision.
- For OpenTelemetry, verify the mesh provider, protocol, authenticated receiver, processing pipeline and exporter as a chain. A Jaeger backend needs a matching enabled receiver and reachable service port. Confirm TLS, certificate identity, redaction, queue limits, rejection counts and dropped spans before raising sampling. See the [OpenTelemetry migration guide](https://opentelemetry.io/docs/compatibility/migration/).
- Avoid exposing dashboard or collector endpoints publicly. For Kiali require authenticated access and namespace-scoped permissions. Do not copy an [anonymous access example](https://kiali.io/docs/configuration/authentication/anonymous/) into a shared environment.
- For Grafana, provide route, cluster, namespace, revision and reporter filters. A table of source and destination pairs is useful on its own. A node graph additionally needs the visualization's expected node and edge fields and stable identifiers. Exclude raw request IDs, user IDs and URLs from metric labels.

## Example — retries and a missing hop

A fictional window contains 100 user operations, 10 of which make one additional attempt. The caller observes 110 attempts. The destination observes 108 and records 6 HTTP 5xx responses. The destination fraction is 6/108, about 5.56%. Summing both reporters produces 218 observations, which describes neither unique operations nor attempts.

Verify time windows, label scope and scrape coverage, then use authorized redacted traces to investigate the two-attempt difference. A caller timeout, a rejected connection or missing telemetry remain possible. The number of failed user operations is unknown until you inspect final outcomes at the application boundary.

## Dashboard and alert review

| View | Pair with | Decision |
| --- | --- | --- |
| Request and error rates | Traffic floor, scrape health and unobserved routes | Separate user impact from a broken telemetry pipeline. |
| Tail latency by revision | Request volume, saturation, queueing and retries | Compare affected and healthy cohorts before blaming a release. |
| Dependency graph | Redacted trace or representative access record | Confirm which hop contributes to the delay. |
| Certificate expiry | Actual issuer, workload identity and renewal status | Verify the signal covers mesh certificates before paging their owner. |

Set thresholds and sustained windows from the service's agreed objectives. Check the same reporter, filters and units in dashboard and alert expressions. Review expected outcomes for healthy traffic, no traffic, a missing target, a counter reset and a single failing revision. Validate alerts against isolated data before any authorized routing change.

## Output

Return the scoped query set, units and labels, comparison window, evidence by hop, missing signals, dashboard panels and alert checks. Separate observations from hypotheses.

## Limitations

This guide supplies no cluster, collector or dashboard deployment. Sampling can bias trace counts. Proxy metrics alone cannot establish end-user success, application correctness or the cause of an outage. Keep raw traffic and trace attributes in the authorized environment.

## Resources

- [Istio Observability](https://istio.io/latest/docs/tasks/observability/)
- [Linkerd Observability](https://linkerd.io/2.14/features/dashboard/)
- [OpenTelemetry](https://opentelemetry.io/)
- [Kiali](https://kiali.io/)
