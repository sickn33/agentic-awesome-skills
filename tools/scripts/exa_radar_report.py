"""Read the latest successful Exa radar artifact or a local report."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from exa_radar import MODES, ROOT, render

REPORT = "radar-report.json"


def latest(refresh):
    result = subprocess.run(["gh", "run", "list", "--workflow", "exa-radar.yml", "--branch", "main",
                             "--status", "success", "--limit", "1", "--json", "databaseId"],
                            cwd=ROOT, check=True, capture_output=True, text=True, timeout=60)
    runs = json.loads(result.stdout)
    if not runs or type(runs[0].get("databaseId")) is not int:
        raise SystemExit("No successful Exa radar runs found.")
    run = str(runs[0]["databaseId"])
    directory = ROOT / ".tmp/exa-radar-latest" / run
    if refresh or not (directory / REPORT).is_file():
        directory.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=directory.parent) as tmp:
            subprocess.run(["gh", "run", "download", run, "--name", f"exa-radar-{run}", "--dir", tmp],
                           cwd=ROOT, check=True, timeout=120, stdout=subprocess.DEVNULL)
            source = Path(tmp) / REPORT
            if source.is_symlink() or not source.is_file():
                raise SystemExit("Missing radar report. Check the Actions summary.")
            source.replace(directory / REPORT)
    return directory


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dir", type=Path)
    parser.add_argument("--refresh", action="store_true")
    parser.add_argument("--mode", choices=["all", *MODES], default="all")
    parser.add_argument("--new-only", action="store_true")
    parser.add_argument("--limit", type=int, default=25)
    output = parser.add_mutually_exclusive_group()
    output.add_argument("--json", action="store_true")
    output.add_argument("--markdown", action="store_true")
    args = parser.parse_args(argv)
    if args.limit < 0:
        parser.error("--limit must be nonnegative")
    try:
        directory = args.dir or latest(args.refresh)
        report = json.loads((directory / REPORT).read_text(encoding="utf-8"))
        for mode, key in MODES.items():
            if args.mode not in ("all", mode):
                report.pop(key, None)
                if mode == "seo":
                    report.pop("topics", None)
                continue
            report[key] = [row for row in report[key] if not args.new_only or row["novelty"] == "new"][:args.limit]
        print(json.dumps(report, indent=2) if args.json else render(report, args.markdown, args.limit))
    except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError) as exc:
        raise SystemExit(f"Cannot read Exa report. Check gh authentication or --dir ({type(exc).__name__}).") from None


if __name__ == "__main__":
    main()
