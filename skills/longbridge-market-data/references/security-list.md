# longbridge-security-list

Catalog lookups: the securities of a market (US / HK / CN / SG), and the HK broker_id → name dictionary.

## Subcommands

> Run `longbridge <subcommand> --help` to confirm the current flag spelling and defaults.

| CLI command                                       | Returns                                                                     |
| ------------------------------------------------- | --------------------------------------------------------------------------- |
| `longbridge security-list <MARKET> --format json` | Securities of a market (US / HK / CN / SG) `[{symbol, name_en, name_cn}]`. |
| `longbridge participants --format json`           | HK broker directory `[{broker_id, name_en, name_cn}]`.                      |

> **Scope**: `security-list` takes a market (`US`, `HK`, `CN`, `SG`) and pages with `--page` / `--count`. A `.SG` listing gives symbols and names only; SG real-time quotes are not available via Longbridge Developers.

## Usage rules

- For "how many" questions, use a verified total or count distinct symbols across all pages in a consistent snapshot. Label a single page as partial.
- For broker_id translation, find the matching row instead of dumping the whole directory.
- For "list all stocks" requests, page through `security-list <MARKET>` rather than dumping it, or ask the user to narrow scope (industry, name search).

## CLI

```bash
longbridge security-list US   --format json
longbridge security-list SG   --format json --page 1 --count 50
longbridge participants       --format json
```

## Output

- `security-list`: array of `{symbol, name_en, name_cn}` for the market's securities.
- `participants`: array of `{broker_id, name_en, name_cn}` for HK brokers.

## Error handling

If `longbridge` is missing, fall back to MCP (`security_list`). If an older CLI says _"Only US market is supported for security-list"_, ask the user to update the CLI (`longbridge update`). Other stderr messages must be redacted before summarizing.
