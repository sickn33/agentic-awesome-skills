# Financial Calendar Tracking & Insights

Build a dated, sourced timeline of public events for the requested markets. This procedure works without a brokerage account. Never request a login to generate a public calendar.

## Choose the window

Use the requested dates and time zone. If the range is unspecified, state the chosen range, for example today and the next two calendar days. Show start and end dates explicitly. Check closures and half-days against each exchange calendar. Keep any next-session context separate from the requested range.

## Collect and reconcile events

1. Prefer the issuer, exchange or agency announcement. With approved Longbridge access, check `longbridge finance-calendar --help` for current date and market filters. Query only the necessary public events. Respect costs and pagination limits.
2. Collect the requested earnings releases, dividend dates, macro releases, splits, IPOs or closures. Distinguish announcement, record, ex-dividend and payment dates. Label estimates, postponements and unknown times. Cite the applicable issuer or exchange terms before discussing eligibility.
3. For personalization, prefer a supplied list of tickers. Access only the particular watchlist or holdings the user explicitly authorized for this request. Keep account identifiers, quantities and balances private. Do not send the list to a search service. Apply tags locally. Missing account access leaves a public calendar with a clear coverage note.
4. Sort by instant, retain the original time zone and deduplicate by issuer, event and reporting period. If a date changes, cite the most recent authoritative update and explain the change. Keep completed results separate from future events.
5. For comparisons use like periods, currencies and definitions. Compare reported results with estimates timestamped before publication. Separate market movements from the possible causes. Cross-market price differences require compatible timestamps, FX, share ratios, costs and settlement terms. Do not infer a trading opportunity from a spread alone.

## Example layout

| Local date and time | Event | Status | Scope | Source and retrieval time |
| --- | --- | --- | --- | --- |
| Date, zone, time pending | FY results | Estimated | Public | Issuer calendar and timestamp |

For a key event, add the affected metric and a reason it matters. For a reported release, show the prior estimate, actual value and comparison basis. Include only requested context, verified sources, coverage gaps and the actual date range. If no events could be verified, say what was checked. Keep the output informational and omit price predictions and trading instructions.
