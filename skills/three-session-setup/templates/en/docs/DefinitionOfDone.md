# Definition of Done (DoD)

> **Status: proposed (not in effect).** Takes effect only after the owner approves it (AGENTS.md §3.1).
> Drafted: <date>.

## 0. Rules

- Every item must be checkable by a **command or test** (AGENTS.md §3.3). Exit code 0 = pass, anything else = fail.
- An increment is done when **every general item in §1 passes** and **every acceptance check listed for it in the Incrementslist passes**.
- The development session self-checks with this file; the acceptance session checks with this file + the Incrementslist, and adds no extra checks.
- If an item doesn't apply yet, the Incrementslist says "N/A" for that increment; otherwise it applies.
- Run commands from the repo root on the PR branch; `origin/main` is the PR's target branch.

## 1. General items (every increment)

| # | Item | Check command |
| --- | --- | --- |
| D1 | Dependencies install cleanly from the lockfile | `<npm ci / pip install -r … / …>` |
| D2 | All automated tests pass | `<npm test / pytest / …>` |
| D3 | Type check, lint and build pass | `<npm run check / …>` |
| D4 | Every CI check on the PR is green (including `rule-files`: a dev PR must not touch rule files) | `gh api repos/<owner>/<repo>/commits/<PR head SHA>/check-runs` — every `conclusion` is `success` |
| D5 | No files that should be ignored are committed (secrets, `.env`, build output) | `test -z "$(git ls-files -ci --exclude-standard)"` |
| D6 | <project-specific, e.g. protected folder untouched> | `git diff --quiet origin/main...HEAD -- <path>` |

## 2. Not checked here (enforced by AGENTS.md instead)

These can't be checked mechanically, so they stay out of the DoD but still apply:

- Product decisions go to the owner (AGENTS.md §5).
- Public wording changes go to the owner.
