---
name: model-handoff
description: "Pack a bounded (<1,500 est. tokens) HANDOFF.md snapshot before switching models or sessions without re-reading raw chat logs."
category: development
risk: critical
source: https://github.com/Prefy-ai/portable-agent-memory/blob/304d8abd3603c37a3efa6defa8b7af5f69e80bf2/skills/model-handoff/SKILL.md
source_repo: Prefy-ai/portable-agent-memory
source_type: community
license: MIT
license_source: https://github.com/Prefy-ai/portable-agent-memory/blob/304d8abd3603c37a3efa6defa8b7af5f69e80bf2/LICENSE
author: Prefy-ai
upstream_commit: 304d8abd3603c37a3efa6defa8b7af5f69e80bf2
date_added: "2026-12-17"
tags: [handoff, context-management, multi-model, workflow, agents]
---

# Model Handoff

## Overview

Create a compact, secret-free `HANDOFF.md` snapshot (target under ~1,500 estimated tokens / ~6,000 characters) so a new coding model or session can resume work immediately without re-reading raw conversation transcripts.

The length budget applies to the `HANDOFF.md` file produced by this skill, estimated as `ceil(characters / 4)`. It is a targeting heuristic, not an exact tokenizer count and not a limit on the conversation, durable project memory, or this skill's instructions.

## When to Use

Use this skill whenever you:

- Hit a model rate limit or context window ceiling mid-task.
- Switch between coding assistants or models (for example: Claude Code to Codex, Copilot to Gemini CLI, or a cloud model to local Ollama).
- Pause a multi-step engineering session and want the next session to start from verified facts instead of assumptions.

This skill is distinct from related handoff skills:

- `memory-handoff` maintains a persistent per-project handoff file (for example under `~/.agent/handoffs/`) that is read at session start and rewritten at session end.
- `session-handoff` produces a broader structured end-of-session brief (goals, decisions, files, open loops) when context approaches capacity.
- `handoff` and `deja-handoff` compact a conversation or build a continuation brief from past local session transcripts.

Use `model-handoff` when you specifically need a small, size-bounded `HANDOFF.md` in the working directory for an immediate cross-model or cross-tool handoff. Do not use this skill for long-term architectural documentation or full ADR archives.

## Prerequisites

- Write access to the current working directory to create or update `HANDOFF.md`, and read access to check whether it already exists.
- Access to recent command/test outputs from the active session so completed claims can be marked as verified rather than assumed.

## How It Works

1. **Confirm the target path and any overwrite.** Check whether `HANDOFF.md` already exists in the working directory. If it does, read it first and ask the user to confirm replacing or overwriting it before writing; if they decline, write to a user-chosen path or leave the file unchanged. State the path you will write. Never silently overwrite an existing handoff.
2. **Stay under the `HANDOFF.md` budget (~1,500 estimated tokens / ~6,000 characters).** Drop chat back-and-forth, superseded attempts, and verbose logs; keep only state that changes the next action.
3. **Separate verified facts from open assumptions.** Include exact command results (for example, `11/11 unit tests passing`) and explicitly mark anything not yet checked.
4. **Zero credentials or raw `.env` dumps.** Reference secret names or vault paths only, never raw tokens, passwords, or private keys.
5. **End with an actionable exit state.** List the exact next 1–3 concrete steps together with the command needed to verify each step.
6. **Run a quick hygiene check before finishing.** Confirm the file is within the character budget and contains no accidental API keys or internal secrets.

## Examples

### Standard `HANDOFF.md` Template

```markdown
# Model Handoff Snapshot
- Updated: 2026-12-17 07:30 UTC
- Handoff: Claude Code -> Codex CLI

## 1. Objective
Add input validation for webhook retry headers and verify with unit tests.

## 2. Completed & Verified
- Updated `src/webhooks/retry.ts` to clamp `Retry-After` between 1s and 300s.
- Ran `npm test -- retry.test.ts`: 8/8 passing.

## 3. Hard Constraints & Decisions
- Do not change the existing `POST /v1/webhooks` response schema.
- Keep zero new runtime dependencies.

## 4. Open Risks
- Integration suite against staging queue not run yet.

## 5. Next 3 Steps
1. Add edge-case test for HTTP-date `Retry-After` format in `tests/retry.test.ts` (`npm test -- retry.test.ts`).
2. Run `npm run typecheck` and `npm run lint`.
3. Open draft PR against `main` with test output attached.
```

### Quick Character & Secret Sanity Check

```bash
wc -m HANDOFF.md
# Target: <= 6000 characters (~1,500 est. tokens at characters / 4)
wc -c HANDOFF.md
# Byte count; for UTF-8 non-ASCII text bytes exceed characters, so do not confuse the two
```

## Safety and Side Effects

- Writes or overwrites only `HANDOFF.md` (or an explicitly confirmed path) in the working directory; it makes no network calls and does not read credentials.
- Overwriting an existing handoff replaces its prior contents unless the user keeps a backup or version control preserves them. Ask for confirmation first and do not delete unrelated files.
- The skill changes local workspace state when it writes the file, so it declares `risk: critical` rather than read-only `safe`.

## Limitations

- Character counts (`ceil(chars / 4)`) are an approximation of tokenizer length across model families; CJK, Cyrillic, or dense JSON/code payloads may consume more tokens per character and exceed ~1,500 actual tokens even under ~6,000 characters.
- `wc -c` counts bytes while `wc -m` counts characters; for multi-byte UTF-8 text they differ, so check the metric you intend. The estimate is a targeting heuristic, not a guarantee of fitting a model's context window.
- This skill only formats and verifies handoff state — it does not automatically transmit files between tools, sync durable memory, or manage provider authentication.
- Secret hygiene here is a manual best-effort check; there is no bundled linter or scanner and it may miss unusual or high-entropy secrets. Use a dedicated secret scanner before committing or sharing the file.
- If the previous session did not run tests, the handoff cannot manufacture verification; it must mark unverified areas explicitly under **Open Risks**.
- The handoff cannot preserve live state such as running processes, uncommitted terminal output, or in-memory context, and it does not replace version control, issues, ADRs, or durable memory files. A stale handoff must be treated as historical context rather than current truth.
- Overwriting an existing `HANDOFF.md` is destructive to the old snapshot unless copied or versioned first; the skill requires confirmation but cannot recover an already-overwritten file.

## Sources and Related Skills

- Adapted from [`Prefy-ai/portable-agent-memory`](https://github.com/Prefy-ai/portable-agent-memory), file `skills/model-handoff/SKILL.md` at commit [`304d8abd3603c37a3efa6defa8b7af5f69e80bf2`](https://github.com/Prefy-ai/portable-agent-memory/blob/304d8abd3603c37a3efa6defa8b7af5f69e80bf2/skills/model-handoff/SKILL.md). Local adaptations add explicit overwrite confirmation, safety/risk guidance, distinctions from related handoff skills, and expanded limitations.
- Upstream is MIT licensed; the upstream `LICENSE` (Copyright (c) 2026 Dear Innovations OÜ (Prefy)) is retained in this skill directory. Prefy is the upstream author; this repository is an independent adaptation and claims no affiliation with or endorsement by Prefy or the model vendors named here.
- Related skills: `memory-handoff`, `session-handoff`, `handoff`, and `deja-handoff`.
