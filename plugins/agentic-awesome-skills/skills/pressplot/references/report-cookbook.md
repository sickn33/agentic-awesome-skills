# PressPlot Multi-Chart Report Cookbook (`ReportSpec`)

PressPlot compiles a single `ReportSpec` JSON document into a **self-contained, zero-dependency, print-ready publication HTML report** (`1..12` sections, `1..24` total plates, `<= 6` KPIs, `<= 8` metadata items, `<= 4 MiB` serialized JSON).

Every chart inside the report receives a deterministic, collision-free DOM ID prefix so even identical `ChartSpec`s can coexist cleanly in one HTML document.

---

## 1. Complete Synthetic `ReportSpec` Recipe (Masthead + KPI Strip + 2 Sections × 2 Plates + Callout + Footer)

All data below is 100% synthetic and safe to copy-paste as a starting template.

```json
{
  "schemaVersion": "1.0",
  "theme": "editorial",
  "themeSwitch": "pair",
  "layout": "tabs",
  "kicker": "SYNTHETIC ENGINEERING BRIEF",
  "title": "Pooling and streaming cut median render latency 61% across v2.0",
  "subtitle": "Illustrative quarterly benchmark comparing runtime footprint, workload balance, and infrastructure mix",
  "meta": [
    { "label": "Edition", "value": "2026-Q2" },
    { "label": "Fixtures", "value": "17 chart types" },
    { "label": "Dependencies", "value": "0 runtime packages" },
    { "label": "Status", "value": "Synthetic sample" }
  ],
  "kpis": [
    { "label": "Median Render", "value": "19 ms", "delta": "−61%", "trend": "positive", "note": "800×460 SVG" },
    { "label": "Bundle Weight", "value": "0.4 MB", "delta": "−99.8%", "trend": "positive", "note": "vs headless export" },
    { "label": "Energy Efficiency", "value": "86.7%", "delta": "+4.2 pp", "trend": "positive", "note": "productive end-use" },
    { "label": "Avg Lint Score", "value": "96/100", "delta": "+9", "trend": "positive", "note": "0 errors" }
  ],
  "sections": [
    {
      "id": "runtime-performance",
      "kicker": "SECTION 01",
      "title": "Runtime latency and packaging footprint",
      "summary": "Pure-JS layout algorithms remove native bindings and headless browser overhead while keeping deterministic output across platforms.",
      "columns": 2,
      "charts": [
        {
          "type": "line",
          "kicker": "COLD RENDER",
          "title": "Median render time fell below 20 ms after PAV v2",
          "subtitle": "Render latency (ms) by engine cohort, 2025–2026",
          "source": "Synthetic benchmark dataset",
          "x": "quarter",
          "y": "ms",
          "series": "engine",
          "highlight": ["Pure-JS Engine"],
          "yAxis": { "format": "ms", "includeZero": true },
          "data": [
            { "quarter": "2025-Q1", "engine": "Pure-JS Engine", "ms": 48 },
            { "quarter": "2025-Q2", "engine": "Pure-JS Engine", "ms": 39 },
            { "quarter": "2025-Q3", "engine": "Pure-JS Engine", "ms": 31 },
            { "quarter": "2025-Q4", "engine": "Pure-JS Engine", "ms": 25 },
            { "quarter": "2026-Q1", "engine": "Pure-JS Engine", "ms": 21 },
            { "quarter": "2026-Q2", "engine": "Pure-JS Engine", "ms": 19 },
            { "quarter": "2025-Q1", "engine": "Canvas Binding", "ms": 94 },
            { "quarter": "2025-Q2", "engine": "Canvas Binding", "ms": 89 },
            { "quarter": "2025-Q3", "engine": "Canvas Binding", "ms": 86 },
            { "quarter": "2025-Q4", "engine": "Canvas Binding", "ms": 82 },
            { "quarter": "2026-Q1", "engine": "Canvas Binding", "ms": 79 },
            { "quarter": "2026-Q2", "engine": "Canvas Binding", "ms": 77 }
          ]
        },
        {
          "type": "bar",
          "kicker": "INSTALL WEIGHT",
          "title": "Zero-dependency packages use a fraction of browser-bundle disk space",
          "subtitle": "Unpacked disk footprint (MB), representative tools",
          "source": "Synthetic packaging survey",
          "x": "tool",
          "y": "mb",
          "orientation": "horizontal",
          "sort": "desc",
          "showValues": true,
          "highlight": ["Pure-JS Engine"],
          "yAxis": { "label": "Disk size (MB)", "format": "number", "suffix": " MB", "includeZero": true },
          "data": [
            { "tool": "Pure-JS Engine", "mb": 0.4 },
            { "tool": "Minimal SVG Lib", "mb": 2.1 },
            { "tool": "Canvas Plotter", "mb": 12.5 },
            { "tool": "Native Binding", "mb": 38.0 },
            { "tool": "Headless Export", "mb": 168.0 }
          ]
        }
      ],
      "callout": {
        "title": "Takeaway for CI pipelines",
        "body": "Eliminating headless browser binaries removes flaky platform builds and cuts cold job setup from tens of seconds to under two seconds.",
        "emphasis": "accent"
      }
    },
    {
      "id": "resource-mix",
      "kicker": "SECTION 02",
      "title": "Grid flow conservation and spend commitment mix",
      "summary": "Multi-stage flow and 2D area-proportional mosaic views reveal both total volume and internal share without pie-chart distortion.",
      "columns": 1,
      "charts": [
        {
          "type": "sankey",
          "kicker": "FLOW BALANCE",
          "title": "Roughly 87% of generated capacity reaches productive end-use",
          "subtitle": "Annual illustrative energy balance (TWh)",
          "source": "Synthetic grid model",
          "sourceField": "from",
          "targetField": "to",
          "valueField": "twh",
          "yAxis": { "format": "compact", "suffix": " TWh" },
          "data": [
            { "from": "Solar", "to": "HV Grid", "twh": 145 },
            { "from": "Wind", "to": "HV Grid", "twh": 185 },
            { "from": "Hydro", "to": "HV Grid", "twh": 95 },
            { "from": "Gas", "to": "Peak Grid", "twh": 130 },
            { "from": "HV Grid", "to": "Industry", "twh": 235 },
            { "from": "HV Grid", "to": "Buildings", "twh": 140 },
            { "from": "HV Grid", "to": "Losses", "twh": 50 },
            { "from": "Peak Grid", "to": "Buildings", "twh": 68 },
            { "from": "Peak Grid", "to": "Industry", "twh": 38 },
            { "from": "Peak Grid", "to": "Losses", "twh": 24 }
          ]
        },
        {
          "type": "marimekko",
          "kicker": "CAPACITY MIX",
          "title": "Production accounts for half of spend with reserved capacity leading",
          "subtitle": "Column width = total spend ($k); tile height = commitment share (%)",
          "source": "Synthetic cloud cost model",
          "x": "env",
          "series": "tier",
          "y": "costK",
          "otherThreshold": 0.05,
          "yAxis": { "format": "currency-usd", "suffix": "k" },
          "data": [
            { "env": "Production", "tier": "Reserved", "costK": 540 },
            { "env": "Production", "tier": "On-Demand", "costK": 210 },
            { "env": "Production", "tier": "Spot", "costK": 90 },
            { "env": "Analytics", "tier": "Reserved", "costK": 160 },
            { "env": "Analytics", "tier": "On-Demand", "costK": 130 },
            { "env": "Analytics", "tier": "Spot", "costK": 190 },
            { "env": "Training", "tier": "Reserved", "costK": 120 },
            { "env": "Training", "tier": "On-Demand", "costK": 140 },
            { "env": "Training", "tier": "Spot", "costK": 110 },
            { "env": "Sandbox A", "tier": "On-Demand", "costK": 28 },
            { "env": "Sandbox B", "tier": "Spot", "costK": 22 }
          ]
        }
      ]
    }
  ],
  "footer": {
    "source": "All series are synthetic illustrative datasets.",
    "note": "Generated deterministically with PressPlot."
  }
}
```

---

## 2. Invoking Across CLI, MCP, and Pi

### CLI (`pressplot report`, accepts up to `4 MiB` stdin/file)

```bash
# Write self-contained HTML report and print plate/score summary to stderr
npx pressplot@0.2.0 report report.json -o report.html --theme editorial --layout tabs --theme-switch pair --strict

# Stream from stdin to stdout (fail exit 2 when lintSummary.errors > 0)
cat report.json | npx pressplot@0.2.0 report - --layout scroll --theme-switch none --strict > report.html
```

### MCP (`pressplot_report`)

Start the MCP server with `--output-dir <dir>` so `.html` output stays compact below the `20 KiB` inline host cap:

```json
{
  "tool": "pressplot_report",
  "arguments": {
    "spec": {
      "schemaVersion": "1.0",
      "title": "Q2 Synthetic Service Brief",
      "sections": [
        {
          "id": "latency",
          "title": "Latency overview",
          "charts": [
            {
              "type": "bar",
              "title": "Service C has the lowest measured latency at 19 ms",
              "subtitle": "Mean p95 response time (ms)",
              "source": "Synthetic benchmark",
              "x": "service",
              "y": "latency_ms",
              "yAxis": { "label": "Response time (ms)", "format": "ms" },
              "data": [
                { "service": "Service A", "latency_ms": 48 },
                { "service": "Service B", "latency_ms": 34 },
                { "service": "Service C", "latency_ms": 19 }
              ]
            }
          ]
        }
      ]
    },
    "theme": "editorial",
    "layout": "tabs",
    "themeSwitch": "pair",
    "outputPath": "reports/q2-brief.html",
    "overwrite": false
  }
}
```

- Without `--output-dir`, passing `outputPath` fails closed with `WRITE_DISABLED`.
- Only `.html` extensions are permitted (`.svg` or path traversal returns `SANDBOX_VIOLATION`).
- When written to disk, `includeMarkup` defaults to `false` and verbose `findings` auto-compact into count summaries if the serialized JSON would exceed `18 KiB`.
- Inline calls without `outputPath` exceeding `18 KiB` include a `sizeWarning` recommending `--output-dir` + `outputPath`.

### Pi Coding Agent (`pressplot_report`)

Configure `PRESSPLOT_OUTPUT_DIR` (or pass `options.outputDir` when registering `createPressPlotPiExtension(core, { outputDir })`) before passing `outputPath`. If unconfigured, `outputPath` always fails closed with `WRITE_DISABLED` — it never writes into `process.cwd()`.

```bash
PRESSPLOT_OUTPUT_DIR=./reports pi
```

---

## 3. Theme Switching (`--theme-switch`) Best Practices

| Mode | Pre-rendered variants | Approx. size | When to use |
| --- | --- | --- | --- |
| `pair` (default) | 2 (primary + calibrated light/dark pair, e.g., `editorial` ↔ `instrument`, `architect` ↔ `blueprint`) | ~2× | Best default for web reading: hatches, cyanotype grids, paper grain, and scanlines remain 100% authentic. |
| `none` | 1 (single static theme) | ~1× | Email attachments, archival snapshots, or strict single-theme print packs. |
| `all` | 9 (all art-directed design systems) | ~9× | Interactive showcase decks only; expect larger HTML files. |

---

## 4. Print & PDF Export Best Practices

PressPlot reports include built-in `@media print` rules:
- Hidden tab panels are automatically expanded (`display: block !important`) so every section prints in sequence.
- Interactive tab/theme/download bars hide automatically during printing.
- Individual plates (`.pp-plate`), KPI strips (`.pp-kpi-strip`), and callout boxes (`.pp-callout`) set `break-inside: avoid` without locking entire multi-chart sections onto one page.
- `print-color-adjust: exact` preserves paper stock, cyanotype blues, and dark-theme fills.

**Recommended PDF settings (Chrome / Safari / Edge):**
1. Choose **Save as PDF**.
2. Enable **Background graphics** so theme paper/dark canvas fills render accurately.
3. Disable browser **Headers and footers** so the PressPlot masthead and footer remain clean.
4. For dense `columns: 2` sections, **Landscape** orientation preserves generous label room.
