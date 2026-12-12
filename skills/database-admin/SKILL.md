---
name: database-admin
description: Expert database administrator specializing in modern cloud databases, automation, and reliability engineering.
risk: critical
source: community
date_added: '2026-02-27'
---

# Database operations and recovery

## When to Use

Plan or review database availability, recovery, capacity, access and routine maintenance. Use this for a database fleet, a single service or a recovery rehearsal. A slow query needs its plan and workload. A schema change needs a separate compatibility and migration plan.

## Prerequisites

Identify the database and owner, engine version, permitted access, failure scenario, service objectives and available backup and monitoring records.

## Network and side effects

Use supplied records first. Live queries access database or cloud services. Restores, failover, scaling and maintenance require explicit approval for each target.

## Start with the service contract

Map the exact resource to its environment, region, writer and readers, storage, clients and maintenance window. If the target is ambiguous, work from supplied diagrams and redacted metrics. Do not connect to a guessed endpoint.

Ask which failures the service must survive and what counts as recovery. Record the recovery point objective (RPO, maximum tolerable loss of recent data) and recovery time objective (RTO, maximum tolerable time to restore service). Include dependencies such as name resolution, identity, keys and application startup in the time budget.

## Inspect the current state

Collect read-only evidence for a healthy interval and the interval of concern. Match traffic, time zone and metric units. Separate observed values from configured limits and unknowns.

| Concern | Evidence | Decision |
| --- | --- | --- |
| Availability | Writer health, replica position, replication mode, failure domains and routing | Identify the component that can promote a writer and how the previous writer will be fenced. Stop if both could accept conflicting writes. |
| Connections | Pool sizes per process, process count at peak rollout, reserved slots, waits and idle transactions | Compare the total potential demand to the actual database budget before increasing any pool. |
| Capacity | CPU, IO latency, free bytes, growth, logs retained for replication and backup retention | Estimate the time to exhaust headroom under normal and peak growth. Include the temporary space needed for maintenance. |
| Access | Roles, service identities, key availability, audit coverage and recent changes | Compare privileges to intended operations. Keep secret values, connection strings and user rows out of reports. |
| Maintenance | Patch level, last successful jobs, blocked work, alert freshness and recovery history | Separate a missed job from a delayed metric. Identify which job can safely resume and who owns the decision. |

Adapt evidence to the deployment. For managed services such as RDS, Aurora, Azure SQL or Cloud SQL, distinguish provider-managed failover from application reconnection. For a Kubernetes operator, identify its desired state, volumes and reconciliation behavior. For distributed stores such as DynamoDB, Cosmos DB, MongoDB and Cassandra, verify consistency and recovery at the relevant partition or region. For analytics stores, include ingestion checkpoints and downstream consumers. A healthy primary alone does not establish that replicas, derived tables or clients are current.

## Rehearse recovery

1. Select an approved recovery point and isolated destination. Verify the backup chain, required logs, retention, access and encryption keys. Ensure the rehearsal cannot send customer messages or write to live integrations.
2. With explicit authorization, follow the engine or provider's tested restore procedure. Record elapsed time for provisioning, data recovery, log replay, reconnecting and verifying the application. Retain the original backup.
3. Compare the restored schema, constraints, sequences, grants and a representative set of known committed records with expected values. Check that the application can read and, where permitted in the isolated target, write correctly. Record the latest verified commit and any missing interval.
4. Calculate the observed loss window and time to usable service. Report an unknown bound when the source timeline or application check is missing. Identify actions needed before repeating the drill.
5. For a failover plan, name the promotion authority, preconditions, writer isolation, rerouting and reconciliation steps. Treat failback as a separate operation with its own data direction and approval.

## Example

A fictional service reserves 20 of its 200 connections for administration and replication. Twelve application processes can each request 12 connections, for a total of 144. During a rolling update four extra processes can overlap. Their combined ceiling is 192, exceeding the application budget of 180 by 12. Check actual pool waits and any other consumers, then compare reducing rollout overlap with changing the pool limit. The calculation alone cannot prove exhaustion occurred.

In a separate rehearsal, an outage begins at 10:00 UTC. The latest recoverable commit is at 09:56, database recovery finishes at 10:19 and clients pass their checks at 10:27. With a five-minute RPO and a 25-minute RTO, the four-minute loss window meets the first objective and the 27-minute recovery misses the second. Investigate the eight minutes between database and client readiness.

## Output

Provide the topology, observed versus required limits, ranked gaps and the next decision for each owner. For an infrastructure-as-code change, include the reviewed diff, affected resources, cost implications, rollout checks, stop conditions and recovery path. For each automated check or backup, specify its schedule, failure signal, escalation route and latest verified outcome.

## Limitations

This guide includes no provisioning, backup or restore tools. A successful backup log alone cannot prove recoverability. Cross-region recovery and compliance require evidence specific to the workload, provider and governing policy.
