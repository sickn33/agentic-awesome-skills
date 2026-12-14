"""Size known storage targets inside one home. Every result is a measurement only."""
import argparse
import json
from pathlib import Path
import subprocess
import time


def inventory(home, budget=90):
    deadline = time.monotonic() + budget
    visited = set()
    catalog = Path(__file__).resolve().parents[1] / "references/storage-targets.json"
    result = []
    for kind, patterns in json.loads(catalog.read_text()).items():
        for pattern in patterns:
            for path in sorted(home.glob(pattern)):
                if path in visited:
                    continue
                visited.add(path)
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    result.append(dict(path=str(path), kind=kind, status="budget_exhausted"))
                    continue
                if path.resolve() != path:
                    result.append(dict(path=str(path), status="skipped_symlink"))
                    continue
                try:
                    stat = subprocess.run(["/usr/bin/du", "-skx", str(path)], capture_output=True,
                                          timeout=min(30, remaining), check=False)
                    size = int(stat.stdout.split(maxsplit=1)[0]) * 1024 if stat.returncode == 0 else None
                except (subprocess.TimeoutExpired, ValueError, IndexError):
                    size = None
                result.append(dict(path=str(path), kind=kind, allocated_bytes=size,
                                   status="measured" if size is not None else "partial_or_unavailable"))
    measured = {Path(row["path"]) for row in result if row.get("allocated_bytes") is not None}
    for row in result:
        parent = next((p for p in Path(row["path"]).parents if p in measured), None)
        if parent:
            row["included_in"] = str(parent)
    return sorted(result, key=lambda r: -(r.get("allocated_bytes") or 0))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--home", type=Path, default=Path.home())
    parser.add_argument("--budget-seconds", type=int, default=90)
    args = parser.parse_args()
    if args.budget_seconds < 1:
        parser.error("expected a positive sizing budget")
    home = args.home.resolve(strict=True)
    if not home.is_dir():
        parser.error("expected directory")
    print(json.dumps(inventory(home, args.budget_seconds), ensure_ascii=False, indent=2))
