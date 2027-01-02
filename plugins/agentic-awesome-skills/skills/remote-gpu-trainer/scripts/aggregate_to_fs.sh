#!/usr/bin/env bash
# Publish best weights and metrics as an immutable pair on a private POSIX volume.
# Use a dedicated approved run root. Archive full resume state and any approved
# logs or protocol files separately. Only one writer may publish each cell.
# With one argument publish that cell only. With none reconcile the entire run.
set -eu
umask 077
: "${DATA_DIR:?set DATA_DIR}" "${DURABLE_DIR:?set DURABLE_DIR}"
if (( $# > 1 )); then echo 'Usage: aggregate_to_fs.sh [cell]' >&2; exit 1; fi
for dir in "$DATA_DIR" "$DURABLE_DIR" "$DATA_DIR/checkpoints"; do
    [[ "$dir" == /* && "$dir" != / && -d "$dir" && -r "$dir" && -x "$dir" && ! -L "$dir" ]] || {
        echo 'Missing or unsafe run directory. Verify mounts first.' >&2; exit 1;
    }
done
fs="$DURABLE_DIR/final_ckpts"
[[ ! -L "$fs" ]] || exit 1
mkdir -p -- "$fs"

publish() {
    local src="$1" name="${1##*/}" file dst tmp
    [[ "$name" =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$ && -d "$src" && ! -L "$src" ]] || return 1
    dst="$fs/$name"
    [[ ! -L "$dst" ]] || return 1
    for file in best.pth best_metrics.json; do
        [[ -s "$src/$file" && -f "$src/$file" && ! -L "$src/$file" ]] || return 1
    done
    if [[ -e "$dst" ]]; then
        [[ -d "$dst" ]] || return 1
        for file in best.pth best_metrics.json; do
            [[ -f "$dst/$file" && ! -L "$dst/$file" ]] || return 1
            cmp -s -- "$src/$file" "$dst/$file" || return 1
        done
        return 0
    fi
    # Stage beside the cell so readers never see half a pair. Keep a failed
    # stage for manual inspection. Never overwrite another run.
    tmp=$(mktemp -d "$fs/.staging.XXXXXXXX") || return 1
    for file in best.pth best_metrics.json; do
        cp -- "$src/$file" "$tmp/$file" && cmp -s -- "$src/$file" "$tmp/$file" || return 1
    done
    mv -nT -- "$tmp" "$dst" && [[ ! -e "$tmp" ]] || return 1
}

shopt -s nullglob
cells=("$DATA_DIR/checkpoints"/*)
if (( $# == 1 )); then
    [[ "$1" =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$ ]] || exit 1
    cells=("$DATA_DIR/checkpoints/$1")
fi
(( ${#cells[@]} > 0 )) || { echo 'No cells to aggregate' >&2; exit 1; }
failed=0
for cell in "${cells[@]}"; do
    if publish "$cell"; then
        echo "Best weights and metrics verified for ${cell##*/}"
    else
        echo 'Missing, changed or invalid pair. Preserve the source and inspect the run.' >&2
        failed=1
    fi
done
exit "$failed"
