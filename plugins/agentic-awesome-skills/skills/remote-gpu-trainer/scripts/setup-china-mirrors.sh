#!/usr/bin/env bash
# Source only in a dedicated credential-free subshell for public downloads.
# No change to package indexes, credentials or organizational proxy policy.
if [[ "${BASH_SOURCE[0]}" == "$0" || "$BASH_SUBSHELL" -eq 0 ]]; then
    echo 'Source in a disposable Bash subshell. See references/china-network.md.' >&2
    return 1 2>/dev/null || exit 1
fi
if [[ "${ALLOW_THIRD_PARTY_MIRRORS:-0}" != 1 ||
      -n "${HF_TOKEN:-}${HUGGING_FACE_HUB_TOKEN:-}${HF_TOKEN_PATH:-}" ||
      -f "${HF_HOME:-$HOME/.cache/huggingface}/token" || -f "$HOME/.netrc" ]]; then
    echo 'Public downloads require approval and a clean credential-free environment.' >&2
    return 1
fi
[[ "${DATA_DIR:-}" == /* && "$DATA_DIR" != / && -d "$DATA_DIR" && ! -L "$DATA_DIR" ]] || return 1
umask 077
mirror_home=$(mktemp -d "$DATA_DIR/public-hf.XXXXXXXX") || return 1
export HF_HOME="$mirror_home" HF_HUB_CACHE="$mirror_home/hub" HF_XET_CACHE="$mirror_home/xet"
export HF_HUB_DISABLE_IMPLICIT_TOKEN=1
export HF_ENDPOINT=https://hf-mirror.com
echo 'Public mirror selected in this subshell. Verify provenance and digests before use.'
