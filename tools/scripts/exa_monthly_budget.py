"""Reserve five first attempts per monitor per UTC month, including dispatches."""
import datetime as dt
import decimal
import json
import os
import subprocess
import sys

REPO = "sickn33/agentic-awesome-skills"
LIMITS = {"exa-radar.yml": "5.50", "upstream-monitor.yml": "3.00"}


def allowance(workflow, requested, run_id, attempt, month, listing):
    # Missing, partial, ambiguous and over-budget histories all fail closed.
    rows = listing["workflow_runs"]
    if attempt != 1 or not 1 <= len(rows) == listing["total_count"] <= 5:
        return "0"
    ids = {row["id"] for row in rows}
    if run_id not in ids or len(ids) != len(rows):
        return "0"
    for row in rows:
        if (row["run_attempt"] != 1 or row["head_branch"] != "main"
                or not row["created_at"].startswith(month + "-")
                or row["path"] != ".github/workflows/" + workflow):
            return "0"
    value = decimal.Decimal(requested)
    if not value.is_finite() or value <= 0 or value < decimal.Decimal("0.001"):
        return "0"
    return str(min(value, decimal.Decimal(LIMITS[workflow])))


def main():
    workflow = sys.argv[1]
    month = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m")
    try:
        path = (f"repos/{REPO}/actions/workflows/{workflow}/runs"
                f"?branch=main&created=%3E%3D{month}-01&per_page=6")
        listing = json.loads(subprocess.check_output(["gh", "api", path], timeout=20))
        amount = allowance(workflow, os.getenv("MAX_COST", LIMITS[workflow]),
                           int(os.environ["GITHUB_RUN_ID"]), int(os.environ["GITHUB_RUN_ATTEMPT"]),
                           month, listing)
    except (OSError, KeyError, TypeError, ValueError, AttributeError,
            decimal.InvalidOperation, subprocess.SubprocessError):
        amount = "0"
    if amount == "0":
        print("::warning::Exa disabled by monthly reservation or unavailable run history")
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as out:
        print("amount=" + amount, file=out)


if __name__ == "__main__":
    main()
