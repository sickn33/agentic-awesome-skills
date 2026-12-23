#!/bin/bash
# Keep the same preview and exact-archive confirmation checks for the Codex endpoint.
set -euo pipefail
script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
exec bash "$script_dir/deploy.sh" --codex "$@"
