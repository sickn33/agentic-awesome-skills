---
name: agent-manager-skill
description: Coordinate authorized agent tasks using the host's available delegation and lifecycle controls.
risk: critical
source: community
date_added: "2026-02-27"
license: NOASSERTION
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/d17e7bc767581f2ea507337d7d30089cdaebbf88/skills/agent-manager-skill/SKILL.md"
license_attribution: "Historical entry for agent-manager-skill. Trace the original author and obtain terms for the guide before reuse."
---

# Agent Manager Skill

## When to Use

Use when the user asks to coordinate multiple agents or take over an existing agent run.

## Workflow

1. Inspect the host's available agent controls. For an existing run, locate it by the task, project and run identifier. Verify whether it is active, completed, awaiting input or already cancelled.
2. Before delegating, define each independent outcome, the relevant inputs and the acceptance check. Give separate checkouts to writers whose edits could overlap. Set explicit boundaries on external actions and data sharing.
3. Record run identifiers and use the host's completion events or documented wait mechanism. If a run needs user input, preserve completed independent work and surface the exact dependency.
4. Cancel only the runs the user authorized you to stop. After cancellation, verify terminal state and preserve partial edits that the user may need.
5. Review the returned evidence at the original entry point. Integrate and verify successful changes before reporting completion.

## Example

When two agents are reviewing separate modules, give each a disjoint file list and request issue locations and reproductions. Compare any shared dependency findings before summarizing.

## Limitations

This workflow requires agent lifecycle controls exposed by the active host. If those controls are unavailable, report the missing capability and preserve the existing run state.
