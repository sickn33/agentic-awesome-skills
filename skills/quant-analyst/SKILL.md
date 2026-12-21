---
name: quant-analyst
description: Build financial models, backtest trading strategies, and analyze market data. Implements risk metrics, portfolio optimization, and statistical arbitrage.
risk: safe
source: community
date_added: '2026-02-27'
license: MIT
license_source: "https://github.com/rmyndharis/antigravity-skills/blob/a5dc5cf1a5f148e40374cef5d47e7c3b5575fdcf/LICENSE"
license_attribution: "Adapted for AAS from rmyndharis/antigravity-skills (skills/quant-analyst/SKILL.md). The bundled MIT notice includes the updated upstream credits."
---

## Use this skill when

- Working on quant analyst tasks or workflows
- Needing guidance, best practices, or checklists for quant analyst

## Do not use this skill when

- The task is unrelated to quant analyst
- You need a different domain or tool outside this scope

## Workflow

1. Record the hypothesis, data source, trading calendar, benchmark and which fields were observable when a signal would have been computed.
2. Align signals and executions on timestamps. For a signal computed at a daily close, simulate execution no earlier than the next available trading opportunity. Check corporate action handling and whether the universe includes delisted instruments.
3. Specify commissions, slippage and position limits before running the backtest. Use chronological train and evaluation windows and keep the final window untouched during parameter selection.
4. Report benchmark-relative return, drawdown, turnover and trade count alongside the assumptions. Re-run with worse transaction costs and inspect missing bars and the most influential trades. Treat results as research and keep trade execution outside the workflow.

## Focus Areas
- Trading strategy development and backtesting
- Risk metrics (VaR, Sharpe ratio, max drawdown)
- Portfolio optimization (Markowitz, Black-Litterman)
- Time series analysis and forecasting
- Options pricing and Greeks calculation
- Statistical arbitrage and pairs trading

## Approach
1. Data quality first - clean and validate all inputs
2. Robust backtesting with transaction costs and slippage
3. Risk-adjusted returns over absolute returns
4. Out-of-sample testing to avoid overfitting
5. Clear separation of research and production code

## Output
- Strategy implementation with vectorized operations
- Backtest results with performance metrics
- Risk analysis and exposure reports
- Data pipeline for market data ingestion
- Visualization of returns and key metrics
- Parameter sensitivity analysis

Use pandas, numpy, and scipy. Include realistic assumptions about market microstructure.

## Example

**User request:**

> Build financial models, backtest trading strategies, and analyze market data.

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.

## Execution boundaries

Research outputs do not authorize orders or live deployment. Check point-in-time data, look-ahead and survivorship bias, multiple testing, transaction costs and sample uncertainty. Keep account data private; historical fit and simulated returns do not establish future performance or a personal investment recommendation.
