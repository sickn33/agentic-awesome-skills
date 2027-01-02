# shift-handover CLI cheatsheet

Every command accepts `--root <dir>` (default `.handover`). Install with `pip install shift-handover`; from a source checkout use `python -m handover` instead of `handover`.

## Three common flows

### A. Hand a session over (single agent, two sessions)

```bash
handover init
handover worklog open t-123 --goal "ship the parser" --accept "pytest -q green"
handover worklog checkpoint t-123 --phase build \
  --did "wrote parser, 4 cases pass" \
  --next "add error-path cases" --next "run pytest -q" \
  --file src/parser.py
handover worklog capsule t-123          # paste into the next session's prompt
```

Next session:

```bash
git status
handover worklog show t-123            # timeline, one line per shift
handover worklog brief t-123           # short context block before writing a checkpoint
handover worklog list                  # all open tasks
```

### B. Several workers on one repo

```bash
handover add "run tests" -- python -m pytest -q      # enqueue (argv form, no shell)
handover add "lint" --shell "ruff check ."           # or a shell string
handover add "deploy" --depends-on t-1a2b3c4d -- ./deploy.sh   # claimable only after that task is done
handover run --max-parallel 2 --max-per-day 40       # supervise a shift
handover stats
handover journal tail -n 20
handover drain                                        # stop claiming new work, let running finish
handover resume                                       # clear the drain flag
```

Before editing shared files: `handover lock --wait 30` … edit … `handover lock --release`.

### C. Push with proof

```bash
handover push                       # verified push: ok only if ls-remote SHA == HEAD
handover push --retry               # retry anything parked in .handover/outbox/
handover push --proxy http://127.0.0.1:7890
```

## Meta

| Command | What it does |
|---|---|
| `handover --version` / `handover version` | print `handover <version>` from the installed package metadata (`importlib.metadata`; falls back to the in-tree version in a bare checkout); does not create `.handover/` |

## Worklog (handover capsules)

| Command | What it does |
|---|---|
| `handover worklog open <task> [--title T] --goal G [--accept A ...] [--base-commit SHA]` | open (or refresh) a task card; re-opening keeps passed-in fields |
| `handover worklog checkpoint <task> --phase P --did D --next N [--next N ...] [--file F ...] [--blocker B ...] [--platform NAME]` | append a shift segment; requires `--did` and ≥1 `--next` |
| `handover worklog capsule <task> [--max-chars N] [--json]` | render the prompt for the successor (exit 1 if no record) |
| `handover worklog brief <task> [--max-chars N]` | shorter context block — goal, status, what the last shift did, files, next step (exit 1 if no record) |
| `handover worklog show <task>` | timeline, one line per shift |
| `handover worklog list` | tasks with status ≠ done/closed |

## Queue and scheduler

| Command | What it does |
|---|---|
| `handover init` | create `.handover/` |
| `handover add <title> -- <argv...>` / `--shell "cmd"` / `--lane L --priority N --max-attempts N --cwd DIR --payload '{"k":"v"}'` | enqueue a task; prints the id |
| `handover add <title> --depends-on ID [--depends-on ID2 ...] -- <argv...>` | enqueue a task that stays unclaimable until every `ID` is `done`; unknown ids are rejected (exit 2, `ADD_INVALID`) |
| `handover list [--status S] [--lane L] [--limit N]` | list tasks; tasks with dependencies show `deps=…` and, while pending, `(waiting on …)` |
| `handover stats` | queue + scheduler stats (JSON), including `blocked` (pending tasks with unmet deps) and `ready` (claimable right now) |
| `handover run [--max-parallel N] [--max-per-day N] [--lease S] [--timeout S] [--lanes a,b] [--once]` | run a shift; `--once` runs sequentially and exits |
| `handover drain` / `handover resume` | set / clear the stop file |
| `handover journal tail [-n N]` | last journal records |
| `handover journal health` | count bad lines vs event lines |
| `handover report [--since 24h] [--json]` | Markdown shift report from journal + worklogs for a window (`30m`/`24h`/`7d`/`all`); open/blocked tasks included |
| `handover doctor [--json]` | read-only state health check: state dir, worklog JSON, expired leases, dependencies (blocked forever / unknown ids), stale/unreadable lock, unsent push outbox, pending `notify_outbox` retries (count + oldest created time/host/last error, URLs redacted, run `handover notify --retry --webhook URL`), journal — 8 checks, PASS / WARN / FAIL per check, exit 1 on any FAIL |

## Notify (Feishu custom bot / generic JSON webhook)

| Command | What it does |
|---|---|
| `handover notify --webhook URL [--event ACTION ...] [--since 24h]` | send matching journal events (default `done,fail,drain`; `--event` repeatable or comma-separated; `all` = every action) from the window to a webhook; prints nothing to send and exits 0 when no event matches |
| `handover notify --webhook URL --event test` | send a fixed ping without reading the journal |
| `handover notify --webhook URL --event done [--secret S]` | Feishu signing secret for bots with signature verification (`HANDOVER_NOTIFY_SECRET` env works too); `--provider feishu\|generic` overrides host detection |
| `handover notify --webhook URL --event done --dry-run` | print the exact JSON payload; no network, no state directory, no audit record |
| `handover notify --webhook URL --json` | machine-readable result (`ok`, `sent`, `status`, `code`, `error`, `retryable`, `outbox_id`, `events`, …) |
| `handover notify --retry --dry-run` | list entries parked in `notify_outbox/` by retryable failures (id, provider, host, attempts, last error, text preview) without sending; `--webhook` not needed |
| `handover notify --retry --webhook URL [--secret S]` | resend each parked entry oldest first: delivered → removed + `notify` audit (`retry #N from notify_outbox <id>`); still failing → kept, `attempts` +1; other host → skipped; signed Feishu entry needs `--secret` again and is re-signed with a fresh timestamp |

Exit codes: `0` sent or nothing matched (or retry delivered everything / nothing pending), `1` rejected by the provider (`NOTIFY_FAILED …` — Feishu returns HTTP 200 with a non-zero `code` such as 19021/19024/11232; a retryable failure is parked in `notify_outbox/` and the message says so), `2` invalid input (`NOTIFY_INVALID …`, including a missing `--webhook` on a normal send or on `--retry` when entries are pending). Feishu limits: 100 messages/minute, 5/second, body ≤ 20 KB — one run sends one batched message. The webhook URL and secret are never printed or written to the journal, and neither is stored in `notify_outbox/` (only the host name).

## Locks

| Command | What it does |
|---|---|
| `handover lock [--wait S] [--by NAME]` | acquire the repo write lock; prints `LOCK_TIMEOUT` and exits 1 if busy; a stale or unreadable lock is reclaimed and recorded in history (`reason: stale\|unreadable`) |
| `handover lock --release` | release (only the token holder can) |

## Channels (platform + account + device routing)

| Command | What it does |
|---|---|
| `handover channel add <id> [--weight W] [--cost C] [--quota N]` | register a channel |
| `handover channel list` / `select` | list channels / pick the next one |
| `handover channel report <id> --ok` / `--rate-limited --retry-after S` / `--error MSG` | record an outcome (updates score and cooldown) |
| `handover channel pause <id>` / `--off` | pause / unpause |
| `handover channel enable <id>` / `--off` | enable / disable |

## Environment set for child processes (`handover run`)

- `handover_TASK` — task id
- `handover_SLOT` — slot number
- `handover_CAPSULE` — path to the capsule written for this task

## Python API (for what the CLI does not expose)

```python
from handover import Queue, Scheduler, SchedulerConfig
from handover.worklog import Worklog

q = Queue(".handover/queue.db")
dep = q.add("build", ["python", "-m", "pytest"])
child = q.add("deploy", ["./deploy.sh"], depends_on=[dep])   # claimed only after `dep` is done
q.blockers(child)       # dependency ids that are not done yet
Scheduler(q, config=SchedulerConfig(max_parallel=2)).run()

w = Worklog(".handover/worklog", repo=".")
w.close("t-123", summary="parser shipped, tests green")   # no CLI subcommand for close
```
