# market-status

```
Market open/close status for each exchange

Example: longbridge market-status

Usage: longbridge market-status [OPTIONS]

Options:
      --format <FORMAT>
          Use json for structured data. Check --help for human-readable formats and defaults.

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
longbridge market-status --format json

# See all options
longbridge market-status --help
```
