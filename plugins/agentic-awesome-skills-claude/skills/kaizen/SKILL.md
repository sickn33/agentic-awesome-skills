---
name: kaizen
description: "Guide for continuous improvement, error proofing, and standardization. Use this skill when the user wants to improve code quality, refactor, or discuss process improvements."
risk: critical
source: community
date_added: "2026-02-27"
license: GPL-3.0-only
license_source: "https://github.com/NeoLabHQ/context-engineering-kit/blob/49be11a06d5e2a8c31e924ef55a771d9229fbca2/LICENSE"
license_attribution: "Adapted for AAS from NeoLabHQ/context-engineering-kit (plugins/kaizen/skills/kaizen/SKILL.md). Modified for the AAS catalog. Preserve the GPLv3 terms in LICENSE and the change history in UPSTREAM-NOTICE.md."
---

# Kaizen: Continuous Improvement

## Detailed Guide

Read [the detailed guide](references/detailed-guide.md) before executing this skill. It retains the complete procedure and reference material. Treat its safety, prerequisites, and validation requirements as mandatory. For focused work, load the relevant sections; for end-to-end work, read the guide completely.

## When to Use
**Apply within the requested scope for:**

- Code implementation and refactoring
- Architecture and design decisions
- Process and workflow improvements
- Error handling and validation

**Philosophy:** Quality through incremental progress and prevention, not perfection through massive effort.

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.

## Example

When a total accepts `NaN`, add finite-number validation at its input boundary,
verify finite/negative cases, and review the small diff before broader refactoring.
Do not treat an example snippet as evidence that tests passed.
