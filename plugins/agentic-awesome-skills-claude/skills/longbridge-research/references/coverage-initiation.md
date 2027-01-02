# longbridge-coverage-initiation

Scope: read-only research template; verify current CLI flags/entitlements, cite actual sources and timestamps, and distinguish estimates from observations. Never expose account credentials or raw sensitive error output. Examples and thresholds are illustrative, not current quotes or validated trading signals. Account-specific data is optional and requires user-authorized minimum read access.

Generates a structured initiating-coverage report framework for a single listed company, following a five-step institutional workflow.

## Workflow

Five-step coverage initiation process:

1. **Company overview** — business description, history, key products/services, geographic exposure
2. **Industry positioning** — sector dynamics, competitive landscape, market share, tailwinds/headwinds
3. **Financial modelling** — historical P&L, balance sheet health, free cash flow, key ratios
4. **Valuation analysis** — current multiples vs peers vs historical range, DCF considerations, target price rationale
5. **Investment conclusion** — dated third-party views, uncertainty, key catalysts and key risks

Run these CLI commands (parallel is fine):

```bash
# Company profile (business overview, sector, executives)
longbridge company <SYMBOL> --format json

# Full financial report (IS + BS + CF — all periods available)
longbridge financial-report <SYMBOL> --kind ALL --format json

# Industry-level valuation comparison
longbridge industry-valuation <SYMBOL> --format json

# Recent news and regulatory filings for context
longbridge news <SYMBOL> --format json
```

> If you're unsure of exact flag names or defaults, run `longbridge <subcommand> --help` first.

## Symbol format

`<CODE>.<MARKET>` — e.g. `NVDA.US`, `700.HK`, `600519.SH`. If the market is ambiguous, ask the user.

## Output

Structure the output as a formatted research report with clearly labelled sections:

**Cover page metadata**: Symbol, company name, date, analyst note (LLM-generated)

**Section 1 — Company overview**: 2–3 paragraphs on business model, history, geography

**Section 2 — Industry positioning**: market size, growth drivers, Porter five-forces summary, competitive moat assessment

**Section 3 — Financial highlights** (table):

| Metric         | Year -2 | Year -1 | LTM |
| -------------- | ------- | ------- | --- |
| Revenue        |         |         |     |
| Net Income     |         |         |     |
| EPS            |         |         |     |
| Gross Margin % |         |         |     |
| ROE            |         |         |     |

**Section 4 — Valuation**:

- Current PE / PB / PS vs industry median
- Historical percentile (if available)
- Implied price target rationale

**Section 5 — Investment conclusion**:

- Sourced analyst views and scenario ranges, with dates and assumptions
- Top 3 catalysts (bull case)
- Top 3 risks (bear case)

## Error handling

| Situation                         | Simplified Chinese                           | Traditional Chinese / English                                                      |
| --------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------- |
| `command not found: longbridge`   | 回退到 MCP；否则提示安装 longbridge-terminal | 回退到 MCP；否則提示安裝 / Fall back to MCP; prompt to install longbridge-terminal |
| `not logged in` / `unauthorized`  | 请运行 `longbridge auth login`               | 請運行 `longbridge auth login` / Run `longbridge auth login`                       |
| `company` subcommand missing data | 从其他子命令补充可用信息，标注缺失字段       | 從其他命令補充，標注缺失 / Supplement from other commands, flag missing fields     |
| Other stderr                      | 仅提供脱敏错误摘要，不静默重试。                         | 僅提供脫敏錯誤摘要，不靜默重試。 / Surface a redacted error summary, no silent retry                               |
