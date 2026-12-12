---
name: data-engineering-data-driven-feature
description: "Design a measurable feature, define consent-aware analytics, validate experiment assignment and decide whether to roll out, revise or stop."
risk: critical
source: community
date_added: "2026-02-27"
---

# Data-driven feature development

## When to Use

Use this workflow to take a feature hypothesis from product evidence to an instrumented implementation and an experiment decision. Use a descriptive analysis first if the observed problem, eligible audience or baseline remains unclear.

## Prerequisites

Establish the product decision, owner, expected benefit, harms, supported clients and current data collection permissions. Identify the existing flag system, event pipeline and analysis environment. Use the roles below as responsibilities. Delegate only when authorized and available. A single engineer can keep the same records without any agent framework.

## Network and side effects

Obtain authorization before installing tracking code, sending events, changing live flags, spending money or exposing users to an experiment. Use synthetic events and a disabled default while preparing changes.

## 1. Write the experiment plan

The analyst reconciles the funnel from raw counts and notes incomplete observation windows, repeated users, changes in tracking and differences in audience mix. The product owner names the behavior the intervention should change and a competing explanation.

Before examining treatment outcomes, document the following.

- Eligibility determined before assignment, the unit of randomization, allocation ratio and whether people can affect each other across groups. Use a shared account or team as the unit when individual assignments would interfere.
- One primary metric with numerator, denominator and observation window. Define guardrails, unacceptable harm, success criteria and how to handle missing outcomes.
- Baseline, smallest practically useful improvement, planned detectable effect, sample size calculation, traffic assumptions, enrollment duration and follow-up delay. Account for clustering, attrition and multiple comparisons where relevant.
- Analysis population, estimator, uncertainty method and decision rule. Use a fixed end point or a preplanned sequential design. For Bayesian decisions specify priors, loss and stopping rules. Do not select the method after seeing which produces a favorable answer.

If feasible traffic cannot resolve the intended effect, narrow the question or treat the work as a feasibility pilot.

## 2. Connect assignment to the implementation

Choose one authoritative assignment point. Keep the assigned variant stable across retries, devices and service calls for the chosen unit. Version allocation changes. Preserve the original experience when the flag service is unavailable and count fallbacks separately.

| Record | Minimum purpose | Consistency check |
| --- | --- | --- |
| Assignment | Bind an eligible unit to an experiment version, variant and assignment time | One assignment per unit and experiment version |
| Exposure | Record the first delivery of the variant and client version | No exposure before assignment or to the other variant |
| Outcome | Record a defined success with a deduplication key and event time | Count each eligible unit at most once for a binary metric |
| Guardrail | Capture an approved failure or latency measure | Confirm collection works equally in both variants |

Use only necessary, consented fields with approved retention and access controls. Prefer scoped pseudonymous keys. Exclude typed content, session recordings, raw identifiers and secrets. Keep event time distinct from arrival time. Treat exposure as a diagnostic alongside the planned assignment-based comparison.

For an ML-backed feature, capture the model and feature versions and whether inference fell back. Compare like-for-like latency and error rates. Keep the control path independent of candidate availability.

## 3. Prove the measurement works

Before any rollout, trace a synthetic unit from the server decision through the client, collector, deduplication step and final aggregate. Exercise the following cases.

- A retry preserves the assigned variant and a repeated event does not inflate conversion.
- A late outcome lands in the correct observation window or is flagged under the agreed lateness rule.
- A user outside the approved collection scope produces no unauthorized event.
- A missing exposure stays visible in the diagnostic counts. A unit that never sees the feature stays in the assignment-based denominator.
- A disabled flag restores control behavior. A client on an older schema cannot silently change the meaning of the event.

Check the expected allocation against observed distinct assignments using the planned sample-ratio check. Investigate unexplained mismatches, crossovers, missingness by arm or broken schemas before interpreting lift. Consider an A/A test if the assignment or measurement path is new.

## 4. Separate safety monitoring from outcome analysis

For an authorized release, specify who can halt it, how to revert the flag, which alerts justify an immediate stop and which cohorts belong to the analysis. Keep debugging traffic and a nonrandom pilot separate from the randomized cohort. Review guardrails throughout. A repeated check of an ordinary fixed-horizon significance test is an invalid early success rule.

After outcomes mature, compare the predeclared groups, report denominators, absolute and relative change, uncertainty and guardrails. Label exploratory subgroups. Document changes to the protocol, costs, unresolved risks and any reason the result cannot support a rollout.

## Example

A fictional team randomizes 1,000 eligible accounts per arm to two onboarding flows. The metric is a first completed project within seven days of assignment. After a full week of follow-up, 200 control accounts and 220 treatment accounts finish. Only 800 treatment accounts actually saw the new page. In this example all 220 treatment completions came from those 800.

The assignment-based result is 20% versus 22%, a 2 percentage point increase or 10% relative lift. Dividing the treatment successes by 800 would give 27.5% and change the comparison group. Investigate the 200 missed exposures and compare delivery rates in both arms. Check the planned uncertainty interval, required sample and guardrails before a decision. A positive point estimate alone does not justify expansion.

## Output

Return the experiment plan or a decision record with rollout status, primary estimate, uncertainty and guardrails. Include the experiment version, event definitions, implementation changes, observed checks and assignment and exposure counts. Where results exist, choose one outcome.

- Expand under the approved plan when the decision criteria and delivery checks pass.
- Revise the design for a new experiment when evidence is inconclusive.
- Stop and document the cause when a guardrail fails or the measurement is invalid.

## Limitations

This guide provides no analytics credentials or live deployment mechanism. Consent, data retention and release decisions belong to the authorized team. Observational comparisons and exposure-only summaries cannot substitute for the planned randomized comparison.
