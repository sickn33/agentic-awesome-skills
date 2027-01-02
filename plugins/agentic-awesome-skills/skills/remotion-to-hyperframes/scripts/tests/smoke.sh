#!/usr/bin/env bash
# AAS modification (2026-11-01): use explicit Bash invocation for non-executable source distribution.
# AAS: read JSON via stdin and require the specific blocker exit code.
# smoke.sh — exercise the skill's source linter against fixture .tsx files.
#
# Scoring a translation is the CLI's `hyperframes diff`, tested with the CLI.
#
# Usage: bash smoke.sh
# Exit 0 on pass.

set -euo pipefail

THIS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPTS_DIR="$(cd "$THIS_DIR/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "==> smoke: lint_source.py on clean fixture (expect exit 0)"
set +e
python3 -I "$SCRIPTS_DIR/lint_source.py" "$THIS_DIR/fixtures/clean.tsx" --json >"$WORK/clean.json"
RC=$?
set -e
BLOCKERS=$(python3 -I -c 'import json,sys; print(json.load(sys.stdin)[sys.argv[1]])' blockers <"$WORK/clean.json")
if [[ "$RC" -ne 0 || "$BLOCKERS" -ne 0 ]]; then
  echo "FAIL: clean fixture reported $BLOCKERS blockers (rc=$RC)"
  exit 1
fi
INFOS=$(python3 -I -c 'import json,sys; print(json.load(sys.stdin)[sys.argv[1]])' infos <"$WORK/clean.json")
echo "    clean.tsx → 0 blockers, $INFOS info findings"

echo "==> smoke: lint_source.py on blocker fixture (expect exit 1)"
set +e
python3 -I "$SCRIPTS_DIR/lint_source.py" "$THIS_DIR/fixtures/blocker.tsx" --json >"$WORK/blocker.json"
RC=$?
set -e
BLOCKERS=$(python3 -I -c 'import json,sys; print(json.load(sys.stdin)[sys.argv[1]])' blockers <"$WORK/blocker.json")
if [[ "$RC" -ne 1 || "$BLOCKERS" -lt 3 ]]; then
  echo "FAIL: blocker fixture reported $BLOCKERS blockers, expected >=3 (rc=$RC)"
  cat "$WORK/blocker.json"
  exit 1
fi
echo "    blocker.tsx → $BLOCKERS blockers detected (correctly refused)"

echo
echo "✅ smoke tests passed"
