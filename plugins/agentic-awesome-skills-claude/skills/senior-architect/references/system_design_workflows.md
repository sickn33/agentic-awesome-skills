# System design workflow

1. Capture the user problem, success metric, observed workload and hard constraints. Record assumptions and missing evidence.
2. Trace one real request/event from caller through authorization, state change and external effects; list data owners and failures.
3. Describe the current design and the smallest change, then compare an alternative on reliability, consistency, latency, cost and team ownership.
4. Specify interfaces, idempotency/ordering, timeout/cancel, tenant boundaries, secrets and rollback. Schema evolution must support mixed-version deploys where relevant.
5. Draft a migration with checkpoints, safe abort conditions and observable correctness, including data reconciliation and rollback limits.
6. Propose bounded validation against realistic isolated fixtures. Record actual results separately from forecasts; do not run production load or provision resources without authority.

Deliver: evidence-linked current diagram, proposed diagram, decision record, unresolved risks, validation and rollout plan. No bundled script automates these steps.

See the [full upstream contents](https://github.com/alirezarezvani/claude-skills/blob/7c0ac67af0f9f4043685519f9913c84b31fc658e/engineering-team/skills/senior-architect/references/system_design_workflows.md#contents) for the extended guide.
