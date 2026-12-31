"""Read the latest successful weekly upstream triage queue or a local artifact."""
from __future__ import annotations

import argparse
from collections import Counter
import json
from pathlib import Path
import subprocess
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from upstream_exa import ROOT, cell, clean, coverage, held_rows, triage
from upstream_monitor import add_compare_url, plain_text


def has_report(directory):
    return ((directory / "triage-queue.json").is_file()
            or all((directory / name).is_file() for name in ("report.json", "coverage.json")))


def read_report(directory):
    queue = directory / "triage-queue.json"
    if not queue.is_file():
        nested = [p for p in directory.glob("upstream-*/triage-queue.json") if p.is_file()]
        if len(nested) == 1:
            queue = nested[0]
        elif len(nested) > 1:
            raise ValueError("Multiple upstream artifacts. Select one with --dir.")
    if queue.is_file():
        return json.loads(queue.read_text(encoding="utf-8"))
    # Older weekly artifacts have no queue. Derive a local view without enrichment.
    report = json.loads((directory / "report.json").read_text(encoding="utf-8"))
    inventory = json.loads((directory / "coverage.json").read_text(encoding="utf-8"))
    metrics, items = report["metrics"], report["items"]
    for item in items:
        add_compare_url(item)
    rows, anomalies = triage(items)
    return dict(generatedAt=metrics["time"], scope=metrics["scope"], coverage=coverage(items, inventory),
                telemetry=dict(githubApiCalls=metrics["requests"], githubBudget=metrics.get("githubBudget", 850),
                               exaEnabled=False, exaReason="Legacy report", exaRequests=0,
                               exaCostDollars=0, exaMonthlyEstimate=0, exaMaxCostUsd=0),
                queue=rows, anomalies=anomalies, held=held_rows(items))


def latest(refresh):
    result = subprocess.run(["gh", "run", "list", "--workflow", "upstream-monitor.yml",
                             "--status", "success", "--limit", "1", "--json", "databaseId"],
                            cwd=ROOT, check=True, capture_output=True, text=True, timeout=60)
    runs = json.loads(result.stdout)
    if not runs or type(runs[0].get("databaseId")) is not int:
        raise SystemExit("No successful upstream monitor runs found.")
    run = str(runs[0]["databaseId"])
    directory = ROOT / ".tmp" / "monitor-latest" / run
    if refresh or not has_report(directory):
        directory.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=directory.parent) as tmp:
            subprocess.run(["gh", "run", "download", run, "--name", f"upstream-weekly-{run}", "--dir", tmp],
                           cwd=ROOT, check=True, timeout=120, stdout=subprocess.DEVNULL)
            if not has_report(Path(tmp)):
                raise SystemExit("Run has no report. Check its Actions summary.")
            for name in ("report.md", "report.json", "coverage.json", "history.json", "triage-queue.json"):
                source = Path(tmp) / name
                if source.is_file() and not source.is_symlink():
                    source.replace(directory / name)
    return directory


def render(data, anomalies, markdown, limit, held=False):
    fmt = cell if markdown else clean
    c, t = data["coverage"], data["telemetry"]
    rows = data["held" if held else "anomalies" if anomalies else "queue"]
    counts = Counter(row["priority"] for row in rows)
    heading = "Held revisions" if held else "Anomalies" if anomalies else "Upstream review"
    lines = [("# " if markdown else "") + heading + " · " + fmt(data["generatedAt"]), "",
             f'{c["catalogTotal"]} skills · GitHub paths {c["githubPath"]} · repos {c["githubRepo"]} · '
             f'project/availability {c["githubProjectOrAvailability"]} · hosted/web {c["hostedAndWebExa"]} · '
             f'native {c["nativeAas"]} · untracked {c["untrackedDiscovery"]}', "",
             f'GitHub {t["githubApiCalls"]}/{t["githubBudget"]} · Exa {fmt(t["exaReason"])} · '
             f'{t["exaRequests"]} calls · ${t["exaCostDollars"]:.4f} / ${t["exaMaxCostUsd"]:.4f} · '
             f'${t["exaMonthlyEstimate"]:.4f} estimated monthly', "",
             " · ".join(f"P{p} {counts[p]}" for p in ([3] if held else range(3)))
             + f" · showing {min(limit, len(rows))}", ""]
    for row in rows[:limit]:
        names = fmt(", ".join(row["skillIds"]))
        finding = fmt(", ".join([row["status"], *row["riskFlags"]]))
        action = " ".join(row["holdReasons"]) if held else row["suggestedAction"]
        lines.append(f'- P{row["priority"]} {fmt(row["state"])} · {names} · {finding} · '
                     f'{fmt(action)} {fmt(row["diffUrl"] or row["source"])}')
        if row.get("exaSummary"):
            lines.append(f'  - Untrusted external summary (Exa) · {fmt(plain_text(row["exaSummary"], 400))}')
        for candidate in row.get("exaCandidates", []):
            lines.append(f'  - Unverified · {fmt(candidate["title"])} · {fmt(candidate["url"])}')
    return "\n".join(lines)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dir", type=Path)
    parser.add_argument("--refresh", action="store_true")
    parser.add_argument("--new-only", action="store_true")
    view = parser.add_mutually_exclusive_group()
    view.add_argument("--anomalies", action="store_true")
    view.add_argument("--held", action="store_true")
    parser.add_argument("--priority", type=int, choices=range(4))
    parser.add_argument("--limit", type=int, default=25)
    output = parser.add_mutually_exclusive_group()
    output.add_argument("--json", action="store_true")
    output.add_argument("--markdown", action="store_true")
    args = parser.parse_args(argv)
    if args.limit < 0:
        parser.error("--limit must be nonnegative")
    try:
        directory = args.dir or latest(args.refresh)
        data = read_report(directory)
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        raise SystemExit(f"Cannot read upstream report. Check gh authentication or --dir. {error}") from None
    for name in ("queue", "anomalies", "held"):
        data[name] = [row for row in data.get(name, []) if (not args.new_only or row["state"] == "new")
                      and args.priority in (None, row["priority"])]
        for row in data[name]:
            if "exaSummary" in row:
                row["exaSummary"] = plain_text(row["exaSummary"], 400)
        if args.json:
            data[name] = data[name][:args.limit]
    if args.held:
        data["queue"], data["anomalies"] = [], []
    else:
        data.pop("held")
    if args.anomalies:
        data["queue"] = []
    print(json.dumps(data, indent=2) if args.json else render(data, args.anomalies, args.markdown, args.limit, args.held))


if __name__ == "__main__":
    main()
