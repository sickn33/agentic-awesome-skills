# longbridge-regulatory-kb

A structured regulatory knowledge base covering the rules, restrictions, and mechanisms investors face across A-shares, Hong Kong, US equity markets, and cryptocurrency — provides a historical checklist. Verify every applicable rule with the governing exchange/regulator and effective date before answering; this is not a current legal or tax reference.

## Mainland China equities (A股规则)

- Identify the Shanghai or Shenzhen main board, STAR, ChiNext or Beijing listing and the exact security. Look up the current exchange rule for the session, listing date, relisting or risk-warning status. IPO exceptions and regular bands require separate checks.
- Distinguish resale eligibility, clearing, cash available for new purchases and cash available for withdrawal. Check ETF and bond eligibility independently.
- For securities lending, check eligibility, current restrictions, availability and contracted fees. Verify tax rates against the applicable Ministry of Finance or State Taxation Administration notice.
- Confirm any trading halt, warning or delisting in the exchange announcement for this security. Historical market-wide circuit breakers and generic years-of-losses tests cannot establish the current rule.

## Hong Kong equities (港股规则)

- Use the [HKEX volatility control FAQ](https://www.hkex.com.hk/Global/Exchange/FAQ/Securities-Market/Trading/VCM?sc_lang=en) to check the covered instrument, trading phase, applicable price band, reference price and cooling period. A single percentage does not cover every security.
- Separate trading eligibility from settlement and broker buying power. Verify the trading calendar, currency, board lot and odd-lot handling. Check eligible securities, covered borrowing and reporting rules before describing short sales.
- Check pre-listing venue, counterparty and settlement terms. Verify the applicable board, listing test, suspension period and issuer notices for listing or delisting questions.
- Verify stamp duty, exemptions, rounding and the effective date with the Inland Revenue Department for each transaction. Distinguish costs for each party from the investor's round trip.
- For insider dealing and disclosure, check the current Securities and Futures Ordinance, filing role, relevant event, exceptions and business-day calendar.

## US equities (美股规则)

Check product, account type, firm policy and applicable date. [FINRA's intraday margin transition](https://syndication.finra.org/content/understanding-new-intraday-margin-requirements) began June 4, 2026 and allows firms to transition through October 20, 2027. Verify which regime the firm uses before describing day-trading restrictions. Never assume a single minimum balance applies universally.

Check initial and maintenance margin separately. Distinguish settlement, Regulation SHO, market-wide circuit breakers and security-specific Limit Up-Limit Down bands. Use the applicable SEC, FINRA, Federal Reserve or exchange rule.

## Tax and digital assets

Identify the jurisdiction, tax year and legal classification before consulting current official guidance. Omit unverified thresholds and personalized tax conclusions.

## CLI (supplementary)

For live trading session status:

```bash
longbridge market-temp --help   # inspect available fields and verify session status with the exchange
```

For symbol-specific board lot or margin tier:

```bash
longbridge static <SYMBOL> --format json   # verify available fields with --help
longbridge static --help
```

## Output

For each regulatory question:

1. Clear rule statement with the governing authority.
2. Only verified thresholds, effective dates, exceptions and units.
3. Consequences of violation / breach.
4. Remaining uncertainty and where to verify the applicable rule.
5. Rules evolve: cite the exact official source and effective date, or mark unverified (CSRC / SFC / SEC / FINRA).

## Error handling

| Situation                             | 简体回复                                                           | 繁體回覆                                                           | English reply                                                                     |
| ------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `command not found: longbridge`       | 监管知识库无需 CLI。如需实时交易状态，请安装 longbridge-terminal。 | 監管知識庫無需 CLI。如需實時交易狀態，請安裝 longbridge-terminal。 | Regulatory KB needs no CLI. For live session status, install longbridge-terminal. |
| Rule not covered                      | 该规则暂未收录，建议查阅 CSRC/SFC/SEC 官网。                       | 該規則暫未收錄，建議查閱 CSRC/SFC/SEC 官網。                       | Rule not yet covered; consult CSRC / SFC / SEC official website.                  |
| User asks for specific account advice | 请咨询持牌财务顾问，本技能仅提供通用规则说明。                     | 請諮詢持牌財務顧問，本技能僅提供通用規則說明。                     | Consult a licensed financial adviser; this skill provides general rules only.     |
