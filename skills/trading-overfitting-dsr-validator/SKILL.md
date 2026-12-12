---
name: trading-overfitting-dsr-validator
description: "Audit closed-trade CSV backtests for curve-fitting with Deflated Sharpe Ratio, t-stat, Ex-Top-5 stripping, and deterministic bootstrap."
category: development
risk: critical
source: "https://github.com/AIPID72/trading-overfitting-dsr-validator"
source_repo: "AIPID72/trading-overfitting-dsr-validator"
source_type: community
license: MIT
license_source: "https://github.com/AIPID72/trading-overfitting-dsr-validator/blob/main/LICENSE"
date_added: "2026-12-11"
author: AIPID72
tags: [quant, backtesting, overfitting, python, csv]
---

# Trading Strategy Overfitting & DSR Validator

## Overview

Statistical auditor for closed-trade CSV and TSV logs across MetaTrader 5, MetaTrader 4, TradingView, futures, equities, and crypto. It checks for signs of overfitting using Bailey & Lopez de Prado Deflated Sharpe Ratio (DSR), exact Decimal Profit Factor and drawdown, Ex-Top-5 outlier sensitivity, deterministic bootstrap percentiles, and calendar-year consistency.

## When to Use

- Invoke when a user provides a closed-trade CSV backtest log and asks whether the performance is statistically significant or overfit.
- Use `mt5-backtest-ecn-auditor` instead when auditing raw MetaTrader 5 Strategy Tester HTML reports for `$0.00` commission bias and ECN drag.

## Prerequisites

Use a synthetic or de-identified sample for demonstrations. Remove account numbers and identifiers. Statistical checks cannot authorize trading or establish future profitability.

- Use Python 3.8+ and a local closed-trade CSV or TSV. Work with a copy that omits personal identifiers.
- Use the [published CLI](https://pypi.org/project/dsr-overfitting-check/1.0.0/) in a dedicated virtual environment. Check the installed version with `python -m pip show dsr-overfitting-check`. If missing, ask before downloading and installing `python -m pip install dsr-overfitting-check==1.0.0` in that environment. Installation contacts the package index and writes to the environment.
- The analysis reads the selected file locally and prints results to stdout. Do not upload trading records.

## How It Works

### 1. Establish the inputs

Locate the closed-trade CSV file (`pnl` / `profit` column and optional `close_time` / `date` column) and ask for the number of strategy parameter trials tested (`--trials K`, default `10`). Disclose any assumed trial count.

### 2. Perform the task

Run the deterministic CLI auditor on the local CSV file:

```bash
python -m dsr_overfitting_check path/to/trades.csv --trials 15 --bootstrap 1000 --json
```

Add `--strict` in CI checks to return exit code `2` when `verdict == "FAIL"`.

### 3. Verify the result

Confirm exit code `0` (or `2` on expected strict `FAIL`) and report all six pillars: `n_trades`, `t_stat` + `p_value_two_sided`, `deflated_sharpe_prob`, `ex_top5_net_profit` + `ex_top5_pf`, `bootstrap_mean_p05` + `bootstrap_pf_p05`, and `positive_years / total_years` alongside the final `verdict` (`PASS`, `CAUTION`, or `FAIL`).

## Examples

```text
User request: Check whether sample_trades.csv passes overfitting validation assuming 15 parameter trials.
Inputs: sample_trades.csv, --trials 15, --bootstrap 1000
Upstream sample result (specific to the author’s dataset): Trades: 120 | Trials: 15 | Verdict: PASS | PF: 3.63 | t-stat: 7.029 | DSR Prob: 1.0000 | Ex-Top-5 PF: 3.33 | Bootstrap P05 PF: 2.58 | Years Positive: 4/4
```

## Limitations

- Requires at least `30` closed trades for minimal statistical inference (`< 30` triggers `FAIL` as inconclusive).
- Evaluates closed-trade returns only; does not inspect intrabar unrealized equity drawdown unless recorded in the trade log.
- The verdict describes a historical sample. It cannot establish future profitability or account for undisclosed trials.
