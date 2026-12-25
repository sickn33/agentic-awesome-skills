# PressPlot Chart Recipes (All 17 Types)

Every recipe below is a **minimal valid ChartSpec JSON** using pure synthetic data. Copy any block directly into `npx pressplot@0.2.0 render spec.json -o chart.svg --strict` or `pressplot_render`.

---

**Core Workhorse Charts (8)**

### 1. `bar`
```json
{
  "type": "bar",
  "title": "Service C has the lowest measured latency at 19 ms",
  "subtitle": "Mean p95 response time (ms)",
  "source": "Synthetic benchmark, n=120",
  "x": "service",
  "y": "latency_ms",
  "orientation": "horizontal",
  "yAxis": { "label": "Response time (ms)", "format": "ms" },
  "data": [
    { "service": "Service A", "latency_ms": 48 },
    { "service": "Service B", "latency_ms": 34 },
    { "service": "Service C", "latency_ms": 19 }
  ]
}
```

### 2. `line`
```json
{
  "type": "line",
  "title": "Series A's lead over Series B widened from 8pp to 12pp",
  "subtitle": "Success rate (%)",
  "source": "Synthetic telemetry",
  "x": "quarter",
  "y": "rate",
  "series": "group",
  "yAxis": { "format": "percent" },
  "directLabels": true,
  "highlight": "Series A",
  "data": [
    { "quarter": "2026-Q1", "group": "Series A", "rate": 72 },
    { "quarter": "2026-Q2", "group": "Series A", "rate": 78 },
    { "quarter": "2026-Q3", "group": "Series A", "rate": 84 },
    { "quarter": "2026-Q4", "group": "Series A", "rate": 91 },
    { "quarter": "2026-Q1", "group": "Series B", "rate": 64 },
    { "quarter": "2026-Q2", "group": "Series B", "rate": 69 },
    { "quarter": "2026-Q3", "group": "Series B", "rate": 73 },
    { "quarter": "2026-Q4", "group": "Series B", "rate": 79 }
  ]
}
```

### 3. `area`
```json
{
  "type": "area",
  "title": "Segment Alpha expanded from 40% to 56% of total volume",
  "subtitle": "Share of requests (%)",
  "source": "Synthetic traffic log",
  "x": "month",
  "y": "volume",
  "series": "segment",
  "stack": "percent",
  "data": [
    { "month": "2026-01", "segment": "Segment Alpha", "volume": 40 },
    { "month": "2026-01", "segment": "Segment Beta", "volume": 60 },
    { "month": "2026-02", "segment": "Segment Alpha", "volume": 50 },
    { "month": "2026-02", "segment": "Segment Beta", "volume": 50 },
    { "month": "2026-03", "segment": "Segment Alpha", "volume": 56 },
    { "month": "2026-03", "segment": "Segment Beta", "volume": 44 }
  ]
}
```

### 4. `scatter`
```json
{
  "type": "scatter",
  "title": "Higher cache hit rates strongly track lower tail latency",
  "subtitle": "Hit rate (%) vs p99 latency (ms), bubble size = requests",
  "source": "Synthetic load run",
  "x": "hit_rate",
  "y": "p99_ms",
  "size": "requests",
  "label": "node",
  "showTrendline": true,
  "data": [
    { "node": "Node 1", "hit_rate": 42, "p99_ms": 96, "requests": 1200 },
    { "node": "Node 2", "hit_rate": 61, "p99_ms": 68, "requests": 2100 },
    { "node": "Node 3", "hit_rate": 78, "p99_ms": 42, "requests": 3400 },
    { "node": "Node 4", "hit_rate": 91, "p99_ms": 24, "requests": 4200 }
  ]
}
```

### 5. `dumbbell`
```json
{
  "type": "dumbbell",
  "title": "Connection pooling trimmed latency across all three tiers",
  "subtitle": "Baseline vs pooled p95 (ms)",
  "source": "Synthetic benchmark",
  "x": "tier",
  "yStart": "before_ms",
  "y": "after_ms",
  "yStartLabel": "Before",
  "yEndLabel": "After",
  "yAxis": { "label": "Latency (ms)", "format": "ms" },
  "data": [
    { "tier": "Tier Alpha", "before_ms": 84, "after_ms": 41 },
    { "tier": "Tier Beta", "before_ms": 62, "after_ms": 29 },
    { "tier": "Tier Gamma", "before_ms": 47, "after_ms": 24 }
  ]
}
```

### 6. `waterfall`
```json
{
  "type": "waterfall",
  "title": "Optimizations shaved 52ms off end-to-end request time",
  "subtitle": "Stepwise latency delta (ms)",
  "source": "Synthetic profiler",
  "x": "step",
  "y": "delta",
  "stepType": "role",
  "yAxis": { "format": "ms" },
  "data": [
    { "step": "Baseline", "delta": 120, "role": "start" },
    { "step": "Cache", "delta": -32, "role": "delta" },
    { "step": "Batching", "delta": -24, "role": "delta" },
    { "step": "Logging", "delta": 4, "role": "delta" }
  ]
}
```

### 7. `slope`
```json
{
  "type": "slope",
  "title": "Series A climbed 18pp while Series C softened slightly",
  "subtitle": "Pass rate (%) between two releases",
  "source": "Synthetic suite",
  "x": "release",
  "y": "score",
  "series": "track",
  "yAxis": { "format": "percent" },
  "xAxis": { "order": ["v1.0", "v1.1"] },
  "data": [
    { "release": "v1.0", "track": "Series A", "score": 61 },
    { "release": "v1.1", "track": "Series A", "score": 79 },
    { "release": "v1.0", "track": "Series B", "score": 72 },
    { "release": "v1.1", "track": "Series B", "score": 76 },
    { "release": "v1.0", "track": "Series C", "score": 68 },
    { "release": "v1.1", "track": "Series C", "score": 65 }
  ]
}
```

### 8. `sparkgrid`
```json
{
  "type": "sparkgrid",
  "title": "Three of four clusters trended downward after tuning",
  "subtitle": "Queue depth by cluster",
  "source": "Synthetic telemetry",
  "x": "step",
  "y": "depth",
  "series": "cluster",
  "panelChartType": "area",
  "sharedScale": false,
  "data": [
    { "step": "T1", "cluster": "Cluster A", "depth": 40 },
    { "step": "T2", "cluster": "Cluster A", "depth": 28 },
    { "step": "T3", "cluster": "Cluster A", "depth": 18 },
    { "step": "T1", "cluster": "Cluster B", "depth": 90 },
    { "step": "T2", "cluster": "Cluster B", "depth": 72 },
    { "step": "T3", "cluster": "Cluster B", "depth": 54 },
    { "step": "T1", "cluster": "Cluster C", "depth": 12 },
    { "step": "T2", "cluster": "Cluster C", "depth": 15 },
    { "step": "T3", "cluster": "Cluster C", "depth": 19 },
    { "step": "T1", "cluster": "Cluster D", "depth": 55 },
    { "step": "T2", "cluster": "Cluster D", "depth": 40 },
    { "step": "T3", "cluster": "Cluster D", "depth": 26 }
  ]
}
```

---

**Bespoke Infographics (9)**

### 9. `focal-bubble`
```json
{
  "type": "focal-bubble",
  "title": "Category Alpha accounts for the largest share of activity",
  "subtitle": "Relative event count by category",
  "source": "Synthetic sample",
  "x": "name",
  "y": "value",
  "series": "group",
  "data": [
    { "name": "Category Alpha", "value": 120, "group": "Core" },
    { "name": "Category Beta", "value": 64, "group": "Core" },
    { "name": "Category Gamma", "value": 42, "group": "Edge" },
    { "name": "Category Delta", "value": 28, "group": "Edge" },
    { "name": "Category Epsilon", "value": 19, "group": "Aux" }
  ]
}
```

### 10. `radial-matrix`
```json
{
  "type": "radial-matrix",
  "title": "Peak activity concentrates in Q4 across Tier 1 and Tier 2",
  "subtitle": "Synthetic event volume by quarter and tier",
  "source": "Synthetic sample",
  "sectorField": "quarter",
  "ringField": "tier",
  "y": "count",
  "highlightSectors": ["Q4"],
  "data": [
    { "quarter": "Q1", "tier": "Tier 1", "count": 40 },
    { "quarter": "Q2", "tier": "Tier 1", "count": 55 },
    { "quarter": "Q3", "tier": "Tier 1", "count": 62 },
    { "quarter": "Q4", "tier": "Tier 1", "count": 88 },
    { "quarter": "Q1", "tier": "Tier 2", "count": 24 },
    { "quarter": "Q2", "tier": "Tier 2", "count": 30 },
    { "quarter": "Q3", "tier": "Tier 2", "count": 46 },
    { "quarter": "Q4", "tier": "Tier 2", "count": 70 }
  ]
}
```

### 11. `sankey`
```json
{
  "type": "sankey",
  "title": "70% of incoming requests resolve at cache or fast path",
  "subtitle": "Request routing breakdown (k req/min)",
  "source": "Synthetic sample",
  "sourceField": "from",
  "targetField": "to",
  "valueField": "flow",
  "data": [
    { "from": "Ingress", "to": "Cache Hit", "flow": 45 },
    { "from": "Ingress", "to": "Origin", "flow": 55 },
    { "from": "Origin", "to": "Fast Path", "flow": 25 },
    { "from": "Origin", "to": "Heavy Compute", "flow": 30 }
  ]
}
```

### 12. `sunburst`
```json
{
  "type": "sunburst",
  "title": "Compute and Storage make up 88% of resource footprint",
  "subtitle": "Allocation by subsystem path",
  "source": "Synthetic inventory",
  "pathField": "path",
  "valueField": "units",
  "data": [
    { "path": "Compute/Workers", "units": 42 },
    { "path": "Compute/Schedulers", "units": 14 },
    { "path": "Storage/Hot", "units": 22 },
    { "path": "Storage/Archive", "units": 10 },
    { "path": "Network/Edge", "units": 12 }
  ]
}
```

### 13. `chord`
```json
{
  "type": "chord",
  "title": "Hub A drives the majority of bidirectional data exchange",
  "subtitle": "Synthetic transfer volume between hubs",
  "source": "Synthetic topology",
  "sourceField": "src",
  "targetField": "dst",
  "valueField": "volume",
  "data": [
    { "src": "Hub A", "dst": "Hub B", "volume": 48 },
    { "src": "Hub A", "dst": "Hub C", "volume": 32 },
    { "src": "Hub B", "dst": "Hub C", "volume": 20 },
    { "src": "Hub C", "dst": "Hub A", "volume": 16 }
  ]
}
```

### 14. `ridgeline`
```json
{
  "type": "ridgeline",
  "title": "Engine C shows the tightest latency distribution",
  "subtitle": "Latency distribution (ms)",
  "source": "Synthetic benchmark",
  "series": "engine",
  "x": "ms",
  "y": "density",
  "xAxis": { "format": "ms" },
  "data": [
    { "engine": "Engine A", "ms": 20, "density": 0.2 },
    { "engine": "Engine A", "ms": 40, "density": 0.9 },
    { "engine": "Engine A", "ms": 60, "density": 0.3 },
    { "engine": "Engine B", "ms": 15, "density": 0.4 },
    { "engine": "Engine B", "ms": 30, "density": 0.8 },
    { "engine": "Engine B", "ms": 50, "density": 0.2 },
    { "engine": "Engine C", "ms": 10, "density": 0.6 },
    { "engine": "Engine C", "ms": 18, "density": 1.0 },
    { "engine": "Engine C", "ms": 28, "density": 0.1 }
  ]
}
```

### 15. `bump`
```json
{
  "type": "bump",
  "title": "Series C surged from third to first place by Q3",
  "subtitle": "Quarterly latency ranking (lower ms ranks higher)",
  "source": "Synthetic benchmark",
  "x": "quarter",
  "series": "name",
  "y": "latency_ms",
  "rankOrder": "asc",
  "data": [
    { "quarter": "Q1", "name": "Series A", "latency_ms": 22 },
    { "quarter": "Q1", "name": "Series B", "latency_ms": 30 },
    { "quarter": "Q1", "name": "Series C", "latency_ms": 48 },
    { "quarter": "Q2", "name": "Series A", "latency_ms": 25 },
    { "quarter": "Q2", "name": "Series B", "latency_ms": 28 },
    { "quarter": "Q2", "name": "Series C", "latency_ms": 24 },
    { "quarter": "Q3", "name": "Series A", "latency_ms": 27 },
    { "quarter": "Q3", "name": "Series B", "latency_ms": 26 },
    { "quarter": "Q3", "name": "Series C", "latency_ms": 19 }
  ]
}
```

### 16. `marimekko`
```json
{
  "type": "marimekko",
  "title": "Category Alpha drives 75% of total load with dominant Mode A",
  "subtitle": "Column width = share of total; tail <5% auto-grouped",
  "source": "Synthetic distribution",
  "x": "category",
  "series": "mode",
  "y": "value",
  "otherThreshold": 0.05,
  "data": [
    { "category": "Category Alpha", "mode": "Mode A", "value": 52 },
    { "category": "Category Alpha", "mode": "Mode B", "value": 23 },
    { "category": "Category Beta", "mode": "Mode A", "value": 8 },
    { "category": "Category Beta", "mode": "Mode B", "value": 4 },
    { "category": "Category Gamma", "mode": "Mode A", "value": 4 },
    { "category": "Category Gamma", "mode": "Mode B", "value": 2 },
    { "category": "Category Delta", "mode": "Mode A", "value": 2 },
    { "category": "Category Delta", "mode": "Mode B", "value": 2 },
    { "category": "Category Epsilon", "mode": "Mode A", "value": 2 },
    { "category": "Category Epsilon", "mode": "Mode B", "value": 1 }
  ]
}
```

### 17. `upset`
```json
{
  "type": "upset",
  "title": "The largest intersection triggers both Rule A and Rule B",
  "subtitle": "Multi-set intersection counts",
  "source": "Synthetic audit",
  "sets": ["RuleA", "RuleB", "RuleC"],
  "data": [
    { "RuleA": true, "RuleB": true, "RuleC": false },
    { "RuleA": true, "RuleB": true, "RuleC": false },
    { "RuleA": true, "RuleB": false, "RuleC": true },
    { "RuleA": false, "RuleB": true, "RuleC": true },
    { "RuleA": true, "RuleB": false, "RuleC": false }
  ]
}
```

---

## Anti-Pitfall Checklist (Bilingual, Percentages & Annotations)

1. **Percentages are `0..100` percentage points**: pass `42.5` for `42.5%`, never `0.425` expecting auto `×100`. Fractional-point series (`0.3..0.8`) stay clamped cleanly within `[0, 1]`.
2. **Horizontal `bar` & `dumbbell` axis title**: put the numeric value-axis label on `yAxis.label`, not `xAxis.label` (PressPlot reserves `48px` below the chart automatically).
3. **Preserve technical tokens in kickers**: `"auto"` keeps `metric_group=14`, `24ms · p99`, `v0.1.2`, and CJK characters intact. Use `kickerTransform: "none"` to force verbatim casing.
4. **Preventing callout collisions**: callouts are strictly bounded to `plotBox` and automatically avoid direct endpoint labels (`line`) and point labels (`scatter`).
5. **Skewed `marimekko` columns**: set `otherThreshold: 0.05` (valid `(0, 0.5)`) to roll ≥2 tiny non-highlighted columns into a trailing `"Other"` / `"其他"` column with an automatic footer note. Columns listed in `highlight` are never merged.
6. **Avoid `truncated-bar-baseline` linter warnings**: keep `yAxis.min` at `0` for `bar` charts unless comparing deltas explicitly.
7. **CJK headline balance**: PressPlot automatically prevents 1–2 char CJK orphan wrap lines in `title`/`subtitle` while respecting kinsoku punctuation and theme badge/border clearance.
