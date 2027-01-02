# longbridge-sec-filings

Prompt-only analysis skill. Retrieves SEC filings via Longbridge and extracts investment-relevant signals: financial KPIs (10-K/10-Q), material events (8-K), governance/compensation (Proxy), and insider behaviour (Form 4).

## CLI

Run `longbridge <subcommand> --help` to verify exact flags.

```bash
# List recent filings for a symbol
longbridge filing <SYMBOL> --format json

# Filter by filing type (if supported — verify with --help)
longbridge filing <SYMBOL> --type 10-K --format json
longbridge filing <SYMBOL> --type 10-Q --format json
longbridge filing <SYMBOL> --type 8-K  --format json

# Financial data (structured KPIs from filings)
longbridge financial-report <SYMBOL> --format json

# News — supplement for 8-K summaries and insider trade coverage
longbridge news <SYMBOL> --format json
```

## Filing type guide

| Filing          | Frequency      | Key content                                                 | Investment signal              |
| --------------- | -------------- | ----------------------------------------------------------- | ------------------------------ |
| 10-K            | Annual         | Full financials, Risk Factors, MD&A, auditor opinion        | Baseline quality, hidden risks |
| 10-Q            | Quarterly      | Interim financials, MD&A updates, legal proceedings         | Trend vs prior quarters        |
| 8-K             | Ad hoc         | Material events: earnings, M&A, exec changes, defaults      | Immediate catalyst             |
| Proxy (DEF 14A) | Annual         | Exec compensation, board composition, shareholder proposals | Governance quality             |
| Form 4 | Generally two business days after a reportable transaction, subject to exceptions | Transaction codes, holdings and footnotes | Verify the transaction type before interpreting |
| Schedule 13G/13D | Check the covered class, ownership above 5%, filer category and current deadline | Beneficial ownership and amendments | Ownership changes |

Check [SEC Form 4 instructions](https://www.sec.gov/about/forms/form4.pdf) for timing exceptions. Search [EDGAR](https://www.sec.gov/edgar/search/) by issuer and CIK. Foreign private issuers may file Form 20-F and furnish Form 6-K. A domestic ticker search can miss these records.

## Workflow

1. **Identify filing type** from the user's question; default to most recent filing if unspecified.
2. **Fetch filings list** with `longbridge filing <SYMBOL>`, select the relevant entry.
3. **Fetch financial KPIs** with `longbridge financial-report` for structured numbers.
4. **Supplement with news** (`longbridge news`) for 8-K summaries or insider trade narratives if filing detail is sparse.
5. **Extract key items** per filing type (see extraction guide below).
6. **Output** structured analysis (template below). Cite Longbridge Securities.

## Extraction guide by filing type

### 10-K / 10-Q

- Revenue, net income, EPS vs prior period
- Gross/operating margin trend
- Free cash flow
- Key risk factors (new risks added or escalated language)
- MD&A: management commentary on performance drivers
- Non-recurring items (impairments, restructuring, gains on asset sales)
- Debt and liquidity (cash, revolver capacity)

### 8-K

- Event type (Item number: 1.01=material agreement, 2.02=earnings, 5.02=exec change, etc.)
- Material fact in 2–3 sentences
- Bull/bear interpretation

### Proxy (DEF 14A)

- CEO total comp vs prior year and vs peers
- Performance metrics in comp plan (revenue, TSR, EPS targets)
- Board independence and audit committee composition
- Shareholder proposals (activist items)

### Form 4

- Filer: name and title
- Transaction code, shares, price if reported, date, and footnotes. Separate grants, exercises and withholding from open-market transactions.
- Post-transaction ownership
- Pattern: first purchase, cluster selling near highs, 10b5-1 plan flag

## Output template

```
{Symbol} {Filing type} analysis — Source: Longbridge Securities

[Filing metadata]
- Form: {type}  |  Filed: {date}  |  Period: {period}

[Key findings]
1. {Finding — max 2 sentences}
2. {Finding}
3. {Finding}

[Financial snapshot] (10-K / 10-Q)
- Revenue: ${X}  YoY: {+/-X%}
- Net income: ${X}  |  EPS: ${X}
- Free cash flow: ${X}
- Non-recurring: {describe or "none identified"}

[Risk factors / MD&A highlights] (10-K / 10-Q)
- New or escalated risks: {list}
- Management tone: {cautious / neutral / optimistic}

[Interpretation]
{Evidence, uncertainty and alternative interpretations. Do not infer intent or recommend trades.}

⚠️ 以上分析仅供参考，不构成投资建议。/ 以上分析僅供參考，不構成投資建議。/ For reference only. Not investment advice.
```

## Error handling

| Situation                       | 简体回复                                         | 繁體回復                                         | English reply                                                                   |
| ------------------------------- | ------------------------------------------------ | ------------------------------------------------ | ------------------------------------------------------------------------------- |
| `command not found: longbridge` | 切换到 MCP；若不可用，请安装 longbridge-terminal | 切換至 MCP；若不可用，請安裝 longbridge-terminal | Fall back to MCP; if unavailable, install longbridge-terminal                   |
| stderr `not logged in`          | 请执行 `longbridge auth login`                   | 請執行 `longbridge auth login`                   | Run `longbridge auth login`                                                     |
| `filing` returns empty          | 暂无 SEC 申报数据；尝试 `longbridge news` 补充   | 暫無 SEC 申報數據；嘗試 `longbridge news` 補充   | No filing data available; try `longbridge news` as supplement                   |
| Non-US symbol | 核查发行人、EDGAR和当地披露 | 核查發行人、EDGAR和當地披露 | Verify issuer, EDGAR coverage and home-market filings |
