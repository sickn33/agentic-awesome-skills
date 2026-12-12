---
name: machine-learning-ops-ml-pipeline
description: "Coordinate data, modeling, engineering and operations work on one ML pipeline. Reconcile conflicting assumptions and verify each handoff before release."
risk: critical
source: community
date_added: "2026-02-27"
---

# Coordinate a machine learning pipeline

## When to Use

Use this skill when several contributors own different parts of a prediction system and their deliverables must fit together. For a single training DAG, use `ml-pipeline-workflow`. For serving parity and performance, use `ml-engineer`.

## Prerequisites

Identify the decision owner, authorized data, prediction unit, target window and baseline. Translate the request into an objective with acceptance metrics, a serving mode and resource limits.

Confirm which work is authorized. The role names below describe responsibilities. They do not imply that a Task tool, agent, cloud account or service is available. If delegation is unavailable or outside scope, handle each role in sequence and keep a single record. Share only the minimum authorized context with each participant.

## 1. Agree on a shared contract

Write one versioned specification before parallel work begins. Include the following fields.

- **Data.** Source owner, snapshot identity, row key, schema, timestamp convention, retention and quality thresholds.
- **Prediction.** Exact point in time, available features, label definition and delay, missing-data policy, output schema and action.
- **Evaluation.** Independent unit, split rule, baseline, primary metric, guardrails, uncertainty method and acceptance criteria. Reserve an untouched final holdout.
- **Operations.** Batch deadline or online latency budget, expected load, cost ceiling, target environment, authorized actions, monitoring owner and rollback package.

Assign one writer to each artifact. Let peers inspect the contract and plan tests in parallel. Block dependent implementation until the required upstream evidence is available.

## 2. Make each handoff reviewable

| Responsibility | Produce | Downstream check |
| --- | --- | --- |
| Data engineering | Versioned extract, partition inventory, quality counts and a redacted fixture | Reconcile source counts and show how duplicate keys and late records are handled. |
| Data science | Feature definitions, frozen split membership, baseline predictions and evaluation plan | Confirm feature availability at prediction time, time or group boundaries and label maturity. |
| ML engineering | Training entry point, fitted transforms, experiment record, selected model and runtime contract | Fit preprocessing inside training folds. Keep tuning away from the holdout. Compare the candidate and baseline on the same eligible cases. |
| Software engineering | Reviewed implementation, error paths, transformation tests and a reference prediction set | Verify schema, missing values, class mapping and near-threshold behavior after any optimization. |
| MLOps | Immutable package, registry identity, release configuration, authorization record and recovery plan | Match the reviewed model, features and runtime. Rehearse restoring the previous version before requesting traffic. |
| Infrastructure, when needed | Compute quotas, storage, scaling and isolation plan | Check resource limits, interrupted work, cold starts and cleanup cost. Review configuration before any provisioning. |
| Observability | Versioned metrics, alert owner, investigation steps and delayed-label quality checks | Distinguish missing telemetry, service failure, drift and measured degradation. Route alerts only with permission. |

Attach the contract revision, input versions, output identifier or digest, observations, tests actually run and open questions to each handoff. Require the recipient to record acceptance, a specific defect or a blocked dependency.

## 3. Reconcile conflicting results

First compare units, eligible IDs, evaluation windows and dataset versions. Then compare label encoding, score direction, aggregation, preprocessing and runtime. Do not average incompatible scores. Reproduce the smallest divergent case with synthetic or authorized inputs. Return the discrepancy to the owner, update the contract where necessary and invalidate affected downstream evidence.

## Example

A fictional team evaluates an order-delay predictor. Data science reports 90 correct predictions on 100 orders. The service report lists 108 correct responses on 120 requests. Both reports show 90%, but the latter includes retries.

Suppose the 20 repeated requests all had correct responses. Removing them leaves 88 correct first responses on 100 orders, or 88%. Check that both reports cover exactly the same order IDs, labels and model version. Align the first-response policy, compare predictions by order and investigate the disagreements before signing off. Keep the 120-request count for operational load reporting.

## 4. Prepare the release decision

- Select the existing tracker, storage and runner that can preserve lineage. Use feature stores for shared point-in-time features where justified. Confirm installed versions and supported integrations. A platform migration is a separate choice.
- For a batch job, verify output completeness and safe retries. For online serving, rehearse a timeout and fallback. For streams, include replay and late events. Set thresholds from the agreed workload and budget.
- A shadow test must suppress downstream writes. For a controlled experiment, define assignment, power, duration, guardrails and stopping rules in advance. For a canary, define who can stop it and the exact recovery action.
- After rollout, track data quality, errors, latency, throughput and resource use by version. Investigate shifts in traffic and features. Evaluate accuracy, calibration, impact and supported subgroups after labels mature before proposing retraining or promotion.

## Output

Return one decision record with the contract revision, completed artifacts, measured results, blocked handoffs, pending approvals and next owner. Include the condition that would reverse a hold or trigger rollback. Make unresolved assumptions visible even when all individual tasks report success.

## Network and side effects

Obtain explicit permission for delegation, transfers to providers, GPU spending, live traffic, alert delivery and deployment. Use only approved environments and redacted evidence.

## Limitations

A role assignment cannot grant infrastructure access. Generated configuration, a drift alarm or a successful job cannot establish model quality, complete coverage or safe promotion.
