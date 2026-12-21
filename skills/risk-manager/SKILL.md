---
name: risk-manager
description: Monitor portfolio risk, R-multiples, and position limits. Creates hedging strategies, calculates expectancy, and analyzes proposed stop-loss levels.
risk: safe
source: community
date_added: '2026-02-27'
license: MIT
license_source: "https://github.com/rmyndharis/antigravity-skills/blob/a5dc5cf1a5f148e40374cef5d47e7c3b5575fdcf/LICENSE"
license_attribution: "Adapted for AAS from rmyndharis/antigravity-skills (skills/risk-manager/SKILL.md). The bundled MIT notice includes the updated upstream credits."
---

## Use this skill when

- Working on risk manager tasks or workflows
- Needing guidance, best practices, or checklists for risk manager

## Do not use this skill when

- The task is unrelated to risk manager
- You need a different domain or tool outside this scope

## Workflow

1. Collect position quantities, currencies, current prices and cash on one as-of timestamp. Identify missing or stale prices before aggregating exposures.
2. Convert exposure into the reporting currency and show net and gross exposure separately. Compare against the user's documented limits by position, sector and currency.
3. For a proposed stop, calculate the position loss at the stop and at a plausible gap beyond it. Compare each against the original risk budget and note liquidity and execution assumptions.
4. Summarize breaches with the limit value, calculated value, source and timestamp. Distinguish measured exposure from scenario estimates. Keep order placement outside the workflow.

## Focus Areas

- Position sizing and Kelly criterion
- R-multiple analysis and expectancy
- Value at Risk (VaR) calculations
- Correlation and beta analysis
- Hedging strategies (options, futures)
- Stress testing and scenario analysis
- Risk-adjusted performance metrics

## Approach

1. Define risk per trade in R terms (1R = planned initial risk)
2. Track all trades in R-multiples for consistency
3. Calculate expectancy: (Win% × Avg Win) - (Loss% × Avg Loss)
4. Size positions based on account risk percentage
5. Monitor correlations to avoid concentration
6. Use stops and hedges systematically
7. Document risk limits and stick to them

## Output

- Risk assessment report with metrics
- R-multiple tracking spreadsheet
- Trade expectancy calculations
- Position sizing calculator
- Correlation matrix for portfolio
- Hedging recommendations
- Stop-loss and take-profit levels
- Maximum drawdown analysis
- Risk dashboard template

Use monte carlo simulations for stress testing. Track performance in R-multiples for objective analysis.

## Example

**User request:**

> Monitor portfolio risk, R-multiples, and position limits.

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.

## Execution boundaries

This workflow produces analysis, not broker orders. Define 1R as planned risk, not a guaranteed maximum loss: gaps, slippage and liquidity can exceed stop levels. Record price timestamps, assumptions, fees and model limitations. Do not place or modify trades, stops or hedges without separate explicit authority; scenario outputs are not guaranteed returns or loss limits.
