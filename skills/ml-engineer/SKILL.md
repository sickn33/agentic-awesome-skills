---
name: ml-engineer
description: "Package a trained model for batch or online inference, check training-serving parity, evaluate failure paths and plan a reversible rollout."
risk: critical
source: community
date_added: '2026-02-27'
---

# ML engineering

## When to Use

Use this skill to take a model from a reproducible experiment to a prediction service, batch job or edge application. Use `data-scientist` to design the statistical evaluation and `mlops-engineer` for registry permissions, release policy and operational ownership.

## Prerequisites

Obtain the prediction contract, baseline, trusted model source, target runtime and hardware. Confirm the label horizon, action, traffic shape, latency or batch deadline, fallback behavior, allowed datasets, deployment target, memory and cost budgets. Work from synthetic inputs until authorized to use real examples.

## Define the prediction contract

Record required fields and types, units, valid ranges, timestamp semantics, missing values, unknown categories and schema versions. Specify the prediction's units, class order, probability calibration, decision threshold and distinction between a prediction, fallback and error. Set limits on request size and processing time.

If training is in scope, split by time or entity before fitting transforms. Tune on training and validation data. Compare the chosen candidate with the baseline on the same untouched test set, including uncertainty, important subgroups and costly errors. Record dataset, code, seed and dependency versions. A held-out result alone does not establish serving correctness.

## Package the complete path

1. Bind the input schema, fitted preprocessing, feature order, vocabulary, weights, calibration, threshold, output labels and runtime dependencies to one artifact version. Preserve a matching prior package for rollback.
2. Check provenance and integrity before loading artifacts. Do not deserialize an untrusted pickle or execute model-supplied code. Use a reviewed format and an isolated, least-privilege environment.
3. Choose an inference path that fits the deadline and consumers. Check support for the project's actual PyTorch, TensorFlow, scikit-learn, ONNX or other runtime version before selecting an exporter.
4. Save a small authorized set of reference inputs, transformed features and expected predictions from evaluation. Compare each stage with the packaged path. Set absolute and relative tolerances in advance and check decisions near thresholds separately.

| Mode | Design choice | Failure to rehearse |
| --- | --- | --- |
| Batch | Bind predictions to stable row IDs and an input snapshot. Publish only after reconciliation. | Retry a partially completed partition and check for duplicate or missing IDs. |
| Online | Reserve time for feature reads, queueing, inference and response encoding. Bound concurrency and use a defined fallback. | Delay a feature lookup, send an obsolete schema and exhaust the queue in isolation. |
| Streaming | Track event time, deduplication keys, update order and state expiry. | Replay a duplicate and deliver a late correction. |
| Edge | Bind model, preprocessing and runtime to supported devices. | Compare precision, memory use and startup on a representative device after conversion. |

## Example

A synthetic binary classifier was evaluated with class order `[defer, accept]` and an acceptance threshold of 0.60. The reference returns `[0.39, 0.61]`. A service reading element zero would defer the same case despite returning the correct pair of scores.

Resolve the positive class from the reviewed label map. Test both sides of the threshold, the equality rule, a missing class and a nonfinite score. A rounded score of 0.60 can conceal a value of 0.5999, so compare raw values at the decision boundary. Block release on a class-order mismatch even if the numeric comparison passes.

## Measure and operate

For an approved, bounded test, record input sizes, hardware, runtime, warm-up, concurrency, duration and sample count. Report cold starts separately from steady-state throughput and latency percentiles. Include timeouts, failures, memory peaks, resource cost and fallback rate. Compare at the same offered load. After batching, caching, quantization or pruning, repeat parity and task-quality checks.

Before an authorized rollout, rehearse rollback of the full package. Define a stop condition and owner. Keep shadow predictions free of downstream actions. For an A/B comparison, predefine assignment, observation windows and guardrails. Track schema failures, missing features, latency and output shifts immediately. Recheck accuracy, calibration and supported slices once labels mature.

## Output

Deliver the serving contract, versioned package identity, parity results, load conditions, fallback behavior and rollback plan. Report which checks were run, with their actual evidence, and which remain pending.

## Network and side effects

Model packaging can write local artifacts. External tracking, paid compute, live traffic and deployments require explicit scope and authorization.

## Limitations

This guide bundles no trained model or serving runtime. Drift alone cannot establish accuracy loss or justify automatic promotion.
