---
name: mlops-engineer
description: "Design reproducible ML releases with experiment tracking, immutable model versions, controlled promotion, drift triage and tested rollback."
risk: critical
source: community
date_added: '2026-02-27'
---

# MLOps engineering

## When to Use

Use this skill when moving a candidate through a model registry, automating training and release checks, or investigating a model already in service. For dependencies within one training run, use `ml-pipeline-workflow`. For inference implementation and packaging, use `ml-engineer`.

## Prerequisites

Identify the approved tracking service, artifact store, registry, compute environment, deployment target and on-call owner. Obtain the data classification, retention policy, resource budget, service objectives and release policy. Without access, prepare a reviewable design with specific checks and unresolved dependencies. Do not provision resources to discover what is available.

## Separate responsibilities

| Component | Owns | Restrict |
| --- | --- | --- |
| Experiment tracker such as MLflow | Run ID, parameters, metrics, lineage and artifact references | Private rows, credentials and uncontrolled uploads |
| Workflow engine such as Kubeflow, Airflow or a managed pipeline | Stage dependencies, retries, resource limits and run identity | Production write privileges for training jobs |
| Registry and artifact store | Immutable versions, digests, schemas, evaluation reports and approval history | Overwriting approved bytes or using a moving alias as evidence |
| Delivery system | Reviewed target configuration, rollout records and traffic changes | Promotion without the approved identity and target |
| Monitoring and response | Signal definitions, alert ownership, runbooks and recovery evidence | Sending raw features or customer payloads to telemetry |

Map these responsibilities to the current stack, including SageMaker, Azure ML, Vertex AI or a Kubernetes deployment where applicable. Prefer existing services. Version infrastructure definitions and inspect proposed changes before applying them. Separate environments and service identities. Keep secret references outside artifacts and resolve them through the approved secret manager.

## Bind the release to evidence

1. **Track the run.** Capture the code revision, dataset and feature snapshots, split definition, environment or image digest, seeds, training parameters, resource use and actual cost when available. Put an explicit cap on trials, retries and accelerator hours.
2. **Register a candidate.** Record the artifact digest, preprocessing version, input and output contracts, model version, training run and evaluation report. Record the incumbent and its compatible runtime. Preserve earlier versions until the rollback window closes.
3. **Check admission.** Require evidence for schema compatibility, leakage checks, baseline and subgroup comparison, runtime parity, latency and resource limits. A skipped check remains unresolved. Restrict changes to the approval policy itself separately from candidate submissions.
4. **Approve one target.** Bind the owner, decision, time, target, artifact digest and deployment configuration together. Re-read the approved record and the current target immediately before promotion. If either changed, stop and reconcile. An alias such as `candidate` can move.
5. **Observe rollout.** When authorized, start with a bounded shadow or canary stage. Disable external actions for shadow traffic. Compare the candidate and incumbent under similar load and record the actual serving version. Define the stop rule and rollback authority before changing traffic.

## Example

A synthetic registry points `candidate` at version 18, built with transform 4. Reviewers approve version 18 for staging. A new run moves the alias to version 19 before the deployment job starts.

The job should read the approved immutable version and digest. A job that can resolve only the alias must stop on the mismatch. If version 18 is still eligible, verify the approved runtime, transform 4 and staging target before resuming under the release policy. Approval for staging grants no permission to update production.

## Monitor and recover

- **Service health.** Track errors, timeouts, throughput, queue depth, tail latency, memory, saturation and fallback rate by version. For batch jobs include missing partitions, duplicates and delivery time.
- **Data quality.** Compare missingness, schema, freshness and distribution shifts with a versioned reference. First investigate ingestion changes, traffic composition and seasonality.
- **Model quality.** Join predictions to matured outcomes under the approved retention policy. Report label coverage and delay alongside accuracy, calibration, business impact and important slices. A drift alert opens an investigation.
- **Recovery.** In an isolated environment, restore the previous artifact, transform, schema and runtime together. Verify traffic routing, health checks and reference predictions. Record elapsed recovery time, unresolved state and downstream outputs needing repair. For interrupted or uncertain deployments, inspect actual state before any retry.

## Output

Deliver the permission map, immutable release record, pass or hold decision and rollback instructions. Include the architecture, rollout sequence, monitoring queries, incident contacts and unresolved risks. Name the cost owner and the cleanup policy for temporary infrastructure. Report what was rehearsed and what was only designed.

## Network and side effects

Require authorization for data transfers, registry changes, infrastructure, deployment and external alerts. Updating a registry alias can affect downstream consumers.

## Limitations

Training and promotion are separate decisions. A scheduled or drift-triggered run can produce a candidate only within approved budgets. Do not infer compliance, availability or recovery guarantees from configuration alone.
