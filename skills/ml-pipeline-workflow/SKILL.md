---
name: ml-pipeline-workflow
description: "Build or repair a machine learning DAG with explicit stage inputs, safe retries, time-aware splits, model validation and a separate deployment decision."
risk: critical
source: community
date_added: "2026-02-27"
---

# ML pipeline workflow

## When to Use

Use this skill to turn a training notebook into a repeatable workflow, review a failed DAG or add batch, streaming or scheduled retraining to an existing project. It covers the dependencies and outputs of one pipeline. Use `mlops-engineer` for platform permissions and release governance.

## Prerequisites

Collect the prediction unit and horizon, data owner, source snapshot, label delay, expected refresh schedule, success metric, baseline and authorized execution environment. Identify the workflow engine and its version before writing adapter code. Start with a local design if credentials, budget or target access are missing.

## Define the stages

Make the output of every stage a versioned input to the next. Reserve evaluation and approval steps even for the first implementation. This YAML describes a dependency graph. It needs an adapter for Airflow, Dagster, Kubeflow, Prefect or another runner.

```yaml
stages:
  - name: snapshot
    dependencies: []
  - name: validate_data
    dependencies: [snapshot]
  - name: split
    dependencies: [validate_data]
  - name: baseline
    dependencies: [split]
  - name: train_and_select
    dependencies: [split]
  - name: evaluate
    dependencies: [baseline, train_and_select]
  - name: package
    dependencies: [evaluate]
  - name: approve
    dependencies: [package]
  - name: deploy
    dependencies: [approve]
```

A completed job can still return a rejected candidate. Have the next stage check the upstream decision and artifact identity in addition to the task status. In a design-only run, stop before any release action.

| Stage | Required output | Stop condition |
| --- | --- | --- |
| Snapshot and validation | Immutable source version, schema, freshness, key counts and quality report | Missing partition, unexplained duplicate, unauthorized data or incompatible schema |
| Split | Frozen membership, cutoff times, label windows and group overlap check | Related entities leak across a required group split or outcomes are still immature |
| Baseline and training | Baseline rule, fitted transforms, selected model and experiment history | Inputs differ between runs, training budget exhausted or tuning touches the holdout |
| Evaluation | Paired candidate and baseline results on the untouched holdout, uncertainty, slices and decision | Required evidence missing, threshold missed or unacceptable regression |
| Packaging | Candidate digest, preprocessing, runtime, schemas and reference input/output checks | Serving decisions differ beyond agreed tolerances |
| Approval and delivery | Scoped approval, target, recorded version, health checks and rollback package | Artifact drift, missing approval, wrong target or failed readiness checks |

Fit transforms inside each training fold. Choose hyperparameters and thresholds on validation data. Log the code revision, dependency versions, feature definition, random seeds and actual configuration. For distributed jobs record worker count and checkpoint lineage. A final holdout opened for diagnosis is no longer untouched for a revised model.

## Example

A fictional weekly job predicts events in the next seven days. Outcomes arrive two days after the window closes. At a cutoff of **10 May at 00:00 UTC**, a row scored **1 May at 00:00 UTC** has a seven-day window ending 8 May and a label due 10 May. A row scored 2 May has a label due 11 May.

Include the first row in training only if the complete label was already available at the cutoff. Exclude the second even if a later extract contains its outcome. Record the cutoff and label availability time in the split manifest. A retry on 12 May must reproduce that membership or start a new run with a different snapshot.

## Retries and recovery

1. Derive a stage identity from the named input versions, code, configuration and environment. Write each attempt to its own staging location. Verify the output before publishing a completion record.
2. On retry, accept a previous result only when its identity, content digest and validation record match. Investigate uncertain writes before repeating them. Retry transient infrastructure failures within a cap. Quarantine invalid data instead of retrying it unchanged.
3. When a feature definition changes, invalidate its fitted state and downstream consumers. If the same definition also affects the baseline, rerun that branch. Retain the prior lineage.
4. For a live incident, follow the approved rollback plan and verify the restored version and error rate. Record which partitions or downstream outputs might need correction.

## Adapt the graph

- **Batch training.** Check complete input partitions, training cutoff and output counts. Compare a retry with a clean run on a small synthetic partition before scheduling.
- **Streaming features.** Define event and arrival time, late data policy, deduplication key and state expiration. Compare online feature values with point-in-time offline reconstruction, including an out-of-order event.
- **Continuous training.** Treat drift as a signal to investigate input quality and delayed labels. Bound any approved retraining schedule. Run evaluation for every candidate before an independent release decision.
- **Deployment.** Set an observation window, stop rule, monitoring owner and rollback test before switching traffic. Keep shadow outputs free of operational side effects. Track task quality again when outcomes arrive.

## Supporting material availability

This bundle contains the inline procedure only. The original external materials below are absent.

- `<support-root>/assets/pipeline-dag.yaml.template`
- `<support-root>/references/data-preparation.md`
- `<support-root>/references/model-training.md`
- The model validation and deployment guides, training configuration and validation checklist named `model-validation.md`, `model-deployment.md`, `training-config.yaml` and `validation-checklist.md`.

No verified download source is supplied. When an upstream-specific step depends on one of these files, request the original installation or material, check its provenance, license and requirements, and inspect its contents before use. Never invent missing assets, substitute unrelated files or claim that an unavailable procedure ran. The inline design can proceed independently.

## Output

Return the graph, inputs, artifact references, verified stage outcomes and unresolved blockers. Identify the first stage that must be repeated after any correction.

## Network and side effects

A pipeline run can write artifacts and checkpoints. Obtain separate authorization for cloud training, data sharing, paid runs, external tracking and deployment.

## Limitations

This graph is conceptual. It cannot start jobs or grant deployment approval. Do not infer production readiness from a parsed configuration.
