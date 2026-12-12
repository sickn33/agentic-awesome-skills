---
name: service-mesh-expert
description: "Review Istio or Linkerd topology, traffic policies, mTLS, observability and multi-cluster operations within an authorized environment."
risk: safe
source: community
date_added: "2026-02-27"
---

# Service mesh architecture and policy review

## When to Use

Trace a failing service-to-service call, review an Istio or Linkerd rollout, or plan a change to routing, identity, authorization or cross-cluster failover. For an existing outage, identify the affected path and prioritize the incident lead's recovery criteria.

## Prerequisites

Identify the mesh and version, deployment mode, cluster, namespace, caller identity, destination, port, protocol and expected result. Obtain redacted policy and route evidence.

## Network and side effects

Review supplied manifests locally. Live queries need authorized access. Routing, identity and trust changes can interrupt traffic and require separate approval.

## Follow one request

1. Map the source workload, proxy or gateway, service discovery result, selected endpoint and destination workload. Mark every cluster boundary. Identify the owner of routing, certificates and access policy on each side.
2. Compare intended configuration with what each participating proxy actually received. Check resource scope, service selectors, endpoint readiness and policy propagation. Confirm whether the deployment uses sidecars, ambient components or unmeshed clients.
3. Separate name resolution, transport, workload authentication, authorization and application responses. Find the first layer where a failing call differs from a successful call made to the same destination.
4. Preserve strict mutual TLS (mTLS). Check both peer identities, trust roots, certificate validity and clock alignment using redacted metadata. Keep private keys out of evidence. A valid certificate alone does not grant application access.
5. For traffic splitting, verify that each destination has ready endpoints, matching labels and compatible policy. Compare observed routing with the configured unit of distribution. Account for sticky sessions, reused connections and retries.
6. Budget timeouts and retries across the entire call chain. Check duplicate-write behavior before retrying an operation. Review queue limits, circuit breaking, rate limits and overload behavior against the downstream capacity.
7. For multi-cluster paths, check name collisions, exported services, trust domains, gateway routing and regional capacity. Define which signal permits failover and how operators will detect traffic returning to the wrong cluster.

## Example — a canary fails only on one path

An inventory caller reaches the stable catalog service. Its requests to a canary receive a policy denial. The canary is ready and its proxy reports an authenticated peer. Confirm the observed caller identity, selected port and policy scope on each revision. Compare the effective policies before changing the route.

If the stable deployment's policy permits the intended identity while the canary's selector omits it, propose a minimal scoped correction. In an authorized isolated environment, verify the intended call on both revisions, denial of an unrelated identity and rejection of plaintext traffic. If the denial is from the application, investigate its own authorization logic instead. Never broaden trust merely to make a probe pass.

## Rollout decision

Compare errors, tail latency, saturation and proxy resource overhead to a healthy cohort. Record the previous revision, change owner, observation window and reversal threshold. Hold the rollout if the negative checks fail, the policy has not propagated or telemetry is incomplete. A permissive migration requires explicit justification, narrow scope, authorization, expiry and a tested return to strict enforcement.

## Output

Return the request path, evidence at each boundary, likely failing layer, minimal proposed change, positive and negative checks, stop conditions and rollback owner.

## Limitations

Istio and Linkerd have different APIs and policy semantics. Confirm the installed version and supported resources before supplying configuration. No cluster tooling or credentials are bundled. Distinguish a proposed policy from one observed on a running proxy.
