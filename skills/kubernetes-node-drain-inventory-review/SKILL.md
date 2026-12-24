---
name: kubernetes-node-drain-inventory-review
description: "Review a saved Kubernetes node inventory for mirror pods, DaemonSets, ownerless workloads and emptyDir data before planned maintenance."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [kubernetes, maintenance, inventory]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/c249832dd04346a64bc97514e8e815e67283c4ed/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2835. Code and third-party material have separate terms."
---

# Kubernetes Node Drain Inventory Review

## Overview

Surface workload details for a node maintenance review. Track mirror and terminal pods, verified DaemonSet ownership and local data concerns. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when a maintenance reviewer needs a bounded record of the pods on one named node and their drain-relevant characteristics.
- Review current PDB status and Service endpoint conditions independently when the maintenance decision depends on them.

## Prerequisites

Project the node-scoped Kubernetes 1.34 Pod list and verified controller evidence into the fields in the reference. Use one capture and preserve unknown ownership. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Scope pods by node and identify each namespace and pod name. Capture phase, mirror annotation, controller owner kind and whether a DaemonSet owner was verified.

### 2. Perform the task

Exclude mirror and terminal records from this inventory's blocker review. For active workloads check unverified DaemonSet ownership, ownerless pods and emptyDir volumes independently.

### 3. Verify the result

Report the affected pod and finding. Record capture time and review the current budget and endpoint evidence with the maintenance owner.

## Examples

The same inventory has a mirror pod, a verified DaemonSet and one running ownerless workload with emptyDir. The illustrative expected result is separate `ownerless_workload` and `local_data_blocker` findings for the running workload. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- The profile inventories selected flags. Sequential kubectl filters, API admission, grace periods, force switches and evictions require separate evidence.
- A list can go stale between capture and review. Storage reclaim, autoscaler behavior and ongoing availability require their own checks.
- Kubernetes 1.34 drain documentation and kubectl v0.34.0 filters explain the relevant pod classes. Reporting both active-workload blockers is a review policy.

## Safety and side effects

Use authorized local evidence. The harness reads the declared snapshot and has no cluster credentials or maintenance actions.

## Sources and related skills

- [Kubernetes 1.34 kubectl drain](https://v1-34.docs.kubernetes.io/docs/reference/kubectl/generated/kubectl_drain/)
- [kubectl v0.34.0 drain filters](https://github.com/kubernetes/kubectl/blob/v0.34.0/pkg/drain/filters.go)
- [kubernetes-ops](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/kubernetes-ops/SKILL.md)
- [k8s-manifest-generator](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/k8s-manifest-generator/SKILL.md)
