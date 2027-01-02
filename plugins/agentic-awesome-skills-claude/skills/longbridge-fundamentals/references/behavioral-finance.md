# longbridge-behavioral-finance

Compare behavioral finance hypotheses with historical price and volume observations. These observations cannot establish the motives of investors.

## Bias catalogue and observations

### 1. Overreaction (过度反应)

**Theory**: Investors overweight recent bad/good news, pushing prices beyond fundamental value. De Bondt & Thaler (1985).

**Signal**: Long-term reversal. Historical reversal findings depend on sample and horizon; a 30–50% fall does not establish subsequent outperformance.

**Detect**:

```bash
longbridge kline AAPL.US --period day --count 253 --format json
```

For a 252-session return use 253 adjusted closes. A calendar year can differ. Align peer dates and corporate actions, specify the comparison window and check subsequent outcomes separately.

### 2. Underreaction (反应不足)

**Theory**: Investors are slow to update beliefs; price drifts gradually toward fair value after earnings surprises.

**Signal**: Post-earnings announcement drift (PEAD). A positive surprise may be followed by drift in some historical samples; this is not a buy rule or a forecast.

**Detect**: Use `longbridge-earnings` to identify beats. Track price drift with `longbridge kline AAPL.US --period day --count 60`.

### 3. Disposition Effect (处置效应)

**Theory**: Investors sell winners too early and hold losers too long (Shefrin & Statman, 1985).

**Market impact**: Examine whether selling near prior highs is consistent with the hypothesis.

**Detect**: Capital-flow aggregates do not identify retail profit-taking or investor motives; assess alternative explanations.

```bash
longbridge capital <SYMBOL> --format json
```

### 4. Anchoring Bias (锚定效应)

**Theory**: Investors anchor to arbitrary reference prices (52-week high, IPO price, round numbers).

**Signal**: Test whether past breakouts persisted in the selected sample. Include reversals.

**Detect**: Fetch 52-week high from `longbridge calc-index <SYMBOL> --format json` or static data.

### 5. Herding (羊群效应)

**Theory**: Investors follow the crowd, amplifying trends beyond fundamentals.

**Signal**: Inspect abnormal volume, price acceleration and consensus clustering. Compare them with news and index changes.

**Detect**:

```bash
longbridge market-temp --format json          # Market sentiment index 0-100
longbridge capital <SYMBOL> --format json     # Capital flow concentration
```

If market temperature > 80 and a single sector dominates capital inflow then investigate concentration and competing explanations.

### 6. Overconfidence (过度自信)

**Theory**: Investors overestimate precision of their forecasts, leading to under-diversification and excess trading.

**Market impact**: High turnover in bull markets; individual stocks show higher volatility than fundamentals justify.

**Detect**: Turnover rate spike from `longbridge quote <SYMBOL> --format json` (turnover_rate field).

## Workflow

1. Identify which bias the user is asking about (or scan all six).
2. Fetch relevant data (kline / market-temp / capital flow).
3. Compare the pattern with several hypotheses, including no bias.
4. Quantify signal strength: magnitude, duration, persistence.
5. Report uncertainty and disconfirming evidence. Keep the exercise descriptive.

## CLI

```bash
longbridge kline --help
longbridge market-temp --help
longbridge capital --help

longbridge market-temp --format json
longbridge kline <SYMBOL> --period day --count 60 --format json
longbridge capital <SYMBOL> --format json
```

## Output

Present:

1. Identified bias and academic basis.
2. Observable evidence from Longbridge data (specific numbers).
3. Observation window, comparison group and limitations.
4. Risks: when the bias does not persist (e.g. mean-reversion fails in trending markets).
5. State that the observations do not support individual trading decisions.

## Error handling

| Situation                       | 简体回复                                           | 繁體回覆                                     | English reply                                                        |
| ------------------------------- | -------------------------------------------------- | -------------------------------------------- | -------------------------------------------------------------------- |
| `command not found: longbridge` | 请安装 longbridge-terminal 或检查 MCP 配置。       | 請安裝 longbridge-terminal 或檢查 MCP 配置。 | Install longbridge-terminal or check MCP config.                     |
| stderr: `not logged in`         | 请运行 `longbridge auth login`。                   | 請執行 `longbridge auth login`。             | Run `longbridge auth login`.                                         |
| Insufficient price history      | 历史数据不足，无法可靠识别偏差信号，请延长观察期。 | 歷史數據不足，請延長觀察期。                 | Insufficient history to identify bias reliably; extend the lookback. |
