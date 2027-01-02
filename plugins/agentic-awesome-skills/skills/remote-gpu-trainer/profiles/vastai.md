---
platform: vastai
kind: ssh-rental
meter_stop_verb: destroy
meter_stop_irreversible: true
detach_primitive: tmux
spot_available: true
spot_grace: assume-none
shared_fs: host-dependent
inode_cap: host-dependent
free_egress: host-dependent
china_mirror_needed: false
host_driver_cuda_max: host-dependent
local_nvme: host-dependent
---

# Vast.ai marketplace instances

Surface the offer end date, storage fees and transfer rates up front.
A host operator may have access to the workload. Use only material authorized
for the specific environment. Host verification alone does not ensure privacy.

## 1. LAUNCH

Run the small local test first. Compare current console offers by GPU model,
available disk, driver, direct access, reliability and total budget including
startup, downtime and transfer. Inspect the approved image and entry command.
Pin its digest and use its environment. Confirm rental authorization before
selecting the offer. Record the resulting instance ID separately from the
offer ID and check the GPU in the container. Never expose a key in an image,
CLI argument or startup script.

## 2. STORAGE MODEL

Confirm the actual mount, region, machine, inode and byte limits before use.

| Tier | Stop | Destroy instance | Limit to check |
|---|---|---|---|
| Container disk, often `/workspace` | Billed while retained | Deleted | Requested size and layers |
| Separate local volume | Billed | Check independent retention | Machine placement and capacity |
| Approved external storage | Independent | Independent | Provider retention, fees and access |

Keep a verified copy outside the host. A machine-local volume may survive
the instance yet become inaccessible if the machine disappears. Inspect
the stored copy after sync and test restoring the authenticated state.

## 3. NETWORK

Check the SSH type, current mapped port and trusted host fingerprint.
A proxy may limit large transfers. If permitted, use restricted direct SSH
for resumable rsync and test a small approved round trip before committing
large transfers. Check costs in both directions. Keep dashboards private.
Use official sources and private caches, without exposing credentials to
a third-party proxy.

## 4. SPOT / INTERRUPTION + RESUME

Interruptible capacity can pause abruptly. Check the desired and actual
states and the contract end. A scheduled or paused instance may come back,
so rule out a live writer before any replacement. Use bounded checks and
reconcile spend, lease and output ownership. Do not start a second paid job
or change a bid without approval. Resume only from authenticated compatible
state, as in `references/spot-resilience.md`. Test recovery offline first.

## 5. TEARDOWN / BILLING

[Instance pricing](https://docs.vast.ai/guides/instances/pricing), verified 2027-01. Stopping compute leaves instance storage charges. The `destroy`
action ends those charges and deletes the instance disk. Confirm the exact
ID, local verified copies, restore test and explicit approval first. Check
the final account state, including active contracts, separate volumes and
bandwidth. Do not delete independent volumes as a side effect. A low balance
can trigger payment or eventual data loss. Confirm current account terms.

## 6. DAEMON TOOL

A named tmux session can outlive an SSH connection. A container restart
can end the session. Review any existing startup hook for duplicate launches
and spending limits. Never add automatic retries implicitly.

## 7. TOP GOTCHAS

- VAST1. Charges while stopped can be disk fees. Check the offer and current bill.
- VAST2. A transfer exit code alone misses corrupt content. Compare authenticated digests and load the expected artifacts.
- VAST3. Scheduling may wait on the original GPU. Recheck that allocation before considering alternatives.
- VAST4. Missing progress can reflect preemption. Check state and the last durable step.
- VAST5. A driver mismatch can disable CUDA. Compare framework, image and host support.
- VAST6. A changed port can break SSH. Get the new endpoint from the trusted console.
- VAST7. An offline host can strand a local volume. Verify off-host recovery.
- VAST8. Slow proxy transfers need a tested, authorized resumable channel.
- VAST9. Repeated downloads multiply bandwidth charges. Stage approved data once per run.
- VAST10. When disk is full, inspect quota and inodes before requesting more capacity.
- VAST11. Treat a key recorded in an image or startup log as exposed. Follow the operator's incident procedure.
- VAST12. Before moving a job, confirm the destination can see the exact storage.
- VAST13. For slow image pulls inspect permitted status only. Some log commands upload logs to a URL. Require separate approval and redaction.

## 8. SCRIPT OVERRIDES

Use `profiles/_schema.md` §8 and private job paths. `DATA_DIR` may live under
`/workspace`. Set `DURABLE_DIR` only on verified mounted storage with a tested
off-host backup. If only a bucket API is available, the filesystem templates
cannot establish durability. Require a reviewed uploader and restore test
before using a different workflow.
