---
platform: lambda
kind: cloud-api
meter_stop_verb: terminate
meter_stop_irreversible: true
detach_primitive: tmux
spot_available: check-plan
spot_grace: assume-none
shared_fs: regional
inode_cap: check-mount
free_egress: check-plan
china_mirror_needed: false
host_driver_cuda_max: image-dependent
local_nvme: check-host
---

# Lambda on-demand instances

The June 2026 profile recorded launch, restart and termination without a
suspend operation. Verify present availability, pricing, storage and supported
actions in the [provider documentation](https://docs.lambda.ai/) and account
before acting. Treat reserved clusters as separate contracts.

## 1. LAUNCH

Run the local smoke first. Review the exact approved GPU, region, workspace,
storage, image, port policy, time limit and budget before launch. Provision
approved persistent storage in the same region at creation when required.
Use the console's current endpoint and a registered public key. Keep API
keys on the trusted control side. Verify the actual interpreter, CUDA
availability and GPU model before training in the selected image.

## 2. STORAGE MODEL

| Tier | Restart | Terminate | Scope |
|---|---|---|---|
| Instance disk, including home | Check for a consistent save | Lost | Instance capacity |
| Attached filesystem, historically `/lambda/nfs/<name>` | Verify mount | Separate retention and billing | Check workspace, region, capacity and inodes |

Verify mount identity before writing. Stage temporary data locally, write
full recoverable checkpoints periodically to approved durable storage and
test an off-host backup. If the mount is missing, never create a lookalike
directory on the instance disk.

## 3. NETWORK

Review scoped firewall settings before launch. Prefer an authenticated
loopback tunnel for private services. Verify the host key independently and
check the current address after every replacement. Use only approved transfer
paths with known costs. No workspace-wide firewall changes are implicit.

## 4. SPOT / INTERRUPTION + RESUME

Capacity at launch can change while a request is pending. Reconcile any
uncertain request before retrying. Set explicit time and spend limits.
Assume no usable warning for hardware failure or reboot. Follow
`references/spot-resilience.md` for authenticated restoration.

## 5. TEARDOWN / BILLING

Do not rely on an OS shutdown or reboot to stop billing. For plans with
termination only, the `terminate` operation ends the instance and removes
local data. Require a verified local pull, restore test and approval for
the exact instance first. Confirm the resulting state in the control plane
and inspect remaining charges. Any persistent filesystem needs its own
ownership, dependency and retention checks before a separately approved
deletion. Never infer permission to terminate other attached instances.

## 6. DAEMON TOOL

Use a named tmux session on the approved VM if available. Reconcile the
launcher, progress and output after reconnecting. A reboot ends sessions.
Use agreed retry limits even with an external orchestrator.

## 7. TOP GOTCHAS

- LAM1. The next instance has fresh local storage. Verify a separate backup.
- LAM2. Missing storage may reflect a region mismatch or missing attachment at creation.
- LAM3. A powered-off OS can leave a billable resource. Check the provider state.
- LAM4. Plan per-instance access before launch. Prefer a private tunnel.
- LAM5. For unavailable capacity, reconcile existing requests before a bounded, approved retry.
- LAM6. Remaining charges may belong to a separate filesystem.
- LAM7. A user package can shadow the image's framework. Inspect imports and versions first.
- LAM8. Mixing system packages with a second framework can break compatibility. Use one reviewed environment.
- LAM9. A cold reboot can lose unsaved state. Restore a verified checkpoint.
- LAM10. A replacement can change the IP. Confirm endpoint and host identity.
- LAM11. Resolve library incompatibilities using a reviewed image and lock. Avoid bulk system upgrades.
- LAM12. Cluster terms and reserved capacity can create separate commitments. Confirm the chosen product.
- LAM13. On ARM hosts verify the actual architecture and CUDA support of the framework build.

## 8. SCRIPT OVERRIDES

Follow `profiles/_schema.md` §8. `DATA_DIR` can be private local scratch.
Use a private directory on the verified attached filesystem for `DURABLE_DIR`
with a separate authenticated backup. Without a suitable mount, require a
reviewed alternative to the filesystem templates.
