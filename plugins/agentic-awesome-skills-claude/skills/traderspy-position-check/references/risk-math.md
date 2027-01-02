# Risk math for position checks

Entry, side and leverage come from the user; verify the exchange mark, contract, multiplier and timestamp independently. Use positive prices and linear contracts for these examples.

## P&L

- Price move % = (mark − entry) / entry × 100, sign-flipped for a SHORT.
- Return on margin % ≈ price move % × leverage (isolated margin; for cross margin the same figure
  describes the position, not the account).
- Unrealized P&L in USD needs the size; compute it only when the user gave one, and say so.

## Liquidation

- Reference only, using the current liquidation price the exchange shows → distance % = |liq − mark| / mark × 100.
- If no exchange liquidation price is supplied, report it as unavailable. Leverage alone is insufficient: collateral mode/balance, contract type, fees, maintenance tiers and other positions affect liquidation.

Under cross margin, the displayed level can change with the rest of the account. A distant liquidation level does not make a position safe.

## Stop sanity

- Stop distance % = |stop − mark| / mark × 100.
- In ATRs = |stop − mark| / ATR(14) when ATR is positive on the timeframe the user trades (use the 4h if unstated).
  ATR is a historical volatility measure, not a probability or guarantee that a stop is safe; compare only matching instrument/timeframe data.
- Reward-to-risk = |target − mark| / |stop − mark| only for a nonzero stop gap and appropriately oriented target and stop.

## Funding

- Per-day cost ≈ (`funding.ratePct` / 100) × 3 (only when the contract settles every 8 hours) × notional; a positive rate is paid
  by longs to shorts. State the assumed fixed rate, interval and notional.
- `avg3dPct` says whether today's rate is typical.

## Reading the chart against the position

- Same-side confluence (a LONG with 1h/4h/1d bullish) → record the observed signals and the remaining uncertainty. Direction risk persists.
- Opposite-side confluence → the chart is against it; name the level that would have to reclaim.
- Mixed → identify which timeframe is the user's and lead with that one.
- Nearest level against the position vs stop: if the stop is beyond a well-touched support (for a
  long), the plan has structure; if it sits above it, note that the level may be tested first.

## Worked example

LONG ETH 10x cross, entry 2,434, mark 2,534, liq 2,290, stop 2,380, ATR(4h) 62, funding
+0.002%/8h, OI regime `new_longs`, top traders 55% long.

- Price move +4.1%, simplified initial-margin estimate ≈ +41% before fees and funding.
- Exchange liquidation reference 9.6% away at the observation time.
- Stop 6.1% / 2.5 ATR away, with no inference about future volatility.
- Funding ≈ 0.006% of notional/day at this fixed rate/interval; annualization is arithmetic, not a prediction, and is not margin APR.
- Chart 4h bullish, 1d neutral → mixed; the 4h is doing the work.
- Derivatives: new longs entering; leaders lean long only mildly (55%).
- Thesis check: the position needs the 4h uptrend to hold; a 4h close below the nearest support
  (say 2,470) would put the stop in play; above 2,600 resistance the next level is …
- Scenarios: at 2,470 → +1.5% on price (+15% on margin); at 2,380 (stop) → −2.2% / −22%; at 2,290 the original reference would be reached if unchanged. Confirm current account conditions separately.

Reported as facts and scenarios — no instruction about what to do.
