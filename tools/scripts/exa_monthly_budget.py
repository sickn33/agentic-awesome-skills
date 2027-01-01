"""Reserve five first attempts per monitor per UTC month, including dispatches."""
import datetime as dt
import decimal
import json
import os
import re
import subprocess
import sys

REPO = "sickn33/agentic-awesome-skills"
LIMITS = {"exa-radar.yml": "50.00", "upstream-monitor.yml": "9.00"}


def daily_share(workflow, today, grant, listing):
    # A controller checks the prepaid balance. Publish only the allowed pair
    # size in cents, never billing data, a key, or a carry-forward allowance.
    match = re.fullmatch(r"(\d{4}-\d{2}-\d{2}):([1-9]\d{0,3})", grant)
    if not match or match[1] != today:
        return decimal.Decimal(0)
    if sum(row["created_at"][:10] == today for row in listing["workflow_runs"]) != 1:
        return decimal.Decimal(0)
    cents = min(5900, int(match[2]))
    upstream = min(900, cents // 5)
    return decimal.Decimal(upstream if workflow == "upstream-monitor.yml" else cents - upstream) / 100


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
    today = dt.datetime.now(dt.timezone.utc).date().isoformat()
    month = today[:7]
    try:
        path = (f"repos/{REPO}/actions/workflows/{workflow}/runs"
                f"?branch=main&created=%3E%3D{month}-01&per_page=6")
        listing = json.loads(subprocess.check_output(["gh", "api", path], timeout=20))
        amount = allowance(workflow, os.getenv("MAX_COST", LIMITS[workflow]),
                           int(os.environ["GITHUB_RUN_ID"]), int(os.environ["GITHUB_RUN_ATTEMPT"]),
                           month, listing)
        share = daily_share(workflow, today, os.environ.get("EXA_PAIR", ""), listing)
        if not any(row["id"] == int(os.environ["GITHUB_RUN_ID"]) and
                   row["created_at"][:10] == today for row in listing["workflow_runs"]):
            share = decimal.Decimal(0)
        amount = str(min(decimal.Decimal(amount), share))
    except (OSError, KeyError, TypeError, ValueError, AttributeError,
            decimal.InvalidOperation, subprocess.SubprocessError):
        amount = "0"
    if amount == "0":
        print("::warning::Exa disabled by monthly reservation or unavailable run history")
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as out:
        print("amount=" + amount, file=out)


if __name__ == "__main__":
    main()
