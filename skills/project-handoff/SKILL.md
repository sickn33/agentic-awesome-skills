---
name: project-handoff
description: "Use when you need to record usable work, unfinished steps, exact artifacts, check results, and the next executable action."
category: agent-orchestration
technologies: []
risk: none
source: "https://github.com/MoonlightClarity/blackice-skills"
source_repo: "MoonlightClarity/blackice-skills"
source_type: "external"
license: "Apache-2.0"
license_source: "https://github.com/MoonlightClarity/blackice-skills/blob/main/LICENSE"
date_added: "2026-12-30"
author: "MoonlightClarity"
tags: ["writing", "blackice", "agent-discipline"]
---
# Prepare a project handoff

Use when another person or agent must continue existing work, or a real execution boundary requires a saved checkpoint. A request to continue or publish existing work calls for the next available action; it does not by itself call for another handoff.

1. Read the current task, saved artifacts, and latest results.
2. State the requested deliverable and what is usable now.
3. List unfinished work separately from completed work. For each unfinished item, give its observed blocker or next executable action.
4. Include the exact file, revision, URL, or record ID needed to continue. Preserve the command and result of checks that matter.
5. Identify any action whose effect remains unknown so the next worker checks it before repeating it.

Keep the handoff focused on continuation, not the full history. Verify major completion claims against the artifact or receipt. Complete independent authorized steps before handing off. For a genuine human prerequisite such as account sign-in, give one concrete action and preserve the prepared result. Do not rewrite the same handoff every Goal turn or report it as new progress. When the user supplies the prerequisite, inspect the changed state and resume execution from the first unmet step rather than preserving assumptions from the blocked attempt.

Example: “The export is saved at X; the totals check passed; upload job Y is still running. Read Y before starting another upload.” If a result cannot be verified, label it as reported and name the missing evidence.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `overnight-tool-guidance-20261130`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
