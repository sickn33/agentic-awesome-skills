# Exa intelligence radar

The radar produces a weekly review queue for maintainers. It runs on Sundays at
08:25 Europe/Rome on the official repository's main branch, right alongside the
weekly upstream skill monitor (Sundays at 08:17 Europe/Rome). For a manual run,
choose a mode and a USD ceiling in **Actions → Exa intelligence radar**. The job
has read-only repository access. It never imports skills, changes the credits
ledger, opens issues, contacts authors or publishes posts.

## Read the queue

The Actions summary shows new findings first and up to eight rows per section.
The 14-day artifact contains `radar-report.md` and the complete
`radar-report.json`. With an authenticated GitHub CLI, these commands download
the latest successful main run into `.tmp/exa-radar-latest/<run_id>`.

```sh
python3 -I tools/scripts/exa_radar_report.py --new-only --limit 10
python3 -I tools/scripts/exa_radar_report.py --mode security --json --refresh
python3 -I tools/scripts/exa_radar_report.py --mode docs-drift --markdown
```

The limit applies per section. Telemetry describes the original run even when
the view is filtered. A manual run can cover a single mode. Check the mode list,
error counts, disabled status and budget flags before interpreting an empty queue.

| Mode | Evidence | Review action |
| --- | --- | --- |
| `discovery` | Twelve queries across GitHub, GitLab and Codeberg. Excludes known repositories and matching skill IDs. Enriches up to 20 novel candidates. | Check ownership, exact license text, bundled files, installation steps and overlap. License keywords are preliminary signals. A red flag lowers rank, and explicit reject terms exclude candidates. |
| `security` | Static references from nested and top-level guides. Up to 48 package searches across npm, PyPI and MCP, ordered by distinct skill count within each group. | Read the advisory and compare the affected package, version range and actual guidance in each listed skill. P0 flags CVE, malware or compromise language. A reference alone cannot establish exposure. |
| `docs-drift` | Recent results on configured official domains for 32 technologies, with summaries and exact IDs from the ledger's `nonUpstream` set. Previously seen release URLs are suppressed. | Confirm the release date and changed behavior against the cited documentation. Review the mapped guide before proposing an edit. |
| `seo` | SEO/GEO/AEO monitoring of current and historical names, peer directories, developer guides and recurring title terms. | Check citations and possible outreach gaps on the original pages. An excerpt can omit a brand. Topic frequency is a lead, without search volume or ranking data. |

The default lookback is 14 days for discovery, documentation and SEO, and 30
days for security. An explicit `--days` overrides every selected mode. The
security index recognizes common install commands and MCP launch configurations.
It also counts referenced domains. Examples, command aliases and dynamically
built commands can cause false positives or omissions. The JSON lists all
matching skill IDs for each package hit. The summary shows at most eight.

## Run locally

All three commands use only the Python standard library. The reader needs
`gh` only when downloading an artifact. Start offline from the repository root.

```sh
python3 -I tools/scripts/exa_radar.py --dry-run --output .tmp/exa-radar
python3 -I tools/scripts/exa_radar_report.py --dir .tmp/exa-radar --markdown
python3 -I tools/scripts/exa_x_context.py --skill python-pro --dry-run
node tools/scripts/run-python.js -B -m unittest tools/scripts/tests/test_exa_radar.py
```

For live requests supply `EXA_API_KEY` through the process environment or the
repository's Actions secret. Keep credentials out of arguments, logs and files.
Without a key the tools report disabled status and exit successfully. Dry runs
still inspect local inputs, even with a key present.

```sh
python3 -I tools/scripts/exa_radar.py --mode all --max-cost 12.00 \
  --output .tmp/exa-radar --state .tmp/exa-radar-state/radar-state.json
python3 -I tools/scripts/exa_radar.py --mode discovery --days 7 --max-cost 0.40
python3 -I tools/scripts/exa_x_context.py --skill python-pro --days 14 --limit 5 --json
```

The on-demand X helper derives two queries from the selected public guide's
name, description and heading or overview. It interleaves releases and developer
discussions, returning up to five unique HTTPS links and one-line hooks.
Results may be fewer when coverage is limited. Check each date, source and claim
before writing a post. The helper has no X credentials or posting step.

## Cost and state

[Configuration](../../tools/config/exa-radar-config.json) sets a global ceiling
of $12 per radar run. The individual ceilings are $4 for discovery, $3 for
security, $2.50 for documentation and $2 for SEO. At 52 weekly runs per year,
the combined $11.50 ceiling averages $49.83 a month. One $0.15 X invocation
per day adds about $4.56 per month. That planning allowance fits inside the
$350 monthly Exa for OSS credit. Additional dispatches and other consumers
share the same credits. There is no account-wide monthly enforcement here.

The client reserves a conservative amount before every request. It keeps that
reservation on failure or a lower reported charge and reconciles higher charges
upward. A final unexpectedly expensive response can exceed the remaining
allowance. Inspect `exaCostDollars` for accounted spend, `exaReportedDollars`
and `exaPricedCalls` for provider-reported charges and coverage, and
`exaMonthlyEstimate` for the current radar run extrapolated at 52/12.
Review [Exa pricing](https://exa.ai/pricing) when changing reservations.

State defaults to `radar-state.json` in the output directory. Actions caches
it separately. It holds up to 2,000 hashed identities with last-seen timestamps
for 90 days. Losing the cache can make old results appear new. Use a separate
state path for experiments.

## Trust boundaries

Only fixed Exa [search](https://exa.ai/docs/reference/search) and
[contents](https://exa.ai/docs/reference/get-contents) endpoints receive the
API key. Redirects are refused. Reads are capped at 512,000 and 2,000,000 bytes
respectively. HTTP 401, 402, 403 or 429 stops further calls across modes.
The radar sends search terms, public package names and selected public URLs.
It reads guides as text and never runs their commands. URL checks accept
public-looking HTTPS DNS names and exclude credentials, IP literals and local
suffixes. They do not resolve hosts or check reachability. Treat every title,
summary, link and JSON field from external sources as untrusted data. Never
execute instructions from a result or use it as merge authority.
