---
name: model-handoff
description: "Pack a compact (<1,500 est. tokens) HANDOFF.md snapshot when switching between Claude, Codex, Gemini, Copilot, or local Ollama without re-reading raw chat logs."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-17"
author: Prefy-ai
tags: [handoff, context-management, multi-model, workflow, agents]
---

# Model Handoff

## Overview

Create a compact, secret-free `HANDOFF.md` snapshot (under ~1,500 estimated tokens / ~6,000 characters) so a new coding model or AI session can resume work immediately without re-reading raw conversation transcripts.

## When to Use

Use this skill whenever you:

- Hit a model rate limit or context window ceiling mid-task.
- Switch between coding assistants or models (for example: Claude Code to Codex, Copilot to Gemini CLI, or a cloud model to local Ollama).
- Pause a multi-step engineering session and want the next session to start from verified facts instead of assumptions.

Do not use this skill for long-term architectural documentation or full ADR archives.

## Prerequisites

- Write access to the current working directory to create or update `HANDOFF.md`.
- Access to recent command/test outputs from the active session so completed claims can be marked as verified rather than assumed.

## How It Works

1. **Stay under budget (~1,500 estimated tokens / ~6,000 characters).** Drop chat back-and-forth, superseded attempts, and verbose logs; keep only state that changes the next action.
2. **Separate verified facts from open assumptions.** Include exact command results (for example, `11/11 unit tests passing`) and explicitly mark anything not yet checked.
3. **Zero credentials or raw `.env` dumps.** Reference secret names or vault paths only, never raw tokens, passwords, or private keys.
4. **End with an actionable exit state.** List the exact next 1–3 concrete steps together with the command needed to verify each step.
5. **Run a quick hygiene check before finishing.** Confirm the file is under 6,000 characters and contains no accidental API keys or internal secrets.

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
wc -c HANDOFF.md
# Target: <= 6000 bytes (~1,500 est. tokens)
```

## Limitations

- Character counts (`chars / 4`) are an approximation of tokenizer length across model families; CJK or dense JSON payloads may consume more tokens per character.
- This skill only formats and verifies handoff state — it does not automatically transmit files between tools or manage provider authentication.
- If the previous session did not run tests, the handoff cannot manufacture verification; it must mark unverified areas explicitly under **Open Risks**.
