---
name: kubernetes-endpointslice-readiness-audit
description: "Compare saved EndpointSlice ready, serving and terminating values for one Service and interpret publishNotReadyAddresses explicitly."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [kubernetes, endpointslice, readiness]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/c249832dd04346a64bc97514e8e815e67283c4ed/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2835. Code and third-party material have separate terms."
---

# Kubernetes EndpointSlice Readiness Audit

## Overview

Check the relationship between recorded endpoint conditions and the Service setting, preserving unknown condition evidence. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when comparing Service readiness before planned maintenance or diagnosing a terminating-but-serving endpoint in a capture.
- Use an independent PDB and workload review when assessing the availability impact of removal.

## Prerequisites

Project one Kubernetes 1.34 Service and its associated EndpointSlices into a consistent snapshot. Keep conditions as nullable booleans. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Bind the snapshots by namespace and Service association. Record publishNotReadyAddresses before interpreting ready.

### 2. Perform the task

Check the selected Kubernetes controller relationship between ready, serving and terminating. Preserve unknown condition combinations where the relationship cannot be evaluated.

### 3. Verify the result

Report the endpoint and slice index for mismatches. Confirm traffic-handling behavior with separately authorized evidence if needed.

## Examples

A terminating endpoint still serves traffic and shows ready=true while publishNotReadyAddresses=false. The illustrative expected result is `ready_condition_disagrees` with expected false. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- The audit uses the documented controller relationship and tri-state capture. It does not simulate kube-proxy, probe state, traffic routing or third-party EndpointSlice controllers.
- Consumers may take actions on unset values according to their own rules. The harness preserves missing evidence.
- The Kubernetes 1.34 EndpointSlice condition definitions guide the compatibility comparison. Actual Service traffic needs an independent observation.

## Safety and side effects

Read only the supplied projection. No service discovery, endpoint probes or API changes occur.

## Sources and related skills

- [Kubernetes 1.34 EndpointSlice conditions](https://v1-34.docs.kubernetes.io/docs/concepts/services-networking/endpoint-slices/)
- [Kubernetes v1.34.0 EndpointConditions type](https://github.com/kubernetes/kubernetes/blob/v1.34.0/staging/src/k8s.io/api/discovery/v1/types.go)
- [kubernetes-ops](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/kubernetes-ops/SKILL.md)
- [k8s-manifest-generator](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/k8s-manifest-generator/SKILL.md)
