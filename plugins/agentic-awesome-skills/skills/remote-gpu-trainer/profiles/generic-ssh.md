---
platform: generic-ssh        # the DEFAULT profile; Slurm / K8s / Colab-Kaggle are thin diffs below
kind: ssh                     # ssh | slurm | kubernetes | notebook (per sub-section)
meter_stop_verb: manual       # nothing reclaims the box — a forgotten instance bills 24/7
meter_stop_irreversible: true # destroying the box deletes its disk; no platform undo
detach_primitive: tmux        # tmux/nohup (bare) | sbatch (Slurm) | k8s-job (K8s) | kaggle-commit
spot_available: false         # bare box: none by default; Slurm scavenger + spot rentals override
spot_grace: n/a               # bare: n/a · Slurm: SIGTERM→KillWait(default 30s)→SIGKILL · K8s: terminationGracePeriodSeconds(default 30s)
shared_fs: host-dependent     # bare: one disk you own · Slurm: parallel /scratch · K8s: a PVC
inode_cap: host-dependent     # measure with df -i; do NOT assume an AutoDL ~200K constant
free_egress: host-dependent
china_mirror_needed: host-dependent  # only if the box sits behind the GFW
host_driver_cuda_max: host-dependent
local_nvme: host-dependent
---

# Profile: generic-SSH — the DEFAULT (bare box) + Slurm / Kubernetes / Colab-Kaggle diffs

Scheduler, notebook and provider details below are historical examples, not current service guarantees. Confirm current official limits and site policy before an authorized run. SSH alone establishes neither disk persistence nor a billing lifecycle.

One-line purpose: the lowest-common-denominator profile for a box where **SSH is the only control
channel and teardown is manual** — every other platform profile is a *diff* against this baseline.

> **Surface to the user up front (principle #10):** ⚠️ Danger clock — there is usually **no auto-release / idle timer to save you**: a forgotten box **bills 24/7** until you tear it down, and teardown is entirely manual (no platform safety net). Reality — you **expose ports yourself** (an `ssh -L` tunnel for TB/Jupyter); on Slurm a job dies at **walltime** — design the requeue.

Read this whole file before Phase 0 on any unbranded rental, then jump to the matching sub-section
(Slurm / Kubernetes / Colab-Kaggle) if the backend is a scheduler, a cluster, or a notebook.
**Universal gotchas are NOT restated here** — see `references/gotchas_universal.md`.

**Table of contents** (`grep -in '<keyword>' profiles/generic-ssh.md` to jump):
- BASELINE: 8-field schema for the bare-SSH box (sections 1–8)
- THIN DIFF — SLURM (sbatch replaces tmux)
- THIN DIFF — KUBERNETES (a Job manifest replaces the shell)
- THIN DIFF — COLAB / KAGGLE (not SSH-orchestratable)

The one load-bearing abstraction every backend below solves differently: **detach the job from the
connection, and make the result survive the session ending.** Checkpoint-to-durable + idempotent
resume (principle #8) is the invariant; the detach primitive (tmux / sbatch / Job / commit) is the
swappable plug.

---

## 1. LAUNCH

- **Entry point:** `ssh user@host` — key-based, fronted by an `~/.ssh/config` alias so the rest of
  the workflow says `ssh gpu-box`. There is **no platform API, console, or CLI** — SSH is the *only*
  control channel (this is what makes the box "generic"). Set the alias per `references/ssh_transport.md`.
- **Push code** from an allowlisted staging directory. Review the intended files,
  exclude secrets and symlinks, and use a private empty destination. Check
  `references/ssh_transport.md` for endpoint verification and transfer limits.
- **Download only approved inputs** with independent digests. Account for
  network fees before large transfers and keep secrets off shared hosts.
- **Env contract:** whatever the host ships. There is no prebuilt "base" guarantee — inspect
  `which python && python -V && nvidia-smi` first. If the image has a usable env, treat it as AutoDL's
  base (do not `conda create` on a throwaway box); if it is bare, `conda create` / `venv` once and
  pin it. State the seed/determinism in the run itself — no platform does it here (**REQUIRED:**
  `verifying-dl-experiments`).

→ **verify:** `ssh gpu-box 'python -c "import torch;print(torch.cuda.is_available())"'` prints `True`.

## 2. STORAGE MODEL  *(the survival matrix — principle #4)*

Inspect the actual disk lifecycle and quota: SSH access does not establish whether storage is persistent, shared, ephemeral or automatically reclaimed. *Measure, never assume:* run `df -h && df -i <mount>` live on the
box. Caps are host-dependent — do **not** carry over an AutoDL ~200K-inode or ~200 GB constant.

| Tier | Path | Survives STOP? | Survives DESTROY? | Cap |
|---|---|---|---|---|
| Root / home disk | `/` , `~` | check site policy | treat as lost | host-dependent — `df -h`/`df -i` |
| Attached block volume (if any) | `/path/to/mount` | check contract | depends on provider — verify before destroy | host-dependent |

Require a verified off-host copy independent of the job and its termination policy.

## 3. NETWORK

- **Egress** follows site policy. Use `references/china-network.md` for
  credential-free diagnostics if downloads fail.
- **Service access** requires authentication and an approved private tunnel.
  Bind the service and the local forward to loopback.
- **SSH flavor:** direct-TCP key-based SSH — `scp`/`rsync` work normally (unlike the proxied SSH on
  some rental platforms). If the provider hands out a non-standard port, pin it in the alias.

## 4. SPOT / INTERRUPTION + RESUME  *(principle #7/#8)*

An SSH-only connection supplies no interruption guarantee. Design for SSH drops, reboot, hardware failure and the actual provider eviction policy. Without a detach primitive an
SSH drop sends SIGHUP and kills the job; `tmux` (§6) is what severs the job from the connection.

Resume is **self-built**: checkpoint full state (model + optimizer + scheduler + epoch/step + RNG +
dataloader position) atomically (`tmp`→`fsync`→`os.rename`) on a periodic timer, and on retry require a verified complete checkpoint for the same job. Cadence formula + atomic-write
pattern → `references/spot-resilience.md`. (Spot-rented bare boxes exist — if the provider can evict,
treat it like the vast.ai profile: tiny/zero grace, checkpoint continuously.)

## 5. TEARDOWN / BILLING  *(principle #9 + the Iron Law)*

**Teardown is MANUAL and is the number-one cost failure on this profile.** Nothing reclaims the box:
no idle timer, no auto-release, no scheduler that ends the job. **A forgotten box bills 24/7** — an
overnight idle instance is the most expensive single mistake on metered hardware.

- The meter-stopping action is **provider-manual** (a console "stop"/"destroy", a `terminate` API, or
  a phone call) — and on most bare rentals it is **irreversible** (deletes the disk).
- "Stop after pulling results" is a **mandatory final phase**, not an afterthought. Honor the
  **teardown Iron Law**: no stop/destroy until checkpoints are **pulled to local AND verified by
  load** (`scripts/verify_local.py`) **AND** the user has approved the cost-affecting action.
  "It looked done in the log" is not evidence (principle #3). **REQUIRED:**
  `superpowers:verification-before-completion`.

## 6. DAEMON TOOL

- **`tmux`** is the detach primitive: `tmux new -s train` → run inside → `Ctrl-b d` to detach;
  `tmux attach -t train` to reattach, `tmux ls` to reconcile a watcher against the real session
  (principle #3). It survives an SSH drop; it does **not** survive a box reboot — relaunch after one.
- **Fallback** when tmux is absent and cannot be installed: `nohup <cmd> </dev/null >log 2>&1 &` then
  `disown`. Always redirect stdin from `/dev/null` so the job never blocks reading the terminal.
- **No native queue** — the operator IS the scheduler, monitor, and janitor. Use the parameterized
  `scripts/run_queue.sh.template` for a resumable serial queue; never edit a queue script while it is
  being read (principle #6 — version the filename).

## 7. TOP GOTCHAS  (platform-pinned; universal ones → `references/gotchas_universal.md`)

- **GEN1 — Forgotten box bills 24/7.** Symptom: a week-old invoice for an instance that finished
  training on day one. → Root cause: nothing on a bare box reclaims it; the human is the only janitor.
  → Fix: make teardown a tracked Phase-5 step; after the verified pull, prompt the user to stop/destroy
  (never auto-act — principle #9); record the agreed budget limit and stop time.
- **GEN2 — SSH drop kills the run (no tmux).** Symptom: training dies the moment the laptop sleeps or
  the network blips. → Root cause: the job is a child of the SSH shell; the drop sends SIGHUP.
  → Fix: launch inside `tmux` (or `nohup … & disown`) **before** the long run starts — not after it is
  already orphaned.
- **GEN3 — `scp` restarts from zero on a reset; `rsync` does not.** Symptom: a 40 GB re-sync that
  never finishes over a flaky link. → Root cause: `scp` has no resume. → Fix: `rsync -avz --partial`
  for every code/data/result transfer; wrap bulk pulls in a `timeout`+resume loop (principle #7).
- **GEN4 — CRLF breaks `.sh` on the Linux box.** Symptom: `bash: $'\r': command not found`, or a
  shebang that "isn't found." → Root cause: a script authored on Windows carries CRLF line endings.
  → Fix: `.gitattributes` with `*.sh text eol=lf`; convert a reviewed local copy before deployment.
- **GEN5 — Heavy DL static-checked on the wrong machine.** Symptom: an OOM or a CUDA mismatch only
  reproduces on the box. → Root cause: static/import checks ran locally, the real compute is remote.
  → Fix: run the cheap CPU smoke locally (Phase 2), run the heavy DL **on the box**; for the
  bug-vs-effect call once it runs, defer to **REQUIRED:** `verifying-dl-experiments`.
- **GEN6 — A box reboot silently orphans the run (`tmux` does not survive it).** Symptom: a detached
  job vanishes with a clean `dmesg`, idle GPU, and low `uptime`; `tmux ls` shows no sessions.
  → Root cause: `tmux`/`nohup` survive an SSH drop but **not** a host reboot — the rental rebooted (host
  maintenance, kernel update, or an OOM that took the box) and every session died. → Fix: treat reboot
  as one of the four "vanished process" causes (cross-link `references/gotchas_universal.md` U3); make
  resume idempotent (§4) so the *same* launch command continues from the last checkpoint; confirm the remaining budget and stop condition before any retry.
- **GEN7 — A second concurrent run silently halves throughput by oversubscribing the GPU.** Symptom: two
  training runs on the "same idle GPU" both crawl, or the second OOMs on a card that looked free.
  → Root cause: a bare box has **no scheduler** — nothing prevents two processes sharing one GPU, so they
  contend for VRAM and SM time. → Fix: the operator *is* the scheduler — serialize with the
  `run_queue.sh` template, or pin each run to a distinct card with `CUDA_VISIBLE_DEVICES=<n>`; check
  `nvidia-smi` for an existing holder before every launch (unattributed holders → U11).
- **GEN8 — Watching a poll connection, not the run, declares a false death.** Symptom: the ssh-poll
  drops and the run is pronounced dead, but the job finished fine and wrote `best.pth`. → Root cause: a
  dropped *poll* connection ≠ the training dying; the two failure modes are conflated. → Fix: on any poll
  drop, re-ssh and check ground truth directly (the approved launcher, redacted log tail, `best.pth` mtime) before
  concluding anything (principle #3); robust short-connection poll template → U17.

### Platform-specific debugging (bare SSH)

Use scoped launcher status, CPU/GPU counters, checkpoint timestamps and
redacted logs for this job only. Reconcile time, PID and scheduler events.
Avoid guessing from a stalled file size, unrelated kernel messages or a
disconnected SSH client. Stop at the agreed time limit. See U9–U12 and U17.

## 8. SCRIPT OVERRIDES

Use the five private absolute paths in `profiles/_schema.md` §8.
`DATA_DIR` belongs in allocated work space. Select `DURABLE_DIR` only after
confirming storage lifecycle and access, then verify an independent backup.

---

# THIN DIFF — SLURM  *(sbatch replaces tmux)*

`kind: slurm` · check walltime, quota and site billing · detach = `sbatch`.

The scheduler owns the job's lifecycle: the operator **submits**, Slurm runs and detaches it.
`tmux+nohup` is **replaced** (not supplemented) by `sbatch` — a submitted batch job survives logout
with no tmux. A bare `srun` still **blocks and dies on terminal close** like a foreground process, so
wrap `srun` *inside* an `sbatch` script for long runs.

- **Submit / monitor / kill:** `sbatch job.sh` (returns a jobid immediately) · `squeue -u $USER`
  (status — replaces "reattach tmux") · `sacct -j <jobid>` (post-mortem: exit code, maxRSS, elapsed)
  · `scancel <jobid>` (only for the verified job with approval). Logs go to `slurm-%j.out` (arrays: `slurm-%A_%a.out`) — file-based, same
  logs-to-file contract as the baseline.
- **GPUs are declarative:** `#SBATCH --gres=gpu:a100:2` (or `--gpus=volta:3`); request, do not place.
  Slurm's GRES plugin sets `CUDA_VISIBLE_DEVICES` per step (verified slurm.schedmd.com/gres.html 2026-06).
- **Walltime ceiling — the hard new constraint:** `#SBATCH --time=HH:MM:SS` and at the limit each task
  is sent **SIGTERM, then SIGKILL after `KillWait` (default 30 s)** (verified slurm.schedmd.com/sbatch.html
  + slurm.conf 2026-06). Long training MUST checkpoint and requeue, not "run until done."
- **Preemption** varies by site. For scheduled walltime an option such as
  `#SBATCH --signal=USR1@360` requests a warning for job steps. Ensure
  the target handles it and test propagation. `B:` targets the batch shell
  only. A signal can arrive early, or be absent for a sudden failure.
  Write periodic checkpoints. `--requeue` alone does not guarantee a retry.
- **Native orchestration replaces hand-rolled fan-out:** `--array=0-15` (rate-limit with `%4`) fans out
  ablation cells, `--dependency=afterok:<jobid>` chains stages (runs only on exit-code-0).
- **Accounting** depends on site policy. Check the allocation and any paid
  resources after exit. Never shut down a shared node.
- **No root, shared multi-tenant node:** cannot `apt install`. Use `module load cuda` or a container
  (**Apptainer/Singularity** — Docker is usually banned).
- **Filesystem split:** check scratch purge and shared storage retention before choosing a checkpoint mount. node-local **`$TMPDIR` is wiped when the job ends** — stage scratch to `$TMPDIR`, checkpoint to the verified mount. Multi-node NCCL/fabric specifics → `references/multinode.md`.

### Slurm gotchas (platform-pinned; universal → `references/gotchas_universal.md`)

- **SLURM1 — Checkpoint *inside* the signal handler corrupts the checkpoint.** Symptom: `--requeue`
  works most of the time, then intermittently writes a corrupt `hpc_ckpt` and the requeued job won't
  load. → Root cause: a Python signal handler can fire **after any bytecode instruction** — including
  mid-backward-pass — so checkpointing directly in the handler races with training (verified
  github.com/Lightning-AI/pytorch-lightning#21406 2026-06). → Fix: the handler does the **minimum** —
  set a flag; poll the flag in the training loop and checkpoint at a **safe point** (end of step), then
  request requeue once if authorized, within retry and time limits; ordinary process exit does not automatically requeue a job.
- **SLURM2 — Warning signal arrives too late; the SIGKILL lands mid-write.** Symptom: the
  warning is delayed or absent. Measure checkpoint duration with margin and
  write periodically at safe points independently of signals.
- **SLURM3 — `srun` inside `sbatch` no longer inherits `--cpus-per-task` (Slurm ≥ 22.05).** Symptom: a
  nested `srun` hangs, sees one CPU, or under-threads the dataloader. → Root cause: since 22.05 `srun`
  stopped reading `SLURM_CPUS_PER_TASK` and must be told explicitly (verified docs.icer.msu.edu 2026-06).
  → Fix: `srun -c $SLURM_CPUS_PER_TASK …`, or set `export SRUN_CPUS_PER_TASK=$SLURM_CPUS_PER_TASK`; verify step allocations. [srun](https://slurm.schedmd.com/srun.html) normally assigns explicitly requested job GRES to the step. Specify a subset for concurrent steps.
- **SLURM4 — OOM is a job STATE, not a Python traceback.** Symptom: the job dies with no error in the
  log; `sacct` shows `State=OUT_OF_MEMORY` (or `slurmstepd: Detected 1 oom-kill event(s)`). → Root cause:
  Slurm cgroup sets a hard memory limit at (a fraction of) the requested `--mem`; exceeding it is an
  OOM-kill the kernel performs (verified osc.edu / icer.msu.edu 2026-06). → Fix: read `sacct -o
  MaxRSS,ReqMem` alongside cgroup peak and worker counts before resizing within quota. A single task high-water mark can understate aggregate use. This is the cgroup-RAM OOM of U9
  (dataloader workers × a big tensor), distinct from VRAM OOM (U10) — **do not** shrink batch for a
  host-RAM OOM.
- **SLURM5 — `$TMPDIR` checkpoints evaporate when the job ends.** Symptom: a requeued/array job finds an
  empty checkpoint dir. → Root cause: node-local `$TMPDIR` is wiped at job end; only the shared parallel
  FS persists across a requeue or a different node. → Fix: stage *scratch* to `$TMPDIR` for speed, but
  write **checkpoints to approved persistent storage**; never point `DURABLE_DIR` at node-local storage.

### Slurm debugging (squeue / sacct / cgroup triage)

- **Still queued or running?** `squeue -u $USER -o '%i %T %r %M %l %R'` — the `%r` Reason column explains
  a `PENDING` (e.g. `Resources`, `Priority`, `QOSMaxGPUPerUserLimit`); `%R` on a running job is the nodelist.
- **Post-mortem (why it ended):** `sacct -j <jobid> --format=JobID,State,ExitCode,DerivedExitCode,Elapsed,MaxRSS,ReqMem,Timelimit,NodeList`
  — `State=TIMEOUT` ⇒ walltime kill (raise `--time` or requeue); `OUT_OF_MEMORY` ⇒ SLURM4; `PREEMPTED`/`NODE_FAIL`
  ⇒ requeue territory; `ExitCode` like `0:9` means killed by **signal 9** (SIGKILL, cause still to verify).
- **Live resource use:** `sstat -j <jobid>.batch --format=JobID,MaxRSS,MaxVMSize` on a *running* step
  (sacct only finalizes at exit); cross-check against `ReqMem` to catch a creeping leak before the cgroup kills it.
- **GPU actually allocated to the step?** inside the job: `echo $CUDA_VISIBLE_DEVICES && nvidia-smi -L`
  — check step allocation, device mapping and permissions (SLURM3).
- **Multi-node hang** can also involve an exited rank or a stalled data loader. Check each rank before diagnosing transport (`references/multinode.md`).

**Slurm OVERRIDES**. Use `sbatch` with a verified durable mount and a job-specific `DATA_DIR` in approved scratch. Load any required modules in the reviewed batch script.

---

# THIN DIFF — KUBERNETES  *(a Job manifest replaces the shell)*

`kind: kubernetes` · detach = a `Job` manifest (no shell) · persistence = a verified PVC or external storage.

The unit of work is a **manifest**, not a session: check context, namespace, service account, image, retry budget and approval before any apply. A [Job](https://kubernetes.io/docs/concepts/workloads/controllers/job/) can start the same program twice even at parallelism one. Guard ownership of each output. Then the control plane
schedules a pod and a `Job` controller **replaces it on failure** up to `backoffLimit` (**default 6** —
with `restartPolicy: Never`, failures create new pods; `OnFailure` can restart a container in the same pod; verified kubernetes.io Jobs doc
2026-06). The "detach from my connection" problem vanishes — the pod never had a connection to the shell.

- **GPUs:** `resources.limits: nvidia.com/gpu: 1`. Quirk (verified kubernetes.io scheduling-gpus 2026-06):
  GPUs go in **`limits` only**; if `requests` is set it must **equal** `limits`, and you cannot set
  `requests` without `limits`; GPUs are **integer, not shared or overcommitted** — one whole GPU per
  container (absent MIG/time-slicing, which K8s does not provide out of the box). Provided by the NVIDIA
  device-plugin DaemonSet.
- **Code delivery is different — no `rsync` into a pod.** Code is **baked into a container image**
  (build → push to a registry) or pulled at pod start. This is the biggest workflow shift from the
  baseline; pin the base image by `@sha256:` digest, not `:latest` (U30).
- **Persistence is the headline risk:** the **pod filesystem is EPHEMERAL by design.** On
  death/restart/reschedule, anything written outside a mounted volume is **gone**. Checkpoints **must**
  mount a **PersistentVolumeClaim** (or object storage) at `/checkpoints` — this is non-optional and is
  the single most common way ML-on-K8s loses work.
- **Monitor:** `kubectl get pods` · `kubectl logs -f <pod>` (replaces `tail -f`). `kubectl exec -it …
  -- bash` is a debugging tool, not the run mechanism — an exec session is not durable.
- **Declarative parallelism:** `Job` `parallelism`/`completions` (both default 1) for fan-out (the K8s
  analog of Slurm arrays).
- **Lifecycle knobs:** `activeDeadlineSeconds` is the walltime analog (terminates the Job past the
  deadline); `ttlSecondsAfterFinished` auto-GCs a finished Job; `terminationGracePeriodSeconds` (**default
  30 s**, verified kubernetes.io 2026-06) is the SIGTERM→SIGKILL window — the K8s analog of Slurm
  `KillWait`, so the same checkpoint-on-SIGTERM discipline applies.
- **Teardown is two-layered:** `kubectl delete job <name>` frees the *pod* (cheap), but the underlying
  **node/cluster keeps costing** unless an autoscaler scales it down. **delete ≠ scale-down** — the
  node release is the real cost lever, distinct from the baseline's single "destroy the box."

### Kubernetes gotchas (platform-pinned; universal → `references/gotchas_universal.md`)

- **K8S1 — Pod stuck `Pending`: `Insufficient nvidia.com/gpu`.** Symptom: `kubectl get pods` shows
  `Pending`; the events read `0/N nodes are available: N Insufficient nvidia.com/gpu`. → Root cause:
  check actual GPU capacity, existing requests, node conditions, selectors and plugin health with the site operator. Do not change scheduling policies automatically.
- **K8S2 — `restartPolicy: Always` is rejected on a Job.** Symptom: `kubectl apply` errors that a Job's
  pod template may only use `Never` or `OnFailure`. → Root cause: a Job is not a Deployment; only those
  two restart policies are legal (verified kubernetes.io Jobs doc 2026-06). → Fix: use `OnFailure`
  (restart the *container* in place — keeps `/checkpoints` warm) or `Never` (a fresh pod per attempt,
  cleaner logs); never copy a Deployment's `Always`.
- **K8S3 — `ImagePullBackOff` / `ErrImagePull` after a registry push.** Symptom: the pod never starts;
  events show `Back-off pulling image`. → Root cause: a private registry without an `imagePullSecrets`,
  a wrong tag/digest, or a too-big layer timing out the pull. → Fix: `kubectl describe pod <p>` reads the
  exact pull error; attach `imagePullSecrets`, pin a real `@sha256:` digest (U30), and pre-warm large
  images onto the node pool.
- **K8S4 — `Multi-Attach error` on a rescheduled pod (RWO PVC).** Symptom: a pod stuck
  `ContainerCreating` after a node failure: `Volume is already exclusively attached to one node`. → Root
  cause: a **ReadWriteOnce** PVC can attach to **one node at a time**; on failover the old attachment
  hasn't released, and two distributed-training pods on different nodes can never share an RWO volume
  (verified discuss.kubernetes.io / bobcares.com 2026-06). → Fix: for multi-node training use
  **ReadWriteMany** (NFS/EFS/CephFS) for the shared checkpoint dir, or pin co-dependent pods to one node
  with affinity; on a stuck failover, ask the storage operator to establish that the old writer is fenced before any detach; forcing attachment without fencing risks data corruption.
- **K8S5 — Pod `Evicted` mid-training under node disk pressure.** Symptom: a long run dies with
  `status: Evicted, reason: The node was low on resource: ephemeral-storage`. → Root cause: container
  logs, the writable layer, and `emptyDir` count as **ephemeral storage**; checkpoints/caches written
  outside the PVC fill the node and the kubelet evicts the pod (verified jorijn.com / oneuptime.com
  2026-06). → Fix: write **everything large to the PVC**, set `resources.limits.ephemeral-storage`,
  rotate logs, and back `emptyDir` scratch with `sizeLimit`; this is the K8s face of the disk-full crash
  (U6/U7).
- **K8S6 — Container runs but trains on CPU (GPU never attached).** Symptom: a pod runs to completion,
  loss curves normal, ~100× too slow. → Root cause: the GPU limit was omitted, or `nvidia-smi` works on
  the *node* but the container lacks the runtime/library path. → Fix: **validate `kubectl exec <p> --
  nvidia-smi` before trusting a run**; ensure `resources.limits.nvidia.com/gpu` is set and the NVIDIA
  container runtime is the default (this is U31 surfaced through K8s).

### Kubernetes debugging (kubectl triage)

- **Why is it Pending / not starting?** `kubectl describe pod <p>` — the **Events** section names it
  directly (Insufficient GPU ⇒ K8S1; FailedScheduling taint; ImagePullBackOff ⇒ K8S3; FailedMount ⇒ K8S4).
- **Why did it die?** `kubectl get pod <p> -o jsonpath='{.status.containerStatuses[0].lastState.terminated}'`
  — `reason: OOMKilled` ⇒ raise `resources.limits.memory` (cgroup-RAM, U9); `Error` + exit code ⇒ read logs.
- **Logs of a crashed/previous attempt:** `kubectl logs <p> --previous` for a restarted container in that same pod; for a replacement pod, inspect the old pod logs or centralized logging; `kubectl get events --sort-by=.lastTimestamp` for the current namespace.
- **Did the node even offer GPUs?** `kubectl describe node <n> | grep -A4 Allocatable` — `nvidia.com/gpu: 0`
  ⇒ check the node, device support and plugin health (K8S1).
- **Is the PVC bound and mounted?** `kubectl get pvc` (`Bound`?) and `kubectl describe pod <p>` Volumes
  section — an unbound PVC stalls the pod in `Pending`.

**K8s OVERRIDES**. Set `DURABLE_DIR` to a private per-job directory on the
verified mount. Use scoped secret references and distinct attempt paths.
Deleting a Job, removing a volume and scaling down shared nodes are separate
decisions requiring explicit authorization.

---

# THIN DIFF — COLAB / KAGGLE  *(not SSH-orchestratable)*

Check account quotas, costs, input licenses and output visibility. Treat
notebook storage as ephemeral until verified independently. Avoid artificial
keep-alives. Use the supported run mechanism, such as a private Kaggle
version if approved, and test with a clean kernel. Get explicit permission
before attaching cloud storage or sharing a version.

### Colab / Kaggle gotchas (platform-pinned; universal → `references/gotchas_universal.md`)

- **NB1 — Drive sync lag silently loses the "saved" checkpoint.** Symptom: training logs
  `saved best.pth to /content/drive/...`, the runtime disconnects an hour later, and the file is **0 bytes
  or absent** in Drive. → Root cause: writes to mounted Drive are **buffered and sync asynchronously** —
  large files can take up to ~30 min to actually land, and an unmount/disconnect before the flush loses
  them (verified github.com/googlecolab/colabtools#2607 + #4426 2026-06). → Fix: save an atomic local checkpoint, copy it to Drive, and verify the remote artifact by checksum and load. `os.fsync` alone does not establish remote Drive durability; `drive.flush_and_unmount()` is an end-of-session operation and requires remounting before more writes.
- **NB2 — Kaggle commit fails if any cell errors → the whole output is lost.** Symptom: "Save & Run All"
  shows `committing…` forever or fails with a non-zero/`Code 0` error, and **nothing** in `/kaggle/working`
  is saved. → Root cause: a commit re-runs the notebook **top-to-bottom on a fresh machine**; one failing
  cell (or an interactive-only state, or a flaky cell) aborts the commit and discards its output (verified
  kaggle.com/product-feedback/334753 + 59557 2026-06). → Fix: before committing, **Run All interactively**
  end-to-end on a clean kernel (catch order/state bugs); guard long sections so a late failure still writes
  partial results to `/kaggle/working`; rely on `/kaggle/working` (persisted), not in-memory variables.
- **NB3.** A slow CPU run may reflect accelerator settings. Check
  `torch.cuda.is_available()` before querying a device name. Respect network
  restrictions and prepare authorized resources in advance.
- **NB4.** Treat `/content` and `/kaggle/temp` as scratch. Verify the expected
  files and quota in the saved version, including `/kaggle/working` where supported.
- **NB5.** Eviction may have no warning. Save regularly, verify the remote
  copy independently and resume only within authorized limits.

**Notebook overrides**. Use native platform mechanisms. Do not assume the
SSH queue or GNU filesystem publisher works on a notebook mount.
