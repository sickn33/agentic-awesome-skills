# Handover capsule format

A capsule is what a successor reads before doing anything. It answers four questions in under a screen: **what is this task, what counts as done, what did the last shift actually do, and what do I do next.**

`handover worklog capsule <task>` renders this from `.handover/worklog/<task>.json`:

```
【Handover capsule v1 | t-auth】
Title: fix token refresh
Goal: refresh tokens before they expire
Acceptance (all must hold):
1. pytest -q passes
2. renewal covered by a new test
Status: in_progress | phase: build | shift: 2
Base commit: 1a2b3c4 | HEAD: 1a2b3c4 | dirty files: 1
Previous shift (claude-code, 2027-01-02T09:10:00): wrote expiry parsing and the renewal path
Files actually touched: src/auth/token.py
Tests: no verifiable evidence left by the previous shift -- run something before continuing
Next actions (do them in order; checkpoint after each):
1. run pytest -q
2. fix failures
Rules: run `git status` first; do not redo finished work; checkpoint after every verifiable step.
Full log: .handover/worklog/t-auth.md
```

Notes on the rendering:

- The **tail is protected**: next actions, the rules and the full-log path survive any character budget. The middle is what gets clipped.
- A missing acceptance list, missing next action, or a baseline drift (`base != HEAD`) is printed as a warning, not hidden.
- `--json` on the CLI prints the full resume packet instead of the text capsule.
- `--max-chars` changes the budget (default 2400).

## Writing a capsule by hand (no CLI)

If the package cannot be installed, write this file instead — the format is the contract, the CLI is just the renderer:

```markdown
# Handover capsule — <task-id>

**Goal**: <one sentence>
**Acceptance**:
1. <verifiable condition>
2. <verifiable condition>

**Status**: in_progress | blocked | done — phase: <phase> — shift: <n>
**Base commit**: <sha>   **HEAD**: <sha>

**Last shift did**: <what actually got done, not what was attempted>
**Files touched**: <paths>
**Blocked by**: <only if blocked — what would unblock it>

**Next actions (in order)**:
1. <a concrete command or edit>
2. <the one after that>

**Rules**: run `git status` first; do not redo finished work; checkpoint after every verifiable step.
```

## What makes a capsule good

| Good | Bad |
|---|---|
| "ran `pytest -q`: 3 failed in test_queue.py, claim test expects …" | "tests failing" |
| "next: add reclaim_expired() case for expired lease, then run pytest" | "continue the work" |
| "done: wrote parser + 4 cases; verified: pytest -q green at 1a2b3c4" | "made progress" |
| states the baseline (`base != HEAD`) and which files changed | assumes the tree is clean |

A shift that cannot state a concrete next action is not done handing over — it is blocked, and should say so.

## Where capsules come from

- `handover worklog checkpoint <task> --phase P --did "..." --next "..."` appends a segment and rewrites `.handover/worklog/<task>.md` (human) and `.json` (machine).
- `handover worklog capsule <task>` renders the prompt text.
- `handover run` also writes `.handover/prompts/<task>.md` and sets `$handover_CAPSULE`, `$handover_TASK`, `$handover_SLOT` for the child process.
