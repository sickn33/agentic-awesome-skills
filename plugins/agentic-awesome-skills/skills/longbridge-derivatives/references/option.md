# option

See: `longbridge option --help`

Subcommands: `quote`, `chain`, `volume`

## Compact option display example

Use the exact provider identifier, including any market suffix, for queries. The example omits root padding and does not describe every adjusted contract.

`<TICKER><YYMMDD><C|P><STRIKE×1000, 8 digits>`

Example: `AAPL240119C00190000` = AAPL, expires 2024-01-19, Call, strike $190.00.

## Two-step option discovery

| User input | Strategy |
|---|---|
| Full OCC symbol | `option quote <symbol>` directly |
| Underlying + expiry + strike + call/put | `option chain <UL> --date <d>` to find OCC code → `option quote` |
| Underlying + window only | `option chain <UL>` to list expiries; ask user to pick |

## Term mapping

| User says | Term |
|---|---|
| call / listed call option | Call option; 认购证 is a warrant, 牛证 is a CBBC |
| put / listed put option | Put option; 认沽证 is a warrant, 熊证 is a CBBC |
| 行权价 / strike | Strike |
| 到期日 / expiry | Expiry |
| 隐含波动率 / IV | Implied volatility |

## Possible output fields

Verify the returned schema. [Chain discovery](https://open.longbridge.com/docs/api/ws-optionchain-strike) may give only strikes and contract identifiers. Fetch entitled quotes for IV and use a supported analytics endpoint for any absent Greeks. Report missing values explicitly.

- `option quote`: IV, delta, gamma, theta, vega, strike, expiry, last, volume, open_interest
- `option chain` (no date): array of `{expiry_date}`
- `option chain --date`: array of `{strike, call_symbol, put_symbol, standard}`
- `option volume`: real-time call / put volume snapshot
