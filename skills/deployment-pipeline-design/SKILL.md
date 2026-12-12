---
name: deployment-pipeline-design
description: "Architecture patterns for multi-stage CI/CD pipelines with approval gates and deployment strategies."
risk: critical
source: community
date_added: "2026-02-27"
---

# Deployment pipeline design

## When to Use

Design or review the path from an accepted commit to a verified production change. Use this guide to decide what may run in parallel, which artifact advances, who approves it, how to observe the rollout and when to stop. A design review alone authorizes no release.

## Prerequisites

Identify the service, region, environment, release owner, prior revision, candidate commit, critical user journey and dependencies. Read the actual CI rules and runbook.

## Network and side effects

Design review is read-only. Publishing artifacts, changing traffic, notifying others and restoring a release require authorization for the exact target.

## Define the change

Confirm the environment protection and deploy identity. Establish the data migration requirements, allowed deployment window, available capacity, ownership of stop decisions and access to monitoring.

For each stage name the inputs, permitted identity, evidence produced and blocking conditions. Separate untrusted PR validation from protected release work. A job that builds untrusted input must have no production credentials or route to write trusted release artifacts.

## Design the stages

| Stage | Required evidence | Stop when |
| --- | --- | --- |
| Source | Reviewed immutable revision and required checks on the intended base | Review is stale or a required job is missing |
| Build | Locked toolchain, exact inputs, build record and immutable artifact digest | Input or output identity is ambiguous |
| Verify | Tests, policy checks and scans bound to that revision and artifact | A gate failed, was skipped or examined different bytes |
| Staging | Same digest deployed to an approved staging target, with configuration differences listed | Target identity or dependency compatibility is uncertain |
| Approval | Authorized decision naming the candidate, destination and recovery revision | Artifact, environment, approver set or window changed |
| Rollout | Serialized change with bounded exposure and a monitored hold at each step | Another operation is active, observations are incomplete or a threshold is crossed |
| Close | Observed deployed digest, user-facing checks and baseline comparison | Only the deployment command's exit status is known |

Build once. Transfer the reviewed artifact between jobs and verify its digest against a trusted record at each handoff. Give each job its own checkout or explicit artifact input, pinned tools and scoped credentials. Run independent checks in parallel while preserving the gate that joins them. Caches may accelerate work but cannot serve as promotion evidence.

## Protect the decision

- Verify who may approve and bypass the platform's protected environment, whether self-approval is allowed and whether independent reviewers are required. A manual button, elapsed delay or notification alone cannot prove approval.
- Bind any multi-approver rule to the same candidate and target. On a superseding release, cancel or retire the stale proposal before it can promote. Recheck the live target and expected previous digest immediately before a change.
- Specify a lock per target, bounded wait, release conditions and recovery owner. If a write times out, reconcile the actual deployment and controller history before deciding whether another operation is safe.
- Use only authorized notification destinations. Exclude credentials, private logs and sensitive deployment parameters.

## Choose a rollout

| Strategy | Appropriate when | Critical check |
| --- | --- | --- |
| Rolling | Old and new replicas can coexist | Readiness, surge capacity, version skew and database compatibility |
| Blue-green | A parallel environment and controlled routing switch are available | Session continuity, background workers, shared state and verified route back |
| Canary | The candidate cohort and stable baseline are separately observable | Traffic distribution, sample size, error budget and an enforced hold before each expansion |
| Feature flag | Deployment and user exposure can be separated | Default state, fallback behavior, owner, expiry and permanent effects of writes |

For a data migration, split compatible expansion, backfill, verification and retirement. Identify the last revision that can read the new data. Delay removal of old fields until dependent services and the recovery plan permit it.

## Example

A fictional API has a healthy prior release. The team proposes exposure at 5%, 25%, then 100%. For each partial stage it requires at least 15 minutes and 1,000 candidate requests, a comparable stable cohort and a candidate failure rate no more than 0.5 percentage points above stable. These values illustrate a decision rule. Choose actual limits with the service owner before rollout.

| Observation | Calculation | Decision |
| --- | --- | --- |
| After 15 minutes only 300 candidate requests arrived | Minimum volume missing | Hold. Stop at the agreed timeout if volume stays too low. |
| Candidate has 12 failures in 1,200 requests and stable has 20 in 10,000 | 1.0% versus 0.2%, a gap of 0.8 percentage points | Stop expansion and invoke the reviewed recovery decision. |
| Metrics return an empty array | No denominator | Mark verification incomplete and escalate. |

Use consistent time windows, request definitions and retry treatment. Check latency, saturation and a business-critical transaction too. Even a passing illustration cannot establish statistical significance. At full exposure, compare against the predeclared historical baseline if the live control is gone.

### Check a promotion predicate locally

The following Python example evaluates an already validated pair of counts for the partial stage above. The caller must first check source identity, metric freshness, equivalent time windows, cohort labels and minimum stable volume. This predicate has no deployment capability.

```python
def compare_errors(minutes, candidate_total, candidate_failed, stable_total, stable_failed):
    values = (minutes, candidate_total, candidate_failed, stable_total, stable_failed)
    if any(type(x) is not int or x < 0 for x in values):
        return "invalid"
    if candidate_failed > candidate_total or stable_failed > stable_total:
        return "invalid"
    if minutes < 15 or candidate_total < 1000 or stable_total == 0:
        return "hold"
    # Cross-multiply to compare the difference against 0.005 exactly.
    difference = candidate_failed * stable_total - stable_failed * candidate_total
    if 200 * difference > candidate_total * stable_total:
        return "stop"
    return "error check passed"
```

```python
assert compare_errors(15, 300, 1, 10000, 20) == "hold"
assert compare_errors(15, 1200, 12, 10000, 20) == "stop"
assert compare_errors(15, 1000, 7, 10000, 20) == "error check passed"
assert compare_errors(15, 1000, 1001, 10000, 20) == "invalid"
assert compare_errors(15, 1000, 0, 0, 0) == "hold"
```

The third case is exactly at the agreed limit. Only the error check passes. The pipeline must still enforce timeouts, critical incident stops, other health checks and explicit promotion policy.

## Recovery and evidence

Before rollout, verify the prior artifact remains available, its configuration still works and reversal is authorized. On failure, stop promotion. Determine whether the candidate actually reached the target. A failed build or a failure before any deployment must not trigger an indiscriminate rollback of an unrelated revision.

If the current digest matches the failed candidate and reversal is safe, follow the approved procedure for restoring the exact previous digest or routing traffic back. For irreversible writes, pause and involve the data owner before choosing restoration or a forward repair. Verify recovery with the same application checks and record any residual effects.

## Output

Return the stage diagram, artifact and approval records, observed versus intended traffic, decision times, failed checks and recovery state. For longer-term improvements compare lead time, deployment frequency, failure rate and recovery time over equivalent periods with named denominators.

## Limitations

Validate metric status, time range, labels, finite values and denominators. Missing or malformed metrics must block promotion. A health endpoint cannot establish that a user journey works. Verify permissions, commands and rollback support against the protected target before execution.
