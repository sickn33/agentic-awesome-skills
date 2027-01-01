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
| `security` | Static references from nested and top-level guides. Up to 600 package searches across npm, PyPI and MCP, ordered by distinct skill count within each group. | Read the advisory and compare the affected package, version range and actual guidance in each listed skill. P0 flags CVE, malware or compromise language. A reference alone cannot establish exposure. |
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

The two hosted monitors require a fresh, owner-controlled repository variable
`AAS_EXA_PAIR` with the UTC date and allowed cents, e.g. `2027-01-03:1200`.
Check prepaid funds and expiry before granting a pair. Withhold at least $50
for personal use plus a buffer for unmetered calls and other consumers. Never
assume that sponsored credits renew. With no valid grant the reports run without
Exa. Each workflow allows one first attempt on that date and at most five
monthly attempts including dispatches. A rerun, missing current run, unreadable
history or exhausted allocation disables Exa. Keep run history intact.

The pair is capped at $59. Upstream gets one fifth capped at $9, including
up to 80 GitHub summaries. Radar gets the rest capped at $50. The resulting
$295 monthly maximum leaves $5 for separate context requests within $300.
The local CLI retains its own lower defaults. These reservations do not
control other keys, external spending or provider billing. Leave auto recharge off.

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

## Optional private maintenance archive

On a trusted owner machine, configure a dedicated empty Free or Free Extended
project named `aas-maintenance-evidence` in AWS Frankfurt. Keep the CLI signed
in through the operating system keyring. In a private directory
`~/.local/share/aas-maintenance` (0700), create `config.json` (0600) with
`project` and `organization` IDs, exact direct endpoint hostname `host`,
absolute Neon CLI path `cli`, CLI configuration directory `config` and
profile name `profile`. No connection URL, password or Exa key belongs there.
Remove the config to stop updates and remove the private latest.json to stop reads.

On clean trusted main, cycle start attempts a bounded refresh. To refresh
independently run `python3 -I tools/scripts/maintenance_evidence.py`.
Only the five most recent successful main runs per source are considered.
The importer checks repository, workflow, branch, run, artifact and digest.
It skips reruns and disabled reports. It verifies project and free plan before
database access, and uses the CLI connection in memory over HTTPS. Public
report identifiers, fingerprints, priorities and skill IDs are stored for
365 days, pruned on refresh. No pull request content, remote excerpts or
runtime traffic is sent. No privileged credentials are installed in Actions.

The dossier reads a private snapshot with a 14-day source age limit. It shows
up to 30 matches by skill ID, including repeat counts across distinct runs.
Use the run ID to inspect the relevant artifact before acting. Counts are
observations, not confirmations. A partial radar run may omit whole sections.
An unavailable refresh leaves the previous snapshot subject to the same age
limit. Neither availability nor findings affect approval or protected checks.

## Optional related guides

The private dossier can read a 0600 `related.json` in the same private directory.
It contains the UTC observation time `observed`, source commit `sha` and a
`related` object mapping canonical relative skill paths to arrays of candidates
with `id` and lexical cosine `score` in [0,1]. At most three local suggestions
per path are shown for 14 days. The reader runs no remote queries and neither
enables nor depends on paid compute. Verify the source revision, compare the
current guides and check their individual use cases before acting.
