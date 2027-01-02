# Model downloads on constrained networks

## Choose a permitted route

Check the operator’s network policy, account terms, model license, available disk
space and transfer budget. Prefer the official service or a verified local copy.
For private or gated artifacts, use only the authorized upstream service or a
controlled internal repository. A mirror sees which assets you request.
Never send keys, private repository names, authentication headers or internal
paths to a third party. Keep organizational proxy, certificate and access
controls intact. If no approved route works, stage an authorized offline copy.

For an approved **public** artifact, record the upstream repository, exact
revision, byte sizes and expected digests from an independent trusted source.
Check those after downloading, before a model loader or installer sees the
files. A mirror may lack a revision, redirect a request or deliver different
bytes. Reject unexplained scripts, missing shards or mismatches. Avoid remote
code execution in model loaders.

## Troubleshoot a stalled download

1. Check DNS, clock, certificates and connection status for the permitted route.
   Distinguish an exhausted quota, 401/403 or missing revision from a transient
   timeout. Do not retry permanent errors or reroute around access restrictions.
2. Check both bytes and inodes on the actual cache and staging mounts. Keep
   token storage private. Allow for partial files and another verified copy.
3. Check which client and backend are active. Current Hugging Face Hub uses Xet.
   `HF_HUB_ENABLE_HF_TRANSFER` is deprecated. Avoid tuning an inactive backend.
   Review the [environment settings](https://huggingface.co/docs/huggingface_hub/package_reference/environment_variables)
   and [CLI](https://huggingface.co/docs/huggingface_hub/en/guides/cli) for the installed version.
4. Retry a transient failure within the approved time and bandwidth budget
   using the same pinned revision and directory. Cache reuse and partial resume
   depend on client, server and transfer protocol. Check progress after each
   attempt. Stop after the agreed limit and preserve partial files.

## Optional public mirror

`hf-mirror.com` is a separate operator. Check permission for the destination
and the artifacts independently. Use a disposable account environment with no
credentials, credential helpers, private caches or implicit authentication.
The helper checks common token locations only. It cannot certify isolation.
Set `HF_ENDPOINT` before starting the process. Use a reviewed, installed client.
Never pass a token. The following example changes only a Bash subshell and
leaves a private cache in the approved data directory. It assumes the operator
set `ALLOW_THIRD_PARTY_MIRRORS=1` after specific approval and provided the public
repository, full pinned revision and an empty destination.

```bash
(
  set -eu
  source scripts/setup-china-mirrors.sh
  hf download "${REPO:?}" --revision "${REVISION:?}" --local-dir "${DIR:?}"
)
```

Validate the downloaded manifest independently. For a different hub such as
ModelScope, match each object to the original inventory before using its
local path. Keep package installs separate, version-pinned and hash-checked
against the approved index. Never change global pip, conda or `no_proxy`
settings as a side effect of a model download.
