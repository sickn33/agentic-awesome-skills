---
platform: autodl
kind: ssh-rental
meter_stop_verb: 关机
meter_stop_irreversible: false
detach_primitive: tmux
spot_available: check-plan
spot_grace: assume-none
shared_fs: regional
inode_cap: check-mount
free_egress: check-plan
china_mirror_needed: check-approved-network
host_driver_cuda_max: image-dependent
local_nvme: check-host
---

# AutoDL standard instances

**Surface to the user** the release countdown, host expiry and remaining
balance. Check for SSH免密 public-key setup, GPU notifications and private
AutoPanel, JupyterLab or TensorBoard access. Enabling notifications, exposing
services and changing credentials each require approval. See AD-DANGER below.

## 1. LAUNCH

Complete the local CPU smoke test first. Within the approved limit, check the
product, region, account, GPU, storage, host end date, image and stop plan
before 创建实例. Use the operator's registered public key and verify the host
key and current port independently. Never request a password or private key
in chat. Check the actual image interpreter, framework and device.
Some images use `/root/miniconda3/bin/python`. Use the tested environment
and respect local and remote controls.

## 2. STORAGE MODEL

[Standard instance storage](https://docs.autodl.com/instance/data-storage/instance_data),
verified 2027-01. Confirm the plan, filesystem identity, permissions,
retention and current quota. Other products can have different limits.

| Tier | After 关机 | After 释放 | Role |
|---|---|---|---|
| System disk | Until release | Lost | Image and transient files |
| `/root/autodl-tmp` | Until release | Lost | Fast, per-instance staging |
| `/root/autodl-fs` when provisioned | Separate lifecycle | Confirm independent retention | Regional shared storage |

Count distinct files and bytes on both mounts. Budget a temporary copy
alongside the previous complete checkpoint. Keep one writer per private
directory. Confirm that a second approved reader in the same region can
see the correct bytes. Keep independent verified backups off-instance.

## 3. NETWORK

Review `references/ssh_transport.md` and `references/china-network.md`.
Provider accelerators are optional. Never source arbitrary host scripts,
change global proxy settings, forward secrets through mirrors or retry
against an unapproved endpoint. For public artifacts only, a separately
approved mirror requires a clean credential-free session and independent
digest verification. Keep monitoring local unless separately authorized.

## 4. SPOT / INTERRUPTION + RESUME

Plan for abrupt power loss, maintenance and host retirement. Write full
state periodically to the approved durable target and verify a local
restore. On retry require the authenticated manifest, correct run identity,
matching software and valid state. A final `best.pth` alone cannot restore
training. See `references/spot-resilience.md`.

## 5. TEARDOWN / BILLING

**AD-DANGER.** Standard instances can be automatically released after **15
consecutive days** shut down. Host retirement can force release sooner.
Check the actual console deadline before planning a pause. Release removes
the instance disks irreversibly. Review current charges for compute,
additional storage and any no-GPU mode separately. Confirm exactly what
关机 and 释放 do on this plan. Before either action, pull the expected
artifacts locally, check their digests, load trusted copies, test full resume
and obtain explicit approval for that action and instance. Confirm the new
state, retention and remaining charges.

## 6. DAEMON TOOL

A named tmux session, if available and authorized, survives SSH disconnects.
It ends on reboot. Use an immutable queue, reviewed wrapper and private
log path. A `QUEUE DONE` line can include failures. Check the exit code,
each cell's status, the roster and its artifacts.

## 7. TOP GOTCHAS

- AD1. For blocked egress, confirm route policy and destination. Keep W&B disabled unless approved.
- AD2. For stalled hub downloads, check transfer logs, client version and Xet reachability before bounded retries.
- AD3. Identical paths in different regions may refer to different mounts. Verify identity before sharing.
- AD4. For a failed write with free bytes, check `df -i` alongside `df -h` and the provider's file limits.
- AD5. A cache link may consume data disk capacity. Inspect scoped usage before requesting expansion or cleanup.
- AD6. If a poll cannot find Python, verify the approved interpreter from the active image.
- AD7. For an empty AutoPanel tile check its actual log directory, historically `/root/tf-logs`, and the active process.
- AD8. For validation memory spikes, bound sample accumulation and inspect cgroup phase peaks.
- AD9. For framework conflicts, resolve the lock and image together. Never silently remove requirements.

## 8. SCRIPT OVERRIDES

Follow `profiles/_schema.md` §8 and `examples/autodl_sweep/README.md`.
Use fresh private project subdirectories on the verified data and shared
mounts for `DATA_DIR` and `DURABLE_DIR`. The publisher checks the best
weights and metrics as a pair. Back up resume state and other evidence
separately. Never place tokens in caches or on a shared filesystem.
