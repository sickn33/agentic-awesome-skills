---
name: sexual-health-analyzer
description: Sexual Health Analyzer
risk: critical
source: community
date_added: "2026-03-06"
license: MIT
license_source: "https://github.com/huifer/wellally-health/blob/27c2603b4973980ee46a435ff3f242966d9f205e/LICENSE"
license_attribution: "Adapted for AAS from huifer/wellally-health (.claude/skills/sexual-health-analyzer/SKILL.md)."
---

# 性健康分析技能

## Detailed Guide

仅整理授权记录和筛查问题，不诊断、计算个人感染概率或自行调整治疗。紧急暴露/避孕失败应及时专业评估，不等待累计次数或检测窗口期。

Read [the detailed guide](references/detailed-guide.md) before executing this skill. It retains the complete procedure and reference material. Treat its safety, prerequisites, and validation requirements as mandatory. For focused work, load the relevant sections; for end-to-end work, read the guide completely.

## When to Use
- 需要分析性健康记录、筛查情况、避孕效果或相关风险模式时使用。
- 任务涉及 IIEF-5 评分、STD 筛查管理、性活动统计或跨模块关联分析。
- 用户请求性健康趋势报告或结构化风险分析时使用。

## Example

**User request:**

> 分析这些性健康与筛查记录，识别风险模式，并指出需要专业医疗评估的信号。

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.
