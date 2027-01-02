---
platform: runpod
kind: ssh-rental
meter_stop_verb: terminate
meter_stop_irreversible: true
detach_primitive: tmux
spot_available: true
spot_grace: assume-none
shared_fs: optional
inode_cap: check-mount
free_egress: check-plan
china_mirror_needed: false
host_driver_cuda_max: machine-dependent
local_nvme: check-host
---

# RunPod Pods

Surface the volume type, retention, balance and GPU availability before renting.
Storage may keep billing after compute stops. A depleted balance can also put
data at risk. Keep an authorized copy outside the Pod.

## 1. LAUNCH

After local smoke testing and spend approval, use the console to confirm the
account, datacenter, GPU count, driver, runtime limit, storage and interruption
policy. Review the template and its startup commands, pin the image digest and
use the image environment. Register only the public key for the approved user.
Keep API credentials out of templates. Check the assigned device inside the
Pod before running the queue.

## 2. STORAGE MODEL

[Pod lifecycle](https://docs.runpod.io/pods/manage-pods), verified 2027-01.
Check the backing store in the console. Two different storage types can
appear as `/workspace`.

| Tier | Stop | Terminate | Check |
|---|---|---|---|
| Container filesystem | Treat as lost | Lost | Local quota and caches |
| Pod volume disk | Retained and billed | Lost | Tied to this Pod |
| Network Volume | Independent storage, check supported actions | Remains billable | Datacenter, volume ID, other users and balance |

Choose the compatible Network Volume at creation when needed. Measure
capacity, inode usage and write latency. Serialize writers to each distinct
path. Save full restart state regularly to approved storage independent of
the container and confirm recoverability off-platform.

## 3. NETWORK

Check the current endpoint and host key. Basic proxied SSH may lack file
transfer support. For rsync use approved full SSH with the actual mapped
port, or an authorized storage transfer mechanism. Prefer tunnels over
public dashboards. A proxy URL with TLS alone does not authenticate users.
Check the approved hub client and transfer logs before changing routes.

## 4. SPOT / INTERRUPTION + RESUME

Assume no usable warning. Write and verify full state on a timer as described
in `references/spot-resilience.md`. On retry match the authenticated manifest
to the exact job. Reconfirm budget and capacity before requesting a new GPU.

## 5. TEARDOWN / BILLING

The [management guide](https://docs.runpod.io/pods/manage-pods) distinguishes
stopping compute from removing the Pod. Check the current quote for the
running and stopped volume disk and for independent storage. Pull all required
artifacts locally, verify digests and load trusted copies before any teardown.
Obtain approval for the specific Pod and action. Termination permanently removes
the Pod volume disk. Check the actual balance and remaining resources after
the action. Network Volume deletion or changes to payment settings require
separate authorization.

## 6. DAEMON TOOL

Use a named tmux session if available and permitted. Reconcile launcher
status, step and artifact after disconnect. A session cannot survive loss
of the container.

## 7. TOP GOTCHAS

- RP1. No GPU on restart can reflect reallocation. CPU-only recovery, where available and approved, is for retrieving files.
- RP2. Disappearing dependencies can indicate container storage. Rebuild from the approved image.
- RP3. The volume disk is deleted on termination. Verify an independent backup first.
- RP4. A stopped Pod can still bill for its disk. Check stopped storage rates.
- RP5. An HTTP timeout leaves a job outcome unknown. Check the launcher before retry.
- RP6. If transfer fails, verify SSH type and the current mapped port.
- RP7. If a volume limits placement, recheck datacenter compatibility before changing the deployment.
- RP8. Low balance risks data loss. Alert the operator within budget and verify the external copy.
- RP9. For CUDA startup failures, compare the image requirements with the actual host driver.
- RP10. For missing SSH, inspect the template startup command and image entry point.
- RP11. A full container can coexist with free space on the volume. Check each filesystem independently.
- RP12. SSH sessions may have a different environment. Check presence of named settings only and use scoped secret injection.
- RP13. For large transfers, use the authorized resumable channel and check digests at the destination.

## 8. SCRIPT OVERRIDES

Follow `profiles/_schema.md` §8. Give `DATA_DIR` a private working directory.
Use a separate private job path under an independently verified Network Volume
for `DURABLE_DIR`. If unavailable, require a tested alternative before launch.
Keep credential caches off shared volumes.
