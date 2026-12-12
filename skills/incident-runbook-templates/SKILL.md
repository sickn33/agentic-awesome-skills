---
name: incident-runbook-templates
description: "Adaptable templates for incident response runbooks covering detection, triage, mitigation, resolution, and communication."
risk: critical
source: community
date_added: "2026-02-27"
---

# Incident runbook templates

## When to Use

Draft a service outage or database incident runbook, check whether an existing procedure is safe to follow, or organize observations during an authorized response. Use an on-call handoff when the immediate need is transferring ownership.

## Prerequisites

Identify the affected service, environment, user journey, owner, escalation policy, authorized evidence sources and approved recovery procedures.

## Network and side effects

Draft locally. Live checks contact service or database endpoints. Paging, publication, traffic changes and intervention require specific authorization.

## Put this at the top of each runbook

| Field | Record before use |
| --- | --- |
| Scope | Service, critical user journey, environment, region, account, cluster context, namespace, database and explicit exclusions |
| Authority | Incident lead, service owner, responder permissions, escalation contact and backup |
| Evidence | Dashboard or query, metric definitions, healthy baseline, observation window and time zone |
| Change control | Exact deployment revision, configuration, approved recovery procedure, stop conditions and decision owner |
| Communication | Approved channel, audience, update cadence, latest update and time of next update |
| Currency | Owner, last review, last exercise, tool versions and untested steps |

Use the team's current severity and response policy. Record observed impact, affected population, duration and uncertainty. Escalate credible data loss, suspected compromise, unknown ownership or missing access through the approved path immediately. Avoid inventing response deadlines or financial impact.

Start with authorized read-only evidence. Keep raw logs, credentials, query text and customer records out of shared updates. Every mutation requires a service-specific procedure, a verified target, explicit authority, a recovery path and an owner. Posting a message, paging someone or changing traffic requires separate authority. This template supplies no executable rollback or smoke-test scripts.

## Template 1 — service outage

### Establish impact

1. Confirm the alert time and freshness. Compare user reports, service metrics and a known-good interval. Check whether monitoring itself lost coverage.
2. Scope the impact by region, endpoint, deployment revision and dependency. Count affected operations and attempts separately. Identify the denominator and time window for every percentage.
3. On the approved cluster, inspect ready replicas, restarts, recent rollout history and events for the named service. Compare with the last known healthy configuration. A running process may still fail the critical user journey.
4. Record the first confirmed symptom, last known good state and recent changes in one time zone. Keep hypotheses separate from verified facts.

### Pick the next check

| Symptom | Read-only check | Decision before mitigation |
| --- | --- | --- |
| Broad failure | Compare ready endpoints with rollout history and dependency health. | Before rollback, verify the last good revision still supports the current schema, flags and message formats. |
| Slow responses | Compare request duration with queue time, pool waits and downstream latency. | Scaling application replicas can exhaust a shared pool. Confirm available downstream capacity first. |
| Partial failure | Group errors by route, release and redacted error signature. Check an unaffected cohort. | Limit any approved flag change to the failing path. Record the previous value and fallback behavior. |
| Traffic spike | Compare unique requests with retries, admitted traffic and queue depth. | Determine whether retries amplify load. Any capacity or admission change needs a measured limit and a reversal condition. |

### Record one intervention at a time

Capture the hypothesis, target, change, approver, operator, UTC time, expected signal, observation window and reversal threshold. Check the actual outcome before another action. If effects are unknown, inspect the current deployment and event history before repeating anything.

A successful rollout is only one signal. Confirm representative traffic, error and latency recovery, backlog drain, dependent services and data integrity. Use only a verified, authorized test that avoids real customer transactions. Reconcile ambiguous outcomes with the owner before any retry that could duplicate an operation.

## Example — distinguish recovery from lost traffic

A fictional checkout endpoint reports 60 failed attempts among 600 over five minutes, or 10%. After traffic is diverted the old endpoint reports zero attempts. Its failure percentage is undefined. Check the new route, end-to-end completions and pending outcomes before reporting improvement. If the new route shows 6 failures among 600 attempts, its observed attempt failure rate is 1%. It still takes a defined stability window and reconciliation to close the incident.

## Template 2 — database incident

Confirm the engine, instance role and database name before inspecting metrics. The following PostgreSQL example counts client sessions on the connected database without returning statement text. Adapt it to the installed version and permissions.

```sql
SELECT state, wait_event_type, count(*) AS sessions
FROM pg_stat_activity
WHERE datname = current_database()
  AND backend_type = 'client backend'
  AND pid <> pg_backend_pid()
GROUP BY state, wait_event_type
ORDER BY sessions DESC;
```

- **Connection exhaustion.** Compare pool queue length, timeouts, sessions idle in a transaction, lock waits and server capacity. A database-specific count omits other databases and reserved slots. Never terminate sessions in bulk. Route any proposed intervention to the database owner with the exact current session, owner, transaction impact and authorization.
- **Replica lag.** Compare the primary's log position with the standby's receive and replay positions on the same timeline. Matching receive and replay positions only describe what arrived. A disconnected standby may have replayed everything it received while remaining behind the primary. Last replay time can also be old during an idle period. Treat missing positions as unknown.
- **Disk pressure.** Verify the affected volume, growth rate, retained logs, temporary files and replica health. Escalate to the storage or database owner. Preserve recovery logs and backups. Never use a full table rewrite or improvised file deletion as an emergency default.

For each branch record the evidence that supports or weakens the hypothesis, approved next action and latest time to escalate. Confirm successful client operations and replicated data before declaring recovery. Pause if the writer role or data-loss boundary is unclear.

## Communication drafts

Use only confirmed facts and mark unknowns. Keep these drafts unsent until authorized.

```text
Investigating | [incident ID] | [UTC time]
We observe [symptom] affecting [scope] since [time or unknown].
[Owner] is checking [next observation]. Next update by [UTC time].

Monitoring | [incident ID] | [UTC time]
[Confirmed action] completed at [time]. [Metric] changed from [value]
to [value] over [window]. [Remaining impact or uncertainty].
[Owner] will verify [recovery criteria] by [UTC time].

Resolved | [incident ID] | [UTC time]
[Critical flow] met [criteria] during [window] with [traffic volume].
[Data reconciliation outcome]. [Remaining follow-up, owner and due date].
```

## Output

Provide a scoped runbook with impact measures, triage branches, intervention and reversal criteria, escalation owners, verification steps and unsent update drafts.

## Limitations

A template cannot establish severity, diagnose the cause or authorize access. Keep the incident open when recovery evidence is incomplete. After a response, review false leads, missing permissions and failed steps with the service owner. Update the runbook and rehearse changed decisions on a disposable scenario.

## Resources

- [Google SRE Book — Managing Incidents](https://sre.google/sre-book/managing-incidents/)
- [PagerDuty Incident Response](https://response.pagerduty.com/)
- [Atlassian Incident Management](https://www.atlassian.com/incident-management)
