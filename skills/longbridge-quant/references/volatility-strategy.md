# longbridge-volatility-strategy

Computes 20-day and 60-day historical volatility (HV) for a stock, ranks the current level as a percentile over the trailing year, identifies the vol regime (low / normal / high), and explains what historical volatility alone can establish.

## Workflow

1. Fetch 272 completed closes for 252 rolling 20-return estimates: `longbridge kline <SYMBOL> --period day --count 272 --format json`
2. Compute daily log-returns: `r_t = ln(close_t / close_{t-1})`
3. HV20 = sample std of last 20 returns × √252; HV60 = sample std of last 60 returns × √252
4. HV percentile: rank current HV20 among all rolling-20 HV values in the 252-day window
5. Regime:
   - HV percentile < 25% → 历史波动率处于低位区间，期权价格还需结合当前隐含波动率及报价 / HV at low percentile — describe the historical regime; option premiums require current implied volatility and prices
   - HV percentile > 75% → 历史波动率处于高位区间，不能仅据此判断期权价格或卖出策略的吸引力 / HV at high percentile — describe the historical regime; do not infer option premium or short-vol attractiveness from HV alone
   - Otherwise → Neutral — vol is within normal historical range
6. Output the table below and a 2–3 sentence description of the current vol environment

Use consistent sample standard deviations (ddof=1) and state the annualization convention. At least 21 closes are needed for HV20, 61 for HV60 and 272 for the full percentile window. Compute locally in Python (inline, no scripts/ needed for simple numpy/pandas math). If numpy is unavailable, use Python statistics.stdev on log returns. Parkinson is a separate high-low range estimator, not a close-to-close fallback.

## CLI

```bash
# Run --help first to confirm flag names
longbridge kline --help

# Fetch 272 daily candles
longbridge kline <SYMBOL> --period day --count 272 --format json
```

The JSON array returns rows with fields `time`, `open`, `high`, `low`, `close`, `volume`.

## Output

| Metric        | 简体           | 繁體           | English                   |
| ------------- | -------------- | -------------- | ------------------------- |
| HV20          | 20日历史波动率 | 20日歷史波動率 | 20-day HV                 |
| HV60          | 60日历史波动率 | 60日歷史波動率 | 60-day HV                 |
| HV Percentile | 波动率百分位   | 波動率百分位   | HV Percentile             |
| Regime        | 波动率状态     | 波動率狀態     | Vol Regime                |
| Signal        | 波动率环境参考 | 波動率環境參考 | Vol Environment Reference |

Present results as a compact table followed by a description of the current vol environment and relevant strategy characteristics. Cite data source as **Longbridge Securities** / **数据来源：长桥证券** / **數據來源：長橋證券**.

> 以上内容仅供参考，不构成投资建议。投资决策请结合自身风险承受能力独立判断。/ The above is for reference only and does not constitute investment advice.

## Error handling

| Situation                        | 简体回复                                  | 繁體回復                                  | English reply                                               |
| -------------------------------- | ----------------------------------------- | ----------------------------------------- | ----------------------------------------------------------- |
| `command not found: longbridge`  | 回退到 MCP 或提示安装 longbridge-terminal | 回退到 MCP 或提示安裝 longbridge-terminal | Fall back to MCP or ask user to install longbridge-terminal |
| `not logged in` / `unauthorized` | 请运行 `longbridge auth login`            | 請執行 `longbridge auth login`            | Run `longbridge auth login`                                 |
| Insufficient data (< 61 candles) | 数据不足，无法计算60日波动率              | 數據不足，無法計算60日波動率              | Not enough data for HV60                                    |
| Other stderr | 脱敏后概述 | 去識別後摘要 | Summarize after removing secrets and private account information. |
