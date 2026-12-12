---
name: git-pr-workflows-onboard
description: "Plan repository onboarding from least-privilege access through a first reviewed pull request, with role-specific setup, fallback checks, mentoring and 30/60/90-day milestones."
risk: critical
source: community
date_added: "2026-02-27"
---

# Onboard a repository contributor

## When to Use

Plan a route from first access to an independently reviewed change. Adapt the plan to a new employee, an open-source contributor or an experienced engineer joining an unfamiliar team.

## Prerequisites

Identify the role, first task, mentor, collaboration hours and available access. Locate the contribution guide, ownership rules, review template and CI definitions.

## Network and side effects

A draft stays private. Invitations, role grants, purchases, recordings and PR publication affect people or external systems. Obtain the relevant permission first.

## Identify the first outcome

Adapt the plan to experience, start date, available equipment and any accessibility preferences the contributor chooses to share. Distinguish documented requirements from team habits that need confirmation.

Choose one observable goal, such as tracing a request from a handler to a test and preparing a small regression fix. Prefer an issue with a reproducible symptom, an owner and a limited diff. Avoid requiring production access for the first exercise.

## Before arrival

| Owner | Preparation | Ready when |
| --- | --- | --- |
| Manager or maintainer | Agree on the first task, success criteria, buddy and backup contact | The contributor knows where to ask and who can review |
| IT or repository owner | Confirm hardware, approved identity, MFA, repository access and a sandbox | The contributor can use their own identity with minimum permissions |
| Buddy | Verify the documented setup for the target platform and revision | There is a first check, expected output and fallback for missing services |
| Contributor | Review approved materials and flag obstacles | Access gaps have an owner and a next check-in |

Use the organization's approved identity process, password manager and expiring one-time setup links. Keep grants, invitations, purchases, shipping, calendar changes, welcome messages and recordings as pending proposals until separately authorized. Obtain participant consent before recording. Keep HR records, passwords, tokens, private keys, emergency contacts and personal feedback out of shared checklists.

## First session

1. Walk through one user journey and its architecture. Locate the interface contract, implementation, tests, release notes and operational owner.
2. Identify the supported runtime and package manager from checked-in pins and lockfiles. Inspect install hooks before setup. Use isolated development data and a local substitute for unnecessary external dependencies.
3. Record the revision, platform and result of one documented baseline check. If it already fails, compare with CI for the same revision, capture a redacted error and assign the environment problem separately.
4. Ask the contributor to describe the path from an issue to a protected merge, including who can approve, which checks matter and what to do when a required check is absent.

## First reviewed change

- Confirm the issue, allowed paths and acceptance criteria with the owner. Use the project's fork or topic-branch process. Preserve existing local work.
- Capture the original behavior with a small fixture. Change one thing, run the focused check and follow the repository's full contribution checks. Record unavailable dependencies and preserve required checks.
- Inspect staged files for unrelated changes, generated artifacts and sensitive data. Draft the PR using the repository template. Include the old behavior, new behavior, reproduction, observed validations and remaining limits.
- With permission to publish, open the PR through the normal route. Have the buddy explain one review decision. The contributor should be able to revise the change, point to the resolving commit and distinguish a current CI result from one on an older revision.
- For read-only contributors, use a local patch and a mock review against the same criteria. Keep publication pending. A sandbox exercise never grants merge or deployment rights.

### First PR review exercise

For a contributor working in an authorized Git checkout, have the buddy explain the result of each check before staging or sharing changes.

```sh
git status --short --branch
git diff --stat
git diff --cached --stat
git diff --cached --check
```

An unstaged parser edit and a staged test appear in different summaries. A clean whitespace check covers only the staged patch. Review both diffs and identify new untracked files before claiming the intended change is ready.

A useful draft for the date-parser exercise can fit in one review table.

| Field | Draft entry |
| --- | --- |
| Problem | 29 February is accepted in a non-leap year |
| Behavior to preserve | 29 February 2024 remains valid |
| New check | 29 February 2025 is rejected by the parser |
| Evidence | Record the exact test invocation, revision, result and skipped checks after verification |
| Boundary | No identity, service configuration or deployment change |

## Adapt the first 90 days

Agree on review points with the contributor and adjust the pace for role, schedule, access and prior experience.

| Checkpoint | Capability | Evidence and next decision |
| --- | --- | --- |
| First week | Navigate one code path with a buddy | Explain a baseline result and identify one missing setup instruction |
| Around day 30 | Prepare a focused change and respond to review | Show the diff, a regression check and a documentation correction. Resolve blockers before expanding scope. |
| Around day 60 | Own a small change across a component boundary | Identify downstream users, a rollout owner, failure signals and a recovery plan |
| Around day 90 | Handle a normal review cycle independently | Explain tradeoffs, verification and escalation. Agree on the next responsibility. |

For a remote contributor, provide an asynchronous walkthrough, a named backup and agreed response windows across time zones. Pair during overlap and leave a brief record of decisions. For a senior contributor, replace familiar setup lessons with a review of one prior design decision and its current constraints. For an occasional contributor, stop at a reviewed patch and reusable setup notes.

Shadowing an on-call rotation can teach escalation. Actual readiness needs an agreed runbook exercise, explicit sign-off and separately granted access.

## Example

A remote contributor can clone the public repository but the integration tests need a private service. The first issue is a date parser accepting an impossible date.

- The buddy confirms that parser tests use local fixtures and identifies the integration job's owner. No service credentials are shared.
- The contributor documents how the parser handles 29 February in a leap year and a non-leap year, then proposes a narrowly scoped test and correction.
- The PR draft records both expected outcomes and the local checks actually run. It lists integration verification as pending on the authorized runner.
- At handoff, the contributor can find the failed job, explain whether the failure concerns the parser or access and identify the escalation path. A slow external approval is tracked as a process blocker.

## Output

Deliver a role-specific checklist with owners and evidence, a repository map, a first-change brief, a review checklist and a private feedback channel. Include due windows and the next step for blocked items. Use observed friction to improve the guide, and keep personal information out of public retrospectives.

## Limitations

Commit counts, elapsed days and production deployments cannot establish readiness. Report a planned step as complete only after the responsible person or an appropriate record confirms it. Leave staffing, performance and employment decisions with the responsible people.
