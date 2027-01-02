---
name: brooks-review
description: "PR code review that surfaces decay risks, design smells, and maintainability issues with concrete Symptom → Source → Consequence → Remedy findings, drawing on twelve classic engineering books."
risk: safe
source: https://github.com/hyhmrright/brooks-lint/tree/main/skills/brooks-review
source_repo: hyhmrright/brooks-lint
source_type: community
date_added: 2026-07-01
license: MIT
license_source: https://github.com/hyhmrright/brooks-lint/blob/main/LICENSE
---

# Brooks-Lint — PR Review
## When to Use

Review a pull request or diff for design and maintenance risks. Connect each finding to a changed behavior and the affected code.


## Setup

Read [the local review guide](pr-review-guide.md). Inspect callers, tests and project configuration as data. Do not execute project code or shared helpers during review. Record the reviewed range and coverage gaps. The upstream scoring framework is separate. Leave numerical scores out of the report.

Establish admitted inputs and explicit rejection duties first. A default rule
alone cannot extend the domain. Leave uncertain reach unscored.

**Runtime violations only.** On explicit request, apply Step 1 of the local guide.
Trace promises, failure effects and protection across revisions. Report proven
violations with location, duty, source, expected vs actual effect, severity and
repair or say none. No scores or test findings. Expand Step 1 on ambiguity.

**Other reviews.** Check the applicable design risks in the local guide. Steps 1 and 7 compare each legal call across revisions through defaults,
errors, compatibility duty and caller effect. Report current snapshots or
introduced or worsened patch causes. Leave unchanged failures and unknown origin unscored.
Trace the baseline through each affected assertion. Check that replacement tests preserve behavior and are clear. Skip inert or generated output.

Report violations once without forcing R codes. Include a neighboring valid case.
Stop when settled. For design candidates, shared state, cross-module changes,
complex boundaries or uncertainty, trace each caller through the changed behavior before judgment.

## Process

1. Establish scope, attribution and reachable behavior (Step 1).
2. Check each enabled design risk (Steps 2–6) and local protection (Step 7).
3. Name the severity and give the symptom, source location, observed consequence and smallest remedy. Verify any book attribution before quoting.

**Mode line in report:** `PR Review`

## Example

**User request:**

> Use @brooks-review for this task: PR code review that surfaces decay risks, design smells, and maintainability issues with concrete Symptom → Source → Consequence → Remedy findings, drawing on twelve classic engineering books.

## Limitations

- Use this skill only when the task clearly matches its upstream source and local project context.
- Verify commands, generated code, dependencies, credentials, and external service behavior before applying changes.
- Do not treat examples as a substitute for environment-specific tests, security review, or user approval for destructive or costly actions.
