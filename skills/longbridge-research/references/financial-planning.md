# longbridge-financial-planning

Scope: read-only research template; verify current CLI flags/entitlements, cite actual sources and timestamps, and distinguish estimates from observations. Never expose account credentials or raw sensitive error output. Examples and thresholds are illustrative, not current quotes or validated trading signals. Account-specific data is optional and requires user-authorized minimum read access.

Personal financial planning framework — retirement targets, education fund, balance sheet, and portfolio gap analysis.

## Workflow

1. Use user-supplied totals or synthetic inputs. Only retrieve explicitly authorized account fields with minimal read access. Convert to one base currency with dated rates before adding amounts.
2. Ask the user for planning inputs (or label explicit illustrative assumptions; do not silently default personal facts):
   - Retirement age target (illustration only, 60)
   - Annual living expenses in retirement
   - Children's education fund target (if applicable)
   - Monthly savings capacity
   - Expected portfolio return assumption
3. Build the financial plan:
   - **Net worth snapshot**: investments + cash − liabilities
   - **Retirement gap**: target corpus − current portfolio (compounded)
   - **Education fund gap**: target − dedicated savings
   - **Savings rate**: monthly contribution vs. income
   - **Years to goal**: solve for `n` given current value, rate, contribution
4. Compare illustrative scenarios with the supplied goals. Explain inflation, fees, tax assumptions and uncertainty.
5. Reconcile amounts to avoid duplicate cash and exclude unconverted balances from totals. Flag incomplete totals.

> If unsure of exact flag names, run `longbridge <subcommand> --help` before proceeding.

## Optional account queries with explicit read authorization

```bash
# Account portfolio market value
longbridge portfolio --format json

# Current positions (stocks, funds)
longbridge positions --format json

# Multi-currency exchange rates for normalisation
longbridge exchange-rate --format json
```

## Output structure

```
PERSONAL FINANCIAL PLAN  <Date>

NET WORTH SNAPSHOT
Investment Portfolio:  $xxx,xxx (USD equivalent)
Cash & Money Market:  $xx,xxx
Liabilities:          $xxx,xxx
Total Net Worth:       assets minus liabilities (avoid cash/portfolio double counting)

RETIREMENT PLANNING
Target Age:      60   Current Age: xx   Years: xx
Annual Expense:  $xx,xxx/yr   Corpus Needed: $x,xxx,xxx
Current Progress: $xxx,xxx (xx% of target)
Gap:             $xxx,xxx
Required Monthly Savings: $x,xxx (at x.x% p.a.)

EDUCATION FUND
Target:       $xxx,xxx  by Year 20xx
Current:      $xx,xxx   Gap: $xx,xxx
Monthly Top-up Needed: $x,xxx

SAVINGS RATE ANALYSIS
Monthly Income (user supplied): $x,xxx
Monthly Savings:            $x,xxx  (xx%)
Scenario gap under the stated assumptions: $x,xxx/month

ACTION ITEMS
1. ...
2. ...
```

## Error handling

| Situation                       | 简体回复                                           | 繁體回復                                           | English reply                                        |
| ------------------------------- | -------------------------------------------------- | -------------------------------------------------- | ---------------------------------------------------- |
| Not logged in                   | 使用用户提供的汇总数据，不申请交易权限。 | 使用用戶提供的彙總資料，不申請交易權限。 | Use user-authorized read access only; never request trading scope for planning.        |
| Empty portfolio                 | 无持仓时使用已提供的资产和负债。                   | 無持倉時使用已提供的資產和負債。                   | No positions found — continue with user-supplied cash, assets and liabilities.        |
| FX rate unavailable             | 缺少汇率，标明未换算金额。                 | 缺少匯率，標明未換算金額。                 | Some FX rates unavailable — leave conversions unknown or label a user-approved dated assumption. |
| `command not found: longbridge` | 请安装 longbridge-terminal 或通过 MCP 连接。       | 請安裝 longbridge-terminal 或透過 MCP 連線。       | Install longbridge-terminal or connect via MCP.      |
