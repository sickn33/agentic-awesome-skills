#!/usr/bin/env python3
"""check_budgets.py - word budgets and review dates for an agent's instruction files.

Reads budgets.json at the repository root: {"AGENTS.md": 3000, "docs/payments.md": 1000}. A key is a path or a
glob, relative to the root; a file matched by several keys takes the first. For each file it

  a. counts words (like `wc -w`) and fails when the count is over the budget, or when a key matches no file;
  b. lists every "(review YYYY-MM)" whose month has passed, so the rule is earned again or deleted.

Exit 0 when every file is within its budget, 1 otherwise (past review dates are listed but do not fail, so a pass
can read them in one go). Copy it into the repository and run that copy in the test gate.

    python check_budgets.py [--root DIR] [--today YYYY-MM]
"""
import argparse
import datetime as dt
from fnmatch import fnmatch
import json
import re
import sys
from pathlib import Path

REVIEW = re.compile(r"\(review (\d{4})-(\d{2})\)")


def matched_files(root, key):
    """Expand relative glob segments without descending into links."""
    pattern = Path(key)
    if not pattern.parts or pattern.anchor or ".." in pattern.parts:
        raise ValueError("budget paths must stay inside the project")
    pending = [(root, pattern.parts)]
    visited = set()
    while pending:
        base, parts = pending.pop()
        if (base, parts) in visited:
            continue
        visited.add((base, parts))
        if not parts:
            if base.is_file():
                if base.stat().st_nlink != 1:
                    raise ValueError("linked budget target")
                yield base
            continue
        if not base.is_dir():
            continue
        part = parts[0]
        if part == "**":
            pending.append((base, parts[1:]))
        for path in base.iterdir():
            if not fnmatch(path.name, part):
                continue
            if path.is_symlink() or path.resolve() != path:
                raise ValueError("linked budget path")
            if path.name == ".git":
                continue
            pending.append((path, parts if part == "**" else parts[1:]))


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--root", default=".", help="repository root holding budgets.json")
    ap.add_argument("--today", help="YYYY-MM to check review dates against (default: this month)")
    args = ap.parse_args()
    root = Path(args.root).resolve()
    cfg = root / "budgets.json"
    if cfg.resolve() != cfg or not cfg.is_file() or cfg.stat().st_nlink != 1:
        print(f"no budgets.json in {root}", file=sys.stderr)
        return 1
    budgets = json.loads(cfg.read_text(encoding="utf-8"))
    month = args.today or dt.date.today().strftime("%Y-%m")

    if not isinstance(budgets, dict) or not re.fullmatch(r"[0-9]{4}-(0[1-9]|1[0-2])", month):
        raise ValueError("expected a budget object and a valid YYYY-MM")

    seen, over = {}, 0
    for key, limit in budgets.items():
        if type(limit) is not int or limit < 0:
            raise ValueError("budgets must be nonnegative integers")
        matched = sorted(matched_files(root, key))
        if not matched:
            print(f"NONE  no file matches {key}")
            over += 1
        for path in matched:
            if path not in seen:
                seen[path] = (key, int(limit))
    if not seen:
        print("budgets.json matches no file", file=sys.stderr)
        return 1

    for path, (key, limit) in seen.items():
        text = path.read_text(encoding="utf-8")
        words = len(text.split())
        rel = path.relative_to(root).as_posix()
        mark = "OVER" if words > limit else "ok"
        over += words > limit
        print(f"{mark:4}  {words:6} / {limit:<6} {rel}")
        for n, line in enumerate(text.splitlines(), 1):
            for y, m in REVIEW.findall(line):
                if not 1 <= int(m) <= 12:
                    raise ValueError("invalid review month")
                if f"{y}-{m}" < month:
                    print(f"      past review {y}-{m}: {rel}:{n}")
    print(f"result: {'ok' if not over else f'{over} file(s) over budget or unmatched'}")
    return 1 if over else 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (ValueError, RuntimeError, OSError):
        sys.exit("Invalid or unreadable budget configuration or file.")
