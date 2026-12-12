---
name: access-review
description: "Use for quarterly access audits and permission recertification in AWS IAM, GitHub and Okta. Review possible dormant accounts, record owner decisions and prepare evidence from approved exports."
category: security
risk: critical
source: https://github.com/BagelHole/DevOps-Security-Agent-Skills
source_repo: BagelHole/DevOps-Security-Agent-Skills
source_type: community
date_added: '2026-09-20'
license: MIT
license_source: https://github.com/BagelHole/DevOps-Security-Agent-Skills/blob/main/LICENSE
compatibility: Checklist and framework guidance; no privileged tooling required. Apply
  controls through your own change process.
metadata:
  author: devops-skills
  version: '1.0'
---

# Access Review

Implement periodic access review processes for AWS IAM, GitHub, Okta, and other identity providers, including reporting, certification workflows, and unused permission detection.

## Access Review Process

```yaml
access_review_workflow:
  1_scope:
    actions:
      - Define systems in scope for the review cycle
      - Identify review owners (managers, system owners)
      - Set review timeline and deadlines
      - Generate access inventory from all identity sources
    frequency:
      privileged_access: Quarterly
      standard_access: Semi-annually
      service_accounts: Quarterly
      api_keys: Monthly

  2_extract:
    actions:
      - Pull current access data from all systems
      - Correlate identities across platforms (SSO mapping)
      - Enrich with last login and activity data
      - Flag accounts for review (inactive, over-privileged, orphaned)

  3_review:
    actions:
      - Assign review items to appropriate managers
      - Manager certifies each user's access (approve/revoke/modify)
      - Risk-based prioritization (privileged users reviewed first)
      - Escalate non-responses after deadline
    decisions:
      approve: "Access is appropriate for current role"
      modify: "Access needs adjustment (reduce/change scope)"
      revoke: "Access is no longer needed"

  4_remediate:
    actions:
      - Revoke access flagged for removal
      - Modify access as directed by reviewers
      - Document exceptions with justification
      - Confirm changes with system owners
    sla:
      revocations: "Complete within 5 business days of decision"
      modifications: "Complete within 10 business days"
      exceptions: "Approved by security team, documented, time-limited"

  5_report:
    actions:
      - Generate completion metrics (% reviewed, % on time)
      - Document all decisions and actions taken
      - Archive evidence for compliance audits
      - Identify process improvements for next cycle
```

## Review boundaries

Confirm exact tenant/accounts, read-only credentials, review period and authorized
reviewers. Store reports privately with defined retention; proposed cadence/SLA
numbers are examples, not compliance certification. Identity joins need verified
immutable IDs, not matching display names. Owner approval and a recovery/break-glass
plan are required before modifying access; inactivity heuristics never authorize
revoking production service accounts automatically.

## AWS IAM Access Review Scripts

Obtain the IAM credential report through a read-only scoped client, poll boundedly
until complete, and decode it once into a private file. Failure/unsupported values
are unknown, never zero/inactive. Use named CSV columns, not positional awk fields:

```python
import csv

def review_console_mfa(report_path):
    candidates = []
    with open(report_path, newline="", encoding="utf-8") as source:
        for row in csv.DictReader(source):
            if row.get("password_enabled") == "true" and row.get("mfa_active") == "false":
                candidates.append({"user": row["user"], "finding": "review_console_mfa"})
    return candidates  # Private review data, not automatic disable actions.
```

Compare timezone-aware last-use/creation times and both access-key slots with an
agreed threshold; missing history may mean never-used, unsupported or unavailable.
Password last-use alone is not overall account inactivity. Effective privilege
requires user/group/role/inline policies, boundaries, SCPs and resource policies;
policy-name matching is only a hint. Cross-account trust needs structured principal
and condition analysis, not grep or an AWS-account substring. No key or access is
revoked solely because a report marks it stale.

## GitHub Access Review

Use approved private exports for one organization and review period. Keep each
run in a new private location. Preserve prior reports and record missing scopes,
permission errors, page counts and export times before joining records.

| Evidence | Decision to review | Limits |
| --- | --- | --- |
| Organization membership and owner roster | Does every owner still have a current sponsor? | Site administration alone does not establish organization ownership. |
| Repository grants and team membership | Can the reviewer trace direct and inherited roles to an approved request? | Check expected repositories against the export inventory. |
| Outside collaborators and pending invitations | Is there an active sponsor and an expiry date? | A pending invitation is distinct from active membership. |
| Deploy key inventory | Does a current service owner confirm the need for each grant? | Use opaque identifiers only. Never collect key material. |

For a denied, truncated or missing export mark the relevant scope incomplete.
Do not infer that a missing repository has no grants. Keep branch policy review
separate from membership certification.

## Okta Access Review

Use a secret-aware SDK/client against the approved Okta HTTPS domain; do not put
SSWS tokens in curl arguments. Disable unexpected redirects, set deadlines and
bounded page/retry budgets, and follow only same-origin API `Link: rel=next` URLs.
Enumerate users, factors, apps/assignments and admin roles with pagination; a
single `limit=200` response is incomplete. Iterate structured app IDs, not CSV
rows containing quoted commas. Record permissions/errors/coverage explicitly.
Factor enrollment is not proof that the current sign-on policy requires MFA or
that a user's enrollment is usable. Compare current authenticators, policy and
assignment data before recommendations. Keep names/email inventories restricted.

## Review service activity and external access separately

Use an authorized export for a single scope and time window. Require the export
owner to reconcile all pages with the expected inventory. Preserve the scope,
report date and any collection errors with the evidence. Only mark coverage
complete after that reconciliation. A final page alone cannot establish coverage.

For activity review, compare timezone-aware timestamps to an agreed cutoff.
Old activity prompts owner review. Missing, unsupported or malformed history
stays unknown. The following local example takes a verified coverage flag and
a normalized ISO timestamp. It makes no network calls or permission changes.

```python
from datetime import datetime

def review_activity(last_seen, cutoff, *, coverage_complete):
    if coverage_complete is not True:
        return "incomplete_scope"
    if not isinstance(cutoff, datetime) or cutoff.utcoffset() is None:
        raise ValueError("Provide a timezone-aware cutoff")
    if not isinstance(last_seen, str):
        return "unknown"
    try:
        observed = datetime.fromisoformat(last_seen)
    except ValueError:
        return "unknown"
    if observed.utcoffset() is None:
        return "unknown"
    return "owner_review" if observed < cutoff else "activity_recorded"
```

With a cutoff of `2026-01-01T00:00:00+00:00`, a complete record dated
`2025-12-01T00:00:00+00:00` returns `owner_review`. The same record from
an unfinished export returns `incomplete_scope`. Neither result authorizes revocation.

For external access, use a separate complete report for the approved account
and region. Review the resource, principal, action and conditions with the
resource owner. An external grant can be legitimate. It says nothing about
last use. Record exceptions and follow-up dates separately from activity.

## Contents

- [Certification Workflow Automation](references/details.md#certification-workflow-automation)
- [Access Review Checklist](references/details.md#access-review-checklist)
- [Best Practices](references/details.md#best-practices)

## When to Use

- Conducting quarterly or annual access reviews for compliance (SOC 2, HIPAA, PCI DSS, ISO 27001)
- Identifying and removing stale accounts and unused credentials
- Certifying that current access levels match job responsibilities
- Detecting excessive privileges and dormant service accounts
- Generating evidence for auditor requests on access governance

## Limitations

- Guidance and checklists only; not legal advice and not a substitute for a qualified auditor.
- Docs-only import: upstream templates and scripts not bundled.

### Example

```markdown
Using the redacted team membership export and owner roster, list accounts
with no current owner. Separate confirmed departures from missing evidence.
Return the account alias, permission, reviewer, decision and follow-up date.
Do not change any access.
```

> Adapted from [BagelHole/DevOps-Security-Agent-Skills](https://github.com/BagelHole/DevOps-Security-Agent-Skills) (MIT); frontmatter, When to Use/Limitations, and safety boundaries added for upstream compliance. Docs-only import: helper scripts and templates not bundled.
