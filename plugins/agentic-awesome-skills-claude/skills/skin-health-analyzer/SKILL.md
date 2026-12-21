---
name: skin-health-analyzer
description: Analyze skin health data, identify skin problem patterns, assess skin health status. Supports correlation analysis with nutrition, chronic diseases, and medication data.
risk: critical
source: community
date_added: "2026-03-06"
license: MIT
license_source: "https://github.com/huifer/wellally-health/blob/27c2603b4973980ee46a435ff3f242966d9f205e/LICENSE"
license_attribution: "Adapted for AAS from huifer/wellally-health (.claude/skills/skin-health-analyzer/SKILL.md)."
---

# 皮肤健康分析技能

## Detailed Guide

Read [the detailed guide](references/detailed-guide.md) before executing this skill. It retains the complete procedure and reference material. Treat its safety, prerequisites, and validation requirements as mandatory. For focused work, load the relevant sections; for end-to-end work, read the guide completely.

## When to Use
Use for organizing user-supplied skin symptom/lesion diaries and preparing questions for a clinician. Do not diagnose lesions, assign cancer probabilities or prescribe treatment. Obtain permission before reading linked medical records or transmitting photos to any external service.

## Example

**User request:**

> Analyze skin health data, identify skin problem patterns, assess skin health status.

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.
