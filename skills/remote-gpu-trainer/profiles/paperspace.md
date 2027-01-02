---
platform: paperspace
kind: cloud-api
meter_stop_verb: shut-down
meter_stop_irreversible: false
detach_primitive: tmux
spot_available: check-product
spot_grace: assume-none
shared_fs: check-team
inode_cap: check-mount
free_egress: check-product
china_mirror_needed: false
host_driver_cuda_max: host-dependent
local_nvme: host-dependent
---

# Paperspace Machines and notebooks

Check product availability and the exact account plan. The notebook and
machine details below use the June 2026 profile as a starting point. Verify
current limits, privacy and shutdown settings before access. Report separate
charges and automatic shutdown times to the operator.

## 1. LAUNCH

Use the current supported control plane. Confirm the intended team,
datacenter, machine or notebook, visibility, storage, GPU and time limit.
Test locally before an approved rental. Review the template and its startup
commands and pin the image where available. Confirm that the framework sees
the expected accelerator. Never put private work in a public notebook.

## 2. STORAGE MODEL

| Tier | Stop | Delete | Verify |
|---|---|---|---|
| Machine block disk | May remain billable | Treat as lost with machine | Size, datacenter, retention |
| Machine snapshot | Separate | Check independent retention | Billing and owner |
| Notebook `/storage` | Historically persistent | Separate lifecycle | Team access and region |
| Notebook `/notebooks` | Check persistence | Treat as lost with notebook | Per-notebook quota |
| Other notebook files | Treat as lost | Lost | Scratch only |

Check inode and byte capacity on the actual target. Do not write secrets,
private data or credential caches into shared storage. Require independent
verified backups and restricted access for any shared checkpoint.

## 3. NETWORK

For Machines verify the current address, approved SSH account and host key.
Dynamic addresses can change. Prefer an authenticated loopback tunnel for
Jupyter and TensorBoard. Keep public ports closed. Check network and privacy
restrictions separately for managed notebooks.

## 4. SPOT / INTERRUPTION + RESUME

Plan around actual shutdown settings and assume no warning for unexpected
interruptions. A connected terminal may not prevent timed shutdown. Commit
complete state on a periodic timer well before the cutoff. On retry confirm
the last authenticated state for the same run as described in
`references/spot-resilience.md`. Do not relax cost limits or upgrade plans.

## 5. TEARDOWN / BILLING

[Machine pricing](https://docs.digitalocean.com/products/paperspace/pricing/),
verified 2027-01. Powering off stops compute charges for that Machine.
Attached storage, public addresses and other add-ons can continue to bill.
Review each resource after shutdown. Snapshot removal, IP release, storage
deletion and machine destruction are distinct decisions. Require the local
verified artifacts, restore test and approval for each exact action first.
Check current notebook policies separately.

## 6. DAEMON TOOL

On a Linux Machine an approved tmux session can survive a disconnected
terminal. It cannot survive a machine restart. Treat notebooks as bounded
interactive sessions and verify saves independently.

## 7. TOP GOTCHAS

- PS1. A bill after shutdown can reflect storage or an address. Check the resource list.
- PS2. For a run ending at a round hour, check shutdown settings and event history.
- PS3. Dependencies installed in temporary notebook storage may vanish. Reproduce the environment from a reviewed lock.
- PS4. Old Gradient automation may target a retired endpoint. Verify the supported product and client before use.
- PS5. Missing storage may belong to another datacenter. Compare mount and allocation.
- PS6. After restart, check the dynamic address before diagnosing SSH.
- PS7. Before importing a notebook, verify team and public visibility.
- PS8. A pending launch may reflect capacity. Rule out an active duplicate before retry.
- PS9. Look for independent snapshot charges and backup dependencies.
- PS10. Failed uploads can reflect a storage allowance. Check actual quotas.
- PS11. Verify driver and framework compatibility on the allocated machine.
- PS12. Unexpected code changes may reflect a mutable template. Compare image digests.
- PS13. Idle GPUs or flat file sizes alone do not prove failure. Check launcher status, scoped logs and output progress.

## 8. SCRIPT OVERRIDES

For Machines use the private absolute paths in `profiles/_schema.md` §8.
`DATA_DIR` can be job-specific local storage. `DURABLE_DIR` requires an
approved mount plus an independent tested backup. For notebooks use the
supported storage workflow and verify saved copies outside the runtime.
The SSH queue is specific to compatible machines.
