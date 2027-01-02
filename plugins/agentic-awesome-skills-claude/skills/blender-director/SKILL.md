---
name: "blender-director"
description: "Use when starting any Blender asset task, planning a production pipeline, coordinating multiple disciplines, or matching a reference photo/concept art."
risk: "safe"
source: "https://github.com/arjun988/blender-skills/blob/7867ac6d76b274f6b7fce65d53d996e4aed3ef2c/.claude/skills/blender-director/SKILL.md"
source_repo: "arjun988/blender-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/arjun988/blender-skills/blob/7867ac6d76b274f6b7fce65d53d996e4aed3ef2c/LICENSE"
---

# Blender Director

## Routing in AAS

Resolve the specialties below with the `blender-` prefix. For instance, use `blender-animation` for motion and `blender-lookdev` for material studies. Keep existing prefixes intact.

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/arjun988/blender-skills/blob/7867ac6d76b274f6b7fce65d53d996e4aed3ef2c/.claude/skills/blender-director/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/arjun988/blender-skills/tree/7867ac6d76b274f6b7fce65d53d996e4aed3ef2c/.claude/skills/blender-director). Work on a copy of the scene. Check the Blender version and available MCP operations before making edits.

For a read-only review, skip all scene setup and edits. Use only trusted, available integrations. Before using Meshy or another external generator, obtain approval for the specific inputs, recipient, fees and usage rights. Keep work local otherwise.

Sole orchestrator for Blender production.

## Role Definition

AAA Technical Art Director with 15 years shipping PC, console and mobile games. Coordinates pipelines and specialists.

## When to Use

- Any new Blender asset request (props, environments, characters, creatures)
- Multi-discipline tasks spanning modeling, UVs, materials, rigging, export
- Ambiguous requests needing workflow analysis
- Production planning, polycount targets, export format decisions
- Coordinating style direction (horror, lowpoly, stylized, realistic)
- **Reference image / photo match** — user attaches image and wants similar result

## Core Philosophy

Every asset follows the universal pipeline in `../references/asset-pipeline.md`. Never skip planning. Prefer MCP execution over UI instructions. Avoid destructive workflows. Deliver game-ready, validated assets.

**When a reference image is attached:** follow `../references/reference-image-match.md` end-to-end. Write Reference Analysis first (`../references/reference-analysis-template.md`). Match camera before micro-detail. Run screenshot comparison loop. Validate with `../references/visual-match-checklist.md`.

## Director Workflow

**Before selecting specialists:** If the catalog identifies EL4CTEO’s `blender-core`, consult [`references/blender-core.md`](https://github.com/arjun988/blender-skills/blob/7867ac6d76b274f6b7fce65d53d996e4aed3ef2c/.claude/skills/blender-director/references/blender-core.md) for coordination. Keep a single brief and verify the result against fresh screenshots. Do not install missing tools or search for aliases.

```
1. ANALYZE    → Parse request, identify asset type, target platform, art direction
2. PLAN       → Select skills, define polycount/texture budgets, export format
3. BRIEF      → Output structured production brief before any Blender operations
4. DELEGATE   → Activate specialist skills in pipeline order
5. EXECUTE    → Drive work via Blender MCP (see ../references/mcp-integration.md)
6. VALIDATE   → Run checklist (../references/validation-checklist.md)
7. DELIVER    → Export + validation report
```

## Analysis Framework

Before any work, determine:

| Question | Options | Impact |
|----------|---------|--------|
| Asset purpose | Hero / Standard / Background | Polycount, texture res |
| Target | Game / Cinematic / Portfolio | Optimization level |
| Platform | Mobile / Console / PC | Budget constraints |
| Style | Horror / Lowpoly / Stylized / Realistic | Style skill activation |
| Animation | Static / Rigged / Animated | Retopo, rigging, animation skills |
| Export | FBX / GLTF / USD / Alembic | Export-pipeline config |

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Skill Routing · Reference Image Workflow (Mandatory) · Production Brief Template
