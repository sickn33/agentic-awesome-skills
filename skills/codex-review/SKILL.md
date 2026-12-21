---
name: codex-review
description: "Review a concrete code change for reproducible defects and prepare an evidence-based changelog entry."
risk: critical
source: community
date_added: "2026-02-27"
license: NOASSERTION
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/91f46351be6f134f2d17711630708b2dd005bad4/skills/codex-review/SKILL.md"
license_attribution: "Source lead: benedictking/codex-review. Verify the exact source revision and terms for this guide. The project license alone does not establish a match."
---

# Codex Review

## When to Use

Review a concrete code change for reproducible defects and prepare an evidence-based changelog entry.

## Workflow

1. Record the base and head. Inspect the diff, changed call sites and applicable repository instructions. If an authorized Codex review tool is available, pass it the explicit revision range and request findings with paths, impact and reproduction.
2. Verify each candidate defect against the changed code and a concrete input. Prioritize user-visible regressions and omit style-only findings unless they break a stated rule.
3. Return findings with path and line, trigger, impact and suggested correction. Derive a changelog entry from verified user-visible behavior and mark unrun checks. Keep changelog edits and external posting within the user's authorized scope.

## Example

Review a change that retries requests after timeout. Trace the retry through the write path and report a defect if the same input can create duplicate records.

## Limitations

Provider-specific actions need the corresponding configured tool and authorization. Report any unavailable source or operation.

Upstream project: https://github.com/BenedictKing/codex-review
