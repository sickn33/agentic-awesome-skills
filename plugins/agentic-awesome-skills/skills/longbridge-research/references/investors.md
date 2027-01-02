# longbridge-investors

Scope: read-only research template; verify current CLI flags/entitlements, cite actual sources and timestamps, and distinguish estimates from observations. Never expose account credentials or raw sensitive error output. Examples and thresholds are illustrative, not current quotes or validated trading signals. Account-specific data is optional and requires user-authorized minimum read access.

Prompt-only skill. Provides a **fund-manager–centric** view of SEC 13F filings via the Longbridge CLI — who the biggest players are, what a specific manager holds, and how their portfolio changed quarter over quarter.

Use the [SEC Form 13F guidance](https://www.sec.gov/rules-regulations/staff-guidance/frequently-asked-questions-about-form-13f). Disclosures cover reportable holdings, exclude short positions and may be amended. Do not equate reported value with total assets under management or infer a trade date from quarter-end changes.

## CLI

Run `longbridge investors --help` to verify exact flags before use. Common calls:

```bash
# Top-50 active fund managers by AUM (includes CIK for each)
longbridge investors --format json

# Reported holdings for a specific manager
longbridge investors <CIK> --format json
longbridge investors 0001067983 --format json    # Berkshire Hathaway (Buffett)
longbridge investors 0001364742 --format json    # BlackRock

# Limit to top N positions by market value
longbridge investors <CIK> --top 20 --format json

# Quarter-over-quarter holding changes
longbridge investors changes <CIK> --format json
longbridge investors changes 0001067983 --format json

# Help
longbridge investors --help
```

Well-known CIKs (verify via the top-50 list first):

| Manager                      | CIK        |
| ---------------------------- | ---------- |
| Berkshire Hathaway (Buffett) | 0001067983 |
| BlackRock                    | 0001364742 |

## Workflow

1. **Identify intent**: ranking → run `investors`; portfolio snapshot → run `investors <CIK>`; changes → run `investors changes <CIK>`.
2. **Resolve CIK** if not provided: run `longbridge investors --format json` to get the top-50 list and find the matching manager's CIK.
3. **Fetch data** concurrently where possible.
4. **Present results**:
   - Ranking: table of rank / manager name / AUM / CIK.
   - Portfolio snapshot: table of symbol / shares / market value / % of disclosed holdings. Note filing date and reporting period.
   - Changes: group by action (NEW / ADDED / REDUCED / EXITED); show symbol, shares delta, value delta.
5. Cite **Longbridge Securities / SEC 13F**; add disclaimer.

## Output

**Ranking** — label the metric, date, reported holdings value and any separate AUM source.

**Holdings** — report manager, CIK, quarter end, filing date and amendments. For each security give shares, reported value, currency and percentage of disclosed holdings only.

**Changes** — compare like securities and reporting entities. Identify adjustments for splits, mergers, amended filings and confidentiality. State which changes remain unexplained.

⚠️ 13F 为季度披露，注明报告期与申报日期，仅供参考。
⚠️ 13F 為季度披露，註明報告期與申報日期，僅供參考。
⚠️ Check the actual filing date. The usual deadline is 45 days after quarter end. For reference only.

## Error handling

| Situation                       | 简体中文回复                                                                | 繁體中文 / English                                                                                                   |
| ------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `command not found: longbridge` | 回退到 MCP；如也不可用，请安装 longbridge-terminal。                        | 回退到 MCP；如也不可用，請安裝 longbridge-terminal。/ Fall back to MCP; if unavailable, install longbridge-terminal. |
| `investors` returns empty       | "暂无 13F 数据，CIK 可能有误，请用 `longbridge investors` 列出前50名确认。" | "暫無 13F 數據，請確認 CIK。" / "No 13F data — verify CIK via `longbridge investors`."                               |
| CIK not found in top-50 | 请核对 SEC EDGAR。 | 請核對 SEC EDGAR。/ Check EDGAR for the reporting entity. A top-50 list is incomplete. |
| Other stderr                    | 仅提供脱敏错误摘要，不静默重试。                                              | 僅提供脫敏錯誤摘要，不靜默重試。/ Surface a redacted error summary — do not retry silently.                                                            |
