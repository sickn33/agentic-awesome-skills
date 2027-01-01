# Dispatch and poll

`scripts/relay.mjs` wraps omp's non-interactive JSON print mode, captures its event stream, and
writes a `result.json`. Run one command, then read one file.

## Before the first run

```bash
command -v omp
omp --version
omp models            # list models this install can run; then pass one id as --model
# omp models --json   # machine-readable catalog
# omp models find sonnet
```

Do **not** run `omp --list-models`. That flag is a hard error.

Verify the trusted installation and support for all flags below with `omp --help`. Authenticate with `/login` inside omp
(subscription providers) or an API-key environment variable; omp stores credentials in `~/.omp/`.

## Dispatching

```bash
node "<skill-dir>/scripts/relay.mjs" --brief brief.txt --cd /path/to/repo
```

`<skill-dir>` is the installed folder containing this skill's `SKILL.md`.

| Flag | Effect |
| --- | --- |
| `--brief <file>` | Brief path. Omit it to read the brief from stdin. |
| `--cd <dir>` | Working root and child process cwd (default: current directory). |
| `--lane <name>` | Fleet lane from `delegate-setup` config. Applies that lane's dials; fails if the lane's `implementer` is not this relay. Explicit dial flags win. A lane `effort` value becomes `--thinking`. |
| `--provider <name>` | omp `--provider` (default: omp's own default). Token-validated. |
| `--model <pattern>` | omp `--model` id or fuzzy pattern (default: omp's own default). Token-validated: letters, digits, `. _ : / -`. Pick the value from `omp models`, not from memory. |
| `--thinking <level>` | omp `--thinking`: `off`, `auto`, `minimal`, `low`, `medium`, `high`, `xhigh`, or `max`. |
| `--session <id>` | Resume a specific omp session (`--session` / `--resume`); send only the delta brief. A value is required — bare `--resume` would open omp's picker and hang. |
| `--resume-last` | Continue the most recent omp session for this cwd (`omp --continue`); send only the delta brief. |
| `--read-only` | Restrict omp to `--tools read,grep,glob`. |
| `--allow-write` | Opt in to authorized edits. Conflicts with read-only requests and lanes. |
| `--timeout <dur>` | Relay watchdog (default: `30m`; h/m/s strings). The relay does not forward omp's `--max-time`. |
| `--out-dir <dir>` | New nonexistent directory whose parent exists; existing directories refused (default: a fresh private temporary directory). |
| `-h`, `--help` | Print the relay's header help. |

`--session` and `--resume-last` are mutually exclusive. The child cwd pins the workspace; omp's
`--cwd` is not passed. omp has no sandbox, so reachability is simply the filesystem.

Read-only mode is the default. Keep the host sandbox and a reviewed profile with MCP disabled in both modes. Resolve session identity independently.
The relay never forwards `--api-key`.

## Artifacts and result fields

Artifacts live outside the repo by default, so they do not appear in `touchedFiles`; an
`--out-dir` inside the worktree can make the artifacts appear there:

- `brief.txt` - the exact brief.
- `events.jsonl` - raw omp stdout events (the session header, then every agent event).
- `final.txt` - assistant text joined with a blank line between chunks; absent if none was emitted.
- `stderr.txt` - complete stderr.
- `result.json` - the stable `delegate-relay.result.v1` contract.

`result.json` fields:

- `schema`, `tool` (`"omp"`), `status` (`completed` | `failed` | `timeout` | `aborted` | `omp_unavailable`), `exitCode`, and
  `signal` (`null` unless the child died on a signal).
- `workdir`, requested `provider`/`model`/`thinking`, `projectTrusted`, `readOnly`, `yolo`, `resumed`, `ompVersion`,
  `sessionId`, `startedAt`, and `finishedAt`.
- `actualProvider`, `actualModel`, `usage`, and `stopReason` from omp's final assistant event.
- `briefPath`, `finalPath`, `eventsPath`, and `stderrPath`.
- `sessionId` - parsed from the JSON stream's `session` header. Resume with `--session <id>`.
  Note: `--continue` may mint a new session id for the continued run; the result always reports
  the id of the run that just happened.
- `finalMessage` - assistant text parts joined with `"\n\n"`; tool calls and tool results are
  excluded.
- `touchedFiles` - `git status --porcelain` lines for the **final working tree under `--cd` only**,
  not an attribution of omp's edits: anything already dirty before dispatch shows up too. Dispatch
  from a clean tree when you want the list to read as "what omp changed". `null` means git could
  not report; `[]` means git ran and the tree is clean.
- `stderrTail` - the last 20 non-empty stderr lines on any run that did not complete (`failed`,
  `timeout`, `aborted`), except a launch failure, which reports `failed` with no `stderrTail`.
- `error` - present for launch failures, preflight failures, when the relay watchdog fires
  (`timeout`), and on an `aborted` run.

omp's stream carries thinking and message-update events the relay archives but does not parse.

## Waiting for completion

The relay blocks. Use the orchestrator's background-command facility, or background it in a
shell and poll for `result.json`. The run is done only when the process exits and the file
contains a `status`. The result file is replaced atomically so normal polling does not see a partial JSON document. Logs and briefs may contain sensitive content; store them privately with an appropriate retention policy.

A pre-run usage error exits 2 and writes no result. A missing `omp` exits 127 and writes
`status: "omp_unavailable"`.

## When a run misbehaves

- **`status: "omp_unavailable"` (exit 127):** install omp (`bun install -g @oh-my-pi/pi-coding-agent`),
  authenticate, and re-dispatch.
- **`status: "failed"`:** read `stderrTail`, `stderrPath`, and the tail of `events.jsonl`. Common
  causes: an unknown `--model`, an expired login, or a provider error.
  A zero exit requires a final assistant event with `stopReason: "stop"` and no error. Check outcomes separately.
- **`status: "failed"` with an `error` mentioning `version preflight`:** the bounded `omp --version`
  probe failed or hung, so omp was never dispatched. Check the install (`omp --version` yourself).
- **`status: "aborted"`:** the relay itself was killed (its parent's timeout, a stopped task, a
  closed terminal) and forwarded the kill to omp. The result is written before the relay exits;
  inspect the working tree before re-dispatching. On native Windows a hard kill of the relay is
  uncatchable (Node supports no `SIGTERM` handler there), so this status may never get written -
  a relay process that is gone without a `result.json` is an aborted run; inspect the working
  tree and `events.jsonl` directly.
- **`status: "failed"` with `signal: "SIGKILL"`:** the host killed the process, commonly through
  the OOM killer or a supervisor timeout. This is not an omp error; check host memory and
  re-dispatch, or split the task into smaller briefs.
- **`status: "timeout"`:** the `--timeout` watchdog killed the run; `error` reads
  `omp did not finish within --timeout <dur>; killed by the relay watchdog`. Increase `--timeout`
  or split the task. On POSIX the relay sends SIGTERM to the process group, waits 10 seconds,
  then sends SIGKILL if needed; on Windows there is no escalation phase — the whole process tree
  is felled immediately with `taskkill /pid <pid> /t /f`.
- **Empty `finalMessage`:** inspect `touchedFiles` and the diff. Add a
  `<structured_output_contract>` to the next brief to require a closing report.

## Recovering lost work

`events.jsonl` in the run directory records every event the implementer streamed. If finished
work is lost — the run killed late, or the working tree damaged afterward — read the event log
before re-dispatching: it identifies which files and tool commands were involved, which scopes
what needs redoing. Tool execution events carry the write/edit arguments, but treat any
reconstruction as unverified until it matches a working-tree diff — when the tree still holds the
work, preserve the tree rather than replaying the log.

## What the relay runs

The launch is equivalent to:

```text
cat brief.txt | omp --mode json [--provider <name>] [--model <pattern>] [--thinking <level>] \
  [--session <id> | --continue] --approval-mode always-ask \
  --no-extensions --no-skills --no-rules --no-context-files --tools read,grep,glob
```

With `--allow-write` the relay instead requests `--approval-mode write` and adds `edit,write` to the tool list. Check the [CLI flags](https://github.com/can1357/oh-my-pi/blob/9a8a9b9f1c9530d9302db2aaaa6e6a6777795cf2/packages/coding-agent/src/cli/flag-tables.ts) and installed tool definitions.

The brief rides stdin, so it is not visible in the host process list and no argv size cap
applies. `omp` is a native binary (bun / install script / Homebrew), so the relay never launches
it through a shell. Before dispatch the relay runs a bounded `omp --version` preflight (10s cap)
so a hung or crashing CLI fails fast and explicitly instead of hanging the run.

## The commit boundary

The relay never commits. omp edits the working tree; the orchestrator reviews, re-runs the gates,
and commits only when authorized. See [review-and-land.md](review-and-land.md).
