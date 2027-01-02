# SSH Transport — keys, keepalive, resumable copy, secrets-via-stdin

Platform-agnostic SSH + file-transfer substrate for every `ssh-rental` profile (AutoDL, RunPod,
vast.ai, Lambda, Paperspace, China, bare SSH). One-time config so subsequent commands are short and
password-less, plus the copy/secret patterns that survive flaky networks and short rentals. Concrete
hosts, ports, and credential locations are **profile facts** — this file owns the *mechanism*, the
profile (`profiles/<platform>.md` §1/§3/§8) owns the *values*.

To jump: `grep -in '<keyword>' references/ssh_transport.md` (e.g. `keepalive`, `rsync`, `stdin`, `crlf`).

## Table of contents

1. Key generation
2. Push the public key to an instance
3. `~/.ssh/config` alias + keepalive tuning
4. Verify the alias
5. Resumable copy — rsync vs scp, and WHY rsync
6. Bulk per-dir download loop
7. Move secrets via stdin — never inline a key, never on a durable FS
8. CRLF — `.sh` authored on Windows breaks on Linux
9. Two SSH flavors — proxied/basic SSH cannot `scp`
10. Transport gotchas (Symptom → Root cause → Fix)

---

## 1. Key generation

Use a dedicated passphrase-protected key accepted by the provider. Have the
operator provision it in their local credential manager without overwriting an
existing key. Keep private keys local, disable agent forwarding and never give
rental hosts or agents the key material.

## 2. Register the public key

Have the account owner register only the intended public key on the exact
authorized instance using the authenticated provider console. Prefer a scoped
non-root account. Independently confirm the host key fingerprint and port
before the first connection. If verification fails, stop and investigate.

## 3. `~/.ssh/config` alias + keepalive tuning

One block per instance turns `ssh -p <PORT> root@connect.<region>.<provider>.com` into `ssh <alias>`,
and folds in the keepalive options that keep long monitoring/transfer connections from dropping.

```ssh-config
Host proj-1
    HostName connect.<region>.<provider>.com
    Port <PORT>
    User root
    IdentityFile ~/.ssh/id_ed25519
    ServerAliveInterval 60
    ServerAliveCountMax 120
    TCPKeepAlive yes
    # LogLevel VERBOSE   # uncomment to debug a refused/hung connection

Host proj-2
    HostName connect.<region>.<provider>.com
    Port <PORT>
    User root
    IdentityFile ~/.ssh/id_ed25519
    ServerAliveInterval 60
    ServerAliveCountMax 120
```

**Naming**: `<project>-<index>` (e.g. `proj-1`, `proj-2`) reads cleanly in a fan-out loop; avoid bare
`gpu1`. **Why the three keepalive options**:

- `ServerAliveInterval 60` — send an application-layer heartbeat every 60 s, so a NAT/idle timeout on
  the path does not silently drop a parked connection (mid-`scp`, or an open monitor).
- `ServerAliveCountMax 120` — tolerate up to 120 missed heartbeats before declaring the link dead (≈2 h
  of network instability survived). Lower it (e.g. 3) for a *bounded* monitor that should self-kill on a
  blip rather than hang — see the short-connection poll in `references/monitoring_patterns.md`.
- `TCPKeepAlive yes` — let the OS also emit TCP-layer keepalives, catching a peer that vanishes
  ungracefully.

Ports change when a profile re-issues an instance (`ssh-rental` boxes assign a new port on
re-creation) — update the `Port` line after each create/recreate, then re-run §4.

## 4. Verify the alias

```bash
for a in proj-1 proj-2 proj-3 proj-4; do
    echo "=== $a ==="
    ssh -o ConnectTimeout=10 "$a" "hostname; date"
done
```

Each should print a distinct hostname. Then the env probe (SKILL.md Phase 1):
`ssh <alias> 'python -c "import torch;print(torch.cuda.is_available())"'`.

## 5. Resumable copy — rsync vs scp, and WHY rsync

`scp` opens **one** SSH stream for the whole transfer and **cannot resume**: any blip mid-copy aborts
the entire run and a re-run starts from zero. `rsync` compares source/dest and ships only the delta, so
a re-run after a drop **continues** instead of restarting — the single most important property on a
metered box where a 130 GB pull can blip at minute 45.

**Prefer `rsync` for anything large or multi-file:**

```bash
rsync -rtc --partial --protect-args --progress \
    -e 'ssh -o BatchMode=yes -o StrictHostKeyChecking=yes' \
    proj-1:/approved/run/checkpoints/ ./private-empty-staging/
```

Use a private working directory and patched clients on both ends. Check the
source is an approved, immutable directory of regular files. Keep prior verified
copies separate. Confirm the full roster and digests independently. Only retry
the same job to the same staging directory within its transfer budget.
If rsync is missing, use an approved alternative or arrange a reviewed install.

## 6. Bulk per-dir download loop

For a large directory tree (many run/checkpoint dirs), wrap each dir in its **own** SSH session so a
single drop loses only that dir, and a re-run checks every directory:

→ `scripts/download_loop.sh` (parameterize `LOCAL_TARGET`, `REMOTE_ALIAS`, `REMOTE_PATH`).

Its shape, and why each piece matters:

- **Copy only the best pair** — each cell needs `best.pth` and `best_metrics.json`. Verify and archive resume state separately. Use simple ASCII cell names starting with a letter, digit or underscore.
- **Reconcile every directory** — rsync compares source and destination on each run; a size threshold
  cannot prove a directory complete. Load-verify every expected artifact before teardown.
- **Per-dir `ConnectTimeout` + the §3 keepalive flags** bound unresponsive SSH peers.
  The script requires Bash 4+ and rsync with `--protect-args` on both ends; directory names must not
  contain newlines. Transfers assume a trusted remote host, and are not a hostile filesystem sandbox.

## 7. Move secrets via stdin — never inline a key, never on a durable FS

Prefer an approved per-job secret manager and short-lived scoped credentials.
Leave provisioning and authentication to the operator. Standard input avoids
putting a value directly into argv, but does not secure a compromised host or
persistent filesystem. Never scrape or copy a `.netrc` file or send secrets to a
shared host, snapshot or mirror. Confirm the host, role and expiry using a
non-sensitive capability check. Disable shell traces and keep credentials out of
logs, checkpoints and tracker configuration. If access is uncertain, stay offline.

## 8. CRLF — `.sh` authored on Windows breaks on Linux

Symptom → Root cause → Fix:

- **Symptom**: a synced launcher does nothing (empty log); run by hand it errors `set: -: invalid
  option`, `cd: /path\r: No such file or directory`, or `syntax error near unexpected token $'do\r'` —
  every line "ends in `\r`".
- **Root cause**: Windows `core.autocrlf=true` (or `git archive` exporting with the working-tree EOL)
  writes `.sh` with CRLF; Linux `bash` treats the trailing `\r` as part of each token. (`.py` is
  unaffected — Python's universal newlines tolerate CRLF; specifically `bash`/`.sh` breaks.)
- **Fix**: add `.gitattributes` with `*.sh text eol=lf` so `git archive`/checkout always emits LF; as an
  immediate workaround, convert only the reviewed script in a fresh staging copy.

Every shell script in `scripts/` ships LF and starts `#!/usr/bin/env bash`; keep that
contract when authoring new ones. **Never** put an unquoted `|` inside a `grep` regex in a transport or
poll script — the shell splits it into piped commands and the first reads stdin → hangs forever
(`references/monitoring_patterns.md`).

## 9. Two SSH flavors — proxied/basic SSH cannot `scp`

Some `ssh-rental` platforms expose **two** SSH endpoints, and the difference dictates whether file
transfer works at all:

- **Direct TCP SSH** — a real TCP port to the container (the `connect.<region>.<provider>.com:<PORT>`
  shape above). Full `scp`/`rsync`/`sftp` work. This is what every transfer in this file assumes.
- **Proxied / "basic" SSH** — a relayed or web-terminal SSH (common on RunPod and vast.ai for the
  default exposed endpoint). It carries an **interactive shell only**: `scp`/`rsync`/`sftp` fail (often
  with `subsystem request failed` / a hung handshake) because the proxy doesn't forward the SFTP
  subsystem.

**Fix**: for any code/data/checkpoint transfer, use the **direct-TCP** endpoint — on RunPod expose a
TCP port (the `ssh root@<ip> -p <PORT>` form, not the proxied `ssh <pod>@ssh.runpod.io` one); on vast.ai
use the instance's direct SSH port. Each profile's §3 NETWORK names which endpoint is which and whether
ports change on restart. If only proxied SSH is available, transfer out-of-band instead (push results to
object storage / HF Hub from on-box and pull from there).

## 10. Transport gotchas (Symptom → Root cause → Fix)

Universal gotchas (disk-full, inode, OOM, silent sync) are **not** repeated here — see
`references/gotchas_universal.md`. These are transport-specific.

**T1 — SSH exits 255 after a stop request.**
This transport error leaves the remote outcome unknown. Verify the approved
job ID, user and current state with its scheduler or launcher before any
subsequent action. Avoid pattern-based process termination and blind relaunches.

**T2 — large `scp -r` drops with "Read from remote host … reset by peer" 30–60 min in.**
Symptom: a 130 GB `scp -r` aborts mid-transfer; the local tree has only the first few dirs, the rest
gone. → Root cause: one SSH stream for the whole transfer; any blip kills it and `scp` does not resume.
→ Fix: use `rsync --partial` (§5) or the per-dir loop (§6) — each dir an independent session, re-run
skips completed dirs.

**T3 — `.sh` "ends in `\r`" after a Windows→Linux sync.**
See §8 (`.gitattributes` `*.sh text eol=lf`; on-box `sed -i 's/\r$//'`).

**T4 — a credential leaks into history / a shared FS, or its FS upload silently fails.**
Symptom: a key pasted into an `ssh`/`scp` command lands in transcripts and hook logs; an scp of the key
to the shared FS "succeeds" but the file is missing or corrupt. → Root cause: the value appeared in a
command line; and some platforms' FS classifiers block/corrupt credential-shaped uploads. → Fix: §7 —
stop transfers, notify the owner and arrange revocation and replacement through the approved secret manager.

**T5 — `scp dest open "/root/x/": Failure` instantly.**
Symptom: a (often parallel/background) `scp big.tar <alias>:/root/x/` fails at once because the
destination dir doesn't exist — a sibling command meant to `mkdir` it ran later, or was blocked. → Root
cause: the transfer assumed a directory a *different* command was supposed to create (a parallel-setup
race). → Fix: make every transfer self-sufficient — create the dest in the same command:
`ssh <alias> 'mkdir -p /root/x' && scp … || retry`. Never assume a sibling created the destination.

**T6 — `Host key verification failed` after an instance is recreated.**
Symptom: same `connect.<region>.<provider>.com` host, new host key, so SSH refuses. → Root cause: the
recreated container presents a different host key on the reused hostname/port. → Fix:
Verify the replacement fingerprint through the authenticated provider console first. Only after it
matches, remove that specific stale entry with
`ssh-keygen -R '[connect.<region>.<provider>.com]:<PORT>'` and reconnect. An unexpected change may be an
interception attempt; do not disable host-key checks.
