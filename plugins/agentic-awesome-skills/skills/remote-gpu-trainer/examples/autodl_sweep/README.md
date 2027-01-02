# Worked example — three AutoDL cells

Adapt `queue_1.txt` to a reviewed project with distinct YAML basenames. The
configs and `src.train` are project inputs. This is a walkthrough for a single
authorized machine. No rental, upload, external tracker or destructive action
is implicit. Set a budget and a stop plan. See `profiles/autodl.md`.

## Before renting

Start with Phase 2 locally. Adapt the training command to the project’s
interface and verify a two-batch CPU smoke for each configuration with all
remote logging disabled. Confirm that the training entry point saves complete
recoverable state on a periodic timer to approved durable storage and checks
the run identity before resuming. The template copies only the best pair after
a successful run. It cannot replace this periodic checkpoint.

## Phases 0 and 1

Use an independently verified SSH alias for the intended host. Check the
mount identity, quota, bytes and inodes on scratch and durable storage. Plan
space for weights, temporary copies, resume state and logs. Verify the GPU,
driver, memory limit and project environment. Keep the tracker disabled.
Use an operator-managed scoped secret only if the corresponding service has
separate approval. Keep credentials off shared storage.

## Phase 3

Stage reviewed, immutable copies of the templates as `run_one.sh` and
`run_queue.sh` beside `aggregate_to_fs.sh` and `queue_1.txt` in a new private
directory on the authorized host. Verify their bytes. Create fresh private
per-run directories on the two verified mounts, with no symlink ancestors.
In an approved detached terminal on the remote host, use the actual paths.
The following assumes an example project in `/root/myproj` and GNU coreutils.

```bash
set -eu
umask 077
export PROJECT_REPO_DIR=/root/myproj
export DATA_DIR=/root/autodl-tmp/sweep-01
export DURABLE_DIR=/root/autodl-fs/sweep-01
export RUN_ONE=/root/myproj/launch-01/run_one.sh
export AGGREGATE_SCRIPT=/root/myproj/launch-01/aggregate_to_fs.sh
export WANDB_MODE=disabled
cd /root/myproj/launch-01
bash run_queue.sh queue_1.txt > "$DATA_DIR/queue.log" 2>&1
bash "$AGGREGATE_SCRIPT"
```

## Phase 4

Check the session, log timestamps, per-cell exit status and durable state.
Reconcile `baseline`, `no_aug` and `det_baseline` against the roster. A
failed job, early exit or missing pair blocks completion. Diagnose it and
confirm remaining budget before any retry. The queue index counts cells
starting at one. Use a fresh run directory for changed outputs.

## Phase 5

On the local machine, from a private workspace containing the reviewed
scripts, use a fresh destination on the first attempt. The download helper
requires Bash 4+ and a current rsync with protected arguments on both ends.

```bash
LOCAL_TARGET="$(pwd -P)/sweep-01" REMOTE_ALIAS=autodl-1 \
  REMOTE_PATH=/root/autodl-fs/sweep-01/final_ckpts bash scripts/download_loop.sh
```

Stop on a nonzero exit. Match all three names and independently trusted
digests before loading anything. In an isolated environment with a patched
PyTorch, check the expected tensor dictionary, epoch and finite primary metric
with `python scripts/verify_local.py sweep-01 --expect 3 --list-metrics`.
Test actual model compatibility separately. Copy and restore-test the full
resume state and any other required artifacts independently. Only then, with
approval for the exact resource and action, use the provider’s current controls.
Confirm remaining storage charges and retention separately.
