---
name: mt5-backtest-ecn-auditor
description: "Audit local MetaTrader 5 Strategy Tester HTML reports for zero-commission bias, ECN fee drag, martingale lot ratios, and Ex-Top-5 dependency."
category: development
risk: safe
source: "https://github.com/AIPID72/mt5-backtest-ecn-auditor"
source_repo: "AIPID72/mt5-backtest-ecn-auditor"
source_type: community
license: MIT
license_source: "https://github.com/AIPID72/mt5-backtest-ecn-auditor/blob/41f50bed0be4498bf06c575f1d717693965ffc9a/LICENSE"
date_added: "2026-12-12"
author: AIPID72
tags: [quant, metatrader5, backtesting, python, html]
---

# MT5 Backtest ECN Commission Auditor

## Overview

Deterministic auditor for local MetaTrader 5 Strategy Tester HTML reports (`UTF-16` / `UTF-8`, EN/ES/DE/RU headers). It flags `$0.00` reported commissions, recalculates net PnL and exact `Decimal` Profit Factor at configurable ECN round-turn commission rates (`$7.00/lot` default) and micro-lot rounding stress (`$8.00/lot`), computes the breakeven commission ceiling per lot, flags martingale lot scaling (`max_lot / min_lot >= 1.35x`), and measures `Ex-Top-5` outlier dependency.

## When to Use

- Invoke when a user provides a local MetaTrader 5 Strategy Tester `.html` report and asks to verify whether net expectancy survives real ECN commissions, micro-lot fee rounding, lot escalation, or top-5 trade removal.
- Use `trading-overfitting-dsr-validator` instead when auditing closed-trade `.csv` or `.tsv` logs for Deflated Sharpe Ratio (DSR), `t-stat`, and bootstrap percentiles.

## Prerequisites

- Use Python 3.8+ and a local MetaTrader 5 Strategy Tester HTML report. Work with a copy that omits personal or account identifiers.
- Use the [published CLI](https://pypi.org/project/mt5-ecn-audit/1.0.0/) in a dedicated virtual environment. Check the installed version with `python -m pip show mt5-ecn-audit`. If missing, ask before downloading and installing `python -m pip install mt5-ecn-audit==1.0.0` in that environment. Installation contacts the package index and writes to the environment.
- The analysis reads the selected HTML file locally and prints results to stdout. Do not upload trading reports.

## How It Works

### 1. Establish the inputs

Locate the local MetaTrader 5 Strategy Tester `.html` report file and ask for the broker round-turn ECN commission per `1.00` lot (`--ecn-per-lot`, default `7.00`). If no local HTML report is provided, ask the user for the file path and stop. Disclose any assumed commission rate.

### 2. Perform the task

Run the deterministic CLI auditor on the local HTML report from any clean working directory:

```bash
python -m mt5_ecn_audit path/to/ReportTester.html --ecn-per-lot 7.00 --json
```

The console entry point `mt5-ecn-audit path/to/ReportTester.html --ecn-per-lot 7.00` invokes the same module (`mt5_ecn_audit.cli:main`).

### 3. Verify the result

Confirm exit code `0` (exit code `1` indicates a missing file or a report with no parseable closed deals) and report `closed_deals`, `total_volume_lots`, `zero_commission_warning`, `reported_net_profit` + `reported_pf`, `ecn_net_profit` + `ecn_pf`, `micro_net_profit` + `micro_pf`, `breakeven_cost_per_lot`, `lot_ratio` + `martingale_flag`, and `ex_top5_net_at_ecn` + `ex_top5_pf_at_ecn`.

## Examples

```text
User request: Audit sample_mt5_report.html assuming $7.00/lot round-turn ECN commission.
Inputs: sample_mt5_report.html, --ecn-per-lot 7.00
Upstream sample result (specific to the author's dataset): Closed Deals: 12 | Total Volume: 1.20 lots | Zero commissions detected ($0.00) | Reported Net: $81.18 (PF 2.66) | Recalculated @ $7.00/lot: Net $72.78 (PF 2.41) | Micro-Lot Stress @ $8.00/lot: Net $71.58 (PF 2.37) | Breakeven Cost/Lot: $67.65 | Martingale Lot-Ratio: 1.00x [OK (< 1.35x)] | Ex-Top-5 @ $7.00/lot: Net $-13.90 (PF 0.73)
```

## Limitations

- Requires a local MetaTrader 5 Strategy Tester HTML deals table with parseable closed-deal rows (`out`, `in/out`, or `out by`); returns exit code `1` on missing files or unsupported report layouts.
- Evaluates closed-deal rows from the HTML export only; does not inspect intrabar unrealized equity drawdown, tick-model quality, or variable live broker slippage beyond the configured round-turn fee rate.
- The audit describes a historical report. It cannot establish future profitability or certify live execution parity.
