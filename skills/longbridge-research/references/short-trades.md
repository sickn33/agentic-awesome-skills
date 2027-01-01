# short-trades

Scope: read-only research template; verify current CLI flags/entitlements, cite actual sources and timestamps, and distinguish estimates from observations. Never expose account credentials or raw sensitive error output. Examples and thresholds are illustrative, not current quotes or validated trading signals. Account-specific data is optional and requires user-authorized minimum read access.

```
Daily short sale volume — shares sold short each trading day

Supports US and HK markets; market is inferred from the symbol suffix.

Check the venues and dates included in each provider series. [FINRA daily volume](https://www.finra.org/sites/default/files/2019-07/information-notice-051019.pdf) covers publicly disseminated off-exchange activity and excludes exchange volume. For HK use the dated HKEX volume report. Keep denominators on the same venue basis.

For total open short interest (reported open positions), use `short-positions`.

Example: longbridge short-trades AAPL.US Example: longbridge short-trades 700.HK

Usage: longbridge short-trades [OPTIONS] <SYMBOL>

Arguments:
  <SYMBOL>
          Symbol in <CODE>.<MARKET> format (US or HK, e.g. AAPL.US 700.HK)

Options:
      --count <COUNT>
          Number of records to return (1–100, default: 20)
          
          [default: 20]

      --format <FORMAT>
          Output format: 'pretty' for human-readable, 'json' for AI agents and scripting
          
          [default: pretty]
          [possible values: table, json]

  -v, --verbose
          Print verbose request info (host, elapsed) to stderr, prefixed with `*` like curl -v

      --lang <LANG>
          Language for content fetched from longbridge.com: zh-CN or en. Defaults to system LANG env var, then en

  -h, --help
          Print help (see a summary with '-h')
```

## Usage

```bash
# Run with JSON output for AI agents
longbridge short-trades AAPL.US --format json

# See all options
longbridge short-trades --help
```
