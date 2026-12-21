---
name: kubernetes-pdb-eviction-feasibility-review
description: "Review a saved Kubernetes PodDisruptionBudget snapshot for percentage rounding, stale observedGeneration and inconsistent disruption allowance."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [kubernetes, pdb, maintenance]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/c249832dd04346a64bc97514e8e815e67283c4ed/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2835. Code and third-party material have separate terms."
---

# Kubernetes PDB Eviction Feasibility Review

## Overview

Compare reported voluntary-disruption allowance with a bounded, coherent controller-snapshot model. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when a reviewed PDB's selector and owner scope have been established but its reported disruption allowance is surprising.
- Confirm workload scope and current Service conditions before drawing an operational conclusion.

## Prerequisites

Capture a policy/v1 PodDisruptionBudget from Kubernetes 1.34 with metadata generation, desired settings and status fields from the same object. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Gather generation, status observedGeneration, expectedPods, currentHealthy and disruptionsAllowed. Supply exactly one size policy.

### 2. Perform the task

For a percentage use integer ceiling division over expectedPods. For maxUnavailable subtract from the expected pod count with a floor of zero. Stop the comparison when observed generation differs.

### 3. Verify the result

Compare the observed disruptionsAllowed with the model. Include generation, desired healthy or actual allowance as available and preserve stale state as unverified.

## Examples

Seven healthy pods and a maxUnavailable of 30% produce an allowance of three when the generation matches. The illustrative expected result is `budget_snapshot_disagrees` if the captured allowance is two. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- The model assumes the supplied status counts are coherent and associated with the intended workload. It does not re-evaluate selectors, controller scale or unhealthy pod eviction policy.
- Admission decisions, overlapping PDBs, pending disruptions, deletion and subsequent controller changes need separate evidence.
- Kubernetes 1.34 defines ceiling rounding for percentage budgets. Reconstructing the allowance from selected snapshot fields is a compatibility check.

## Safety and side effects

Read one local record only. No API requests, eviction attempts or budget changes occur.

## Sources and related skills

- [Kubernetes 1.34 PodDisruptionBudget rounding](https://v1-34.docs.kubernetes.io/docs/tasks/run-application/configure-pdb/)
- [Kubernetes 1.34 disruption controller](https://github.com/kubernetes/kubernetes/blob/v1.34.0/pkg/controller/disruption/disruption.go)
- [kubernetes-ops](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/kubernetes-ops/SKILL.md)
- [k8s-manifest-generator](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/k8s-manifest-generator/SKILL.md)
