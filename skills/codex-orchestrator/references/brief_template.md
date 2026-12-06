# Codex Task Brief Template

Use this structure for `<scratch>/<task>_brief.md`:

```markdown
# Task Brief: <Concise Task Title>

## 1. Objective & Scope
- Working / output directory: `<target path>`
- Git policy (when editing repo code): branch from current baseline, **do NOT auto `git commit`**, leave zero `__pycache__` / `.pyc` artifacts.

## 2. Hard Red Lines & Speed Guardrails
1. Never modify `<protected read-only paths>` or touch unrelated modules / frozen eval sets.
2. **Stay focused — no over-defensive scaffolding**: read only the target files listed below (no full-repo scans); use `git status --short` (and single-file `sha256sum` if needed) instead of custom directory hash-snapshot scripts; do not emit unrequested extra audit/definition JSONs.
3. **Cost & process safety**: for paid external APIs or large batch runs, smoke-test 1–2 items first before scaling up, stop on error without blind retries, and run all commands synchronously in the current session (**never detach background processes with `nohup &`**).
4. **Factual handoff only**: report exact counts, error/exception details, and artifact paths—**no subjective quality verdicts** (the primary agent audits quality directly).

## 3. Environment & Exact Target Files
- Runtime / env vars: `<python / env vars, e.g. PYTHONDONTWRITEBYTECODE=1>`
- Exact files/functions to edit: `<explicit paths & symbols>`
- Read-only inputs: `<explicit absolute paths>`

## 4. Technical Requirements
1. <Clear, unambiguous implementation steps and edge cases>

## 5. Required Checks & Minimal Deliverables (under `<output dir>`)
1. Checks: `<module-scoped unit tests or exact smoke command; full suite only when changing shared interfaces>`
2. `summary.md` (**<= 40 lines**, purely factual): changed files, `git status`, test counts, key before/after numbers, and artifact/image paths.
3. `<stats>.json` (**strict top-level key whitelist, no raw giant blobs**): `<explicit list of keys>`.
```
