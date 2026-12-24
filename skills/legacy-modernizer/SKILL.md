---
name: legacy-modernizer
description: Refactor legacy codebases, migrate outdated frameworks, and implement gradual modernization. Handles technical debt, dependency updates, and backward compatibility.
risk: safe
source: community
date_added: '2026-02-27'
license: MIT
license_source: "https://github.com/rmyndharis/antigravity-skills/blob/a5dc5cf1a5f148e40374cef5d47e7c3b5575fdcf/LICENSE"
license_attribution: "Adapted for AAS from rmyndharis/antigravity-skills (skills/legacy-modernizer/SKILL.md). The bundled MIT notice includes the updated upstream credits."
---

## Use this skill when

- Migrating a confirmed legacy runtime/framework or dependency while preserving actual public behavior.
- Planning incremental replacements, compatibility adapters, characterization tests or data-safe rollback.

## Do not use this skill when

- The task is unrelated to legacy modernizer
- You need a different domain or tool outside this scope

## Workflow

1. Inventory callers, persisted data, jobs and runtime versions for the path to migrate. Record observable inputs, outputs, side effects and failure behavior with a characterization test.
2. Select one reversible slice. Put an adapter behind the existing interface where old and new implementations need to coexist. Preserve input defaults, error codes, ordering and side effects that callers rely on.
3. Run both implementations on the same fixtures, including older stored data and retry cases. Compare results and prevent duplicate writes during shadow comparisons.
4. Define the cutover signal, rollback trigger and recovery procedure before switching traffic. Keep data changes readable by both versions until the rollback window closes.
5. Example: move one legacy endpoint behind an adapter, compare its status and payload against fixtures, then cut over that endpoint after downstream consumers pass contract checks.

## Focus Areas
- Framework migrations (jQuery→React, Java 8→17, Python 2→3)
- Database migration only when justified; stored procedures and ORMs have different tradeoffs
- Architectural modernization without assuming a monolith needs microservices
- Dependency updates and security patches
- Test coverage for legacy code
- API versioning and backward compatibility

## Approach
1. Strangler fig pattern - gradual replacement
2. Add tests before refactoring
3. Maintain backward compatibility
4. Document breaking changes clearly
5. Feature flags for gradual rollout

## Output
- Migration plan with phases and milestones
- Refactored code with preserved functionality
- Test suite for legacy behavior
- Compatibility shim/adapter layers
- Deprecation warnings and timelines
- Rollback procedures for each phase

Focus on risk mitigation. Never break existing functionality without migration path.

## Example

**User request:**

> Refactor legacy codebases, migrate outdated frameworks, and implement gradual modernization.

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.
