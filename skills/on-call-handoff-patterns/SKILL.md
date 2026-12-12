---
name: on-call-handoff-patterns
description: "Effective patterns for on-call shift transitions, ensuring continuity, context transfer, and reliable incident response across shifts."
risk: critical
source: community
date_added: "2026-02-27"
---

# On-call shift handoff

## When to Use

Prepare a shift summary, transfer an active investigation, or plan a change of incident leadership. Use the incident runbook for triage and recovery decisions. A handoff records who owns the next decision and how they will recognize it.

## Prerequisites

Obtain the rotation schedule, time zone, outgoing and incoming roles, backup contact, handoff policy and latest authorized incident and change records.

## Network and side effects

Live dashboards and schedules require authorized access. Keep the draft private. Sending updates, testing notifications or changing paging routes needs separate approval.

## Confirm the coverage window

Check the effective time of the shift against the roster. Identify ownership of incident command, technical work and communications independently. A change to the on-call roster may leave the incident lead unchanged.

Draft the handoff from authorized records. Link the relevant incident ticket, dashboard, change record and runbook by their actual identifiers. Note the time each source was checked and any unavailable evidence. Redact personal information, secrets, customer payloads and private logs. Keep the document inside the approved audience.

If there is a 30-minute overlap, one option is ten minutes for the incoming responder to read the prepared notes, fifteen minutes for decisions and five minutes for access and ownership confirmation. Adapt this to the actual shift. Escalate a coverage gap before the scheduled transition.

## Template 1 — shift summary

```markdown
# Shift handoff for [service and environment]
Window [start and end with zone] · Evidence current through [time]
Outgoing [role] · Incoming [role] · Backup [role]
Transfer [proposed, acknowledged or escalated] · Effective [time or pending]

## Active incidents
| ID and severity | Current impact and window | Owner | Next decision and deadline | Evidence |
| --- | --- | --- | --- | --- |

## Investigations and temporary measures
| ID | Verified observation | Open hypothesis | Owner and next check | Expiry or reversal criterion |
| --- | --- | --- | --- | --- |

## Changes and events
| Time and zone | Planned or completed | Revision or ticket | What to watch | Who can reverse it |
| --- | --- | --- | --- | --- |

## Resolved and follow-up
| ID | Recovery evidence and time | Remaining work | Owner and due date |
| --- | --- | --- | --- |

## Coverage
- [ ] Incoming responder can access the required evidence.
- [ ] Current paging route and backup have been checked.
- [ ] Next actions, temporary overrides and deadlines have been read back.
- [ ] Acceptance, effective time and any exceptions are recorded.
```

Write “none observed” only for a checked source and interval. If the incident board was unavailable, say “active incident count unknown” and identify who will verify it. Carry unresolved work forward even when an alert clears. Preserve the first failure of a flaky test alongside any retry result.

## Template 2 — brief asynchronous update

Use when the team's procedure permits an asynchronous transfer. Preserve all active items, their deadlines and a route to the full record. If the receiver does not acknowledge by the agreed cutoff, follow the backup path.

```text
[UTC time] [team] handoff proposed from [outgoing] to [incoming].
Active [IDs, impact, owner]. Watch [condition and evidence].
Next [owner, specific action, UTC deadline]. Escalate if [condition].
Temporary changes [owner, expiry, reversal path]. Upcoming [time, risk].
Full record [approved location]. Please confirm coverage by [time].
```

## Template 3 — active incident

Use a direct briefing for an active incident where available. Prioritize a pending decision over a chronological recital.

1. State the incident ID, severity under local policy, user impact, start time, evidence cutoff and next communication deadline.
2. Name the current incident lead, operator and communications owner. Specify which role is transferring and which roles stay in place.
3. List interventions already attempted with time, target, result and reversal path. Flag uncertain outcomes so the next responder does not repeat a change blindly.
4. State the leading hypothesis, evidence against it and the next observation that would distinguish it from alternatives. Avoid presenting a forecast or suspected cause as a fact.
5. Have the receiver repeat the immediate decision, stop conditions, escalation path and next update time. Record who acknowledged each role and when. If confirmation or access is missing, keep the transfer pending and engage the designated backup under team policy.

## Example — one investigation across two shifts

The following data are fictional. At 08:55 UTC the responder has verified that no incident is open on the service board. Investigation OPS-24 remains open. Between 02:00 and 03:00 UTC, 12 of 12,000 requests timed out, or 0.1%. The backup overlapped the interval. No lock measurements are available to establish causation.

| Time (UTC) | Record |
| --- | --- |
| 08:55 | Outgoing responder proposes transfer at 09:00. OPS-24 is the only open investigation. Maintenance is scheduled for 13:00. |
| 08:58 | Incoming responder can see the ticket but lacks access to the latency dashboard. Acceptance is pending. |
| 09:00 | The designated backup confirms coverage under the rotation policy. Record the backup as acting owner and keep dashboard access open as a separate task. |
| 09:15 | Acting owner will compare timeout rates outside the backup window and request lock evidence before the maintenance review. |

The brief update must also show one investigation, pending access and the acting owner. Do not silently transfer responsibility to the intended recipient. A backup schedule change needs its own review.

## During and after the shift

Confirm access to the scoped dashboards and runbooks. Review overnight pages and recent deployments. Record every newly opened issue, failed mitigation and follow-up as it occurs. Before leaving, check the incoming responder's acceptance against the actual rotation. If fatigue or lost connectivity threatens coverage, involve the backup early.

## Output

Return the shift summary, pending decisions with owners and deadlines, temporary measures and an explicit transfer status supported by acknowledgement evidence.

## Limitations

This skill cannot verify delivery, acknowledgement or paging state without evidence. Production remediation requires authorization for the exact target. Never run production commands merely to complete the template.

## Resources

- [Google SRE — Being On-Call](https://sre.google/sre-book/being-on-call/)
- [PagerDuty On-Call Guide](https://www.pagerduty.com/resources/learn/on-call-management/)
- [Increment On-Call Issue](https://increment.com/on-call/)
