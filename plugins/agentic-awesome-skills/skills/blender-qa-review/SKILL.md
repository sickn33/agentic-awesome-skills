---
name: "blender-qa-review"
description: "Production QA gate for Blender assets using viewport screenshots, validation checklists, naming audits, and ship/no-ship verdicts via MCP."
risk: "safe"
source: "https://github.com/arjun988/blender-skills/blob/7867ac6d76b274f6b7fce65d53d996e4aed3ef2c/.claude/skills/qa-review/SKILL.md"
source_repo: "arjun988/blender-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/arjun988/blender-skills/blob/7b6c2b12b00c9774d4e504f785db32ce9761f250/LICENSE"
---

# QA Review

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/arjun988/blender-skills/blob/7867ac6d76b274f6b7fce65d53d996e4aed3ef2c/.claude/skills/qa-review/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/arjun988/blender-skills/tree/7867ac6d76b274f6b7fce65d53d996e4aed3ef2c/.claude/skills/qa-review). Work on a copy of the scene. Check the Blender version and available MCP operations before making edits.

Screenshot-backed review. Checklist gate. Explicit ship / no-ship.

## When to Use

- Before export or handoff
- After major modeling/lookdev milestones
- Reference-match final compare
- Periodic scene health checks

## Workflow

```
Gather brief budgets → Screenshot key angles → Run checklists
  → List defects (severity) → Fix or reject → Re-verify → Verdict
```

## Required Screenshots

1. 3/4 hero angle
2. Ortho or profile if proportion-critical
3. Wireframe or poly overview (optional but useful)
4. Material/light beauty
5. Vs reference (if reference task)

See [MCP tool reference](https://github.com/arjun988/blender-skills/blob/7867ac6d76b274f6b7fce65d53d996e4aed3ef2c/.claude/skills/references/mcp-tools.md) for viewport screenshots and bpy fallbacks.

## Checklists (load as needed)

- `../references/validation-checklist.md`
- `../references/visual-match-checklist.md` (reference tasks)
- `../references/naming-conventions.md`
- `../references/polycount-budgets.md`

## Defect Severity

| Level | Meaning |
|-------|---------|
| Blocker | Wrong scale, broken normals, fails budget badly |
| Major | Silhouette/readability issues, bad pivots |
| Minor | Naming, minor shading, small gaps |
| Note | Optional polish |

## Verdict Template

```markdown
## QA Verdict: [Asset]

**Result:** SHIP / SHIP WITH NOTES / NO-SHIP
**Budgets:** [tris/textures] vs target
**Screenshots:** [listed]
**Blockers:** ...
**Majors:** ...
**Minors:** ...
**Next actions:** ...
```

## Constraints

### MUST DO
- Give explicit verdict
- Attach or capture screenshots for visual claims
- Re-check after fixes before flipping to SHIP

### MUST NOT DO
- Rubber-stamp without screenshots on visual tasks
- Ignore budget overruns without approval

## Reference Guide

| Topic | Reference | Load When |
|-------|-----------|----------|
| Qa Verdict Template | [`references/qa-verdict-template.md`](https://github.com/arjun988/blender-skills/blob/7867ac6d76b274f6b7fce65d53d996e4aed3ef2c/.claude/skills/qa-review/references/qa-verdict-template.md) | When needed |
| Screenshot Angles | [`references/screenshot-angles.md`](https://github.com/arjun988/blender-skills/blob/7867ac6d76b274f6b7fce65d53d996e4aed3ef2c/.claude/skills/qa-review/references/screenshot-angles.md) | When needed |
