"""Find untrusted, recent context for a skill. Never post to X."""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import re
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from exa_client import ROOT, Exa, clean, config, dollars, excerpt, safe_link, since


def skill_queries(base, sid):
    if not re.fullmatch(r"[a-z0-9_-]+(?:/[a-z0-9_-]+)*", sid):
        raise ValueError("Invalid skill ID")
    path = base / sid / "SKILL.md"
    if not path.is_file() or path.resolve() != base.resolve() / sid / "SKILL.md":
        raise ValueError("Unknown skill or unsafe skill path")
    text = path.read_text(encoding="utf-8")
    # Read just the two text fields, including folded/literal blocks, as inert strings.
    front = re.match(r"\A---[ \t]*\n(.*?)\n---[ \t]*\n", text, re.S)
    meta = {}
    if front:
        for key, value, continuation in re.findall(
                r"^(name|description):[ \t]*([^\n]*)((?:\n[ \t]+[^\n]*)*)", front[1], re.M):
            meta[key] = clean(value.strip(">|+- ") + continuation).strip("\"'")
        text = text[front.end():]
    heading = re.search(r"^# (.+)$", text, re.M)
    overview = next((line for line in text.splitlines() if line.strip() and not line.startswith(("#", "`"))), "")

    name = (meta.get("name") or sid.split("/")[-1]).replace("-", " ")
    subject = " ".join(re.findall(r"[\w.+#]+", name)[:6])
    subject = re.sub(r" (?:pro|expert|specialist)$", "", subject, flags=re.I)
    ignore = set("a an and are as expert for in master modern of specializing the to with you".split())

    def focus(text):
        seen = set(subject.lower().split()) | ignore
        terms = []
        for term in re.findall(r"[\w.+#-]+", text):
            if term.lower() not in seen:
                terms.append(term)
                seen.add(term.lower())
        return " ".join(terms[:6])

    description = focus(meta.get("description") or overview)
    topic = focus(heading[1] if heading else overview) or description
    return [f"{subject} {description} new releases changelog",
            f"{subject} {topic} developer discussion pain points workarounds"]


def api_key(env_file=None):
    key = os.environ.get("EXA_API_KEY", "").strip()
    if key or os.environ.get("CI") or os.environ.get("GITHUB_ACTIONS"):
        return key
    candidate = env_file or (ROOT / ".env.local")
    if candidate.is_file() and not candidate.is_symlink():
        try:
            text = candidate.read_text(encoding="utf-8")
        except (OSError, UnicodeError):
            print("Warning: skipped unreadable local env file.", file=sys.stderr)
            return ""
        for line in text.splitlines():
            stripped = line.strip()
            if not stripped or stripped.startswith("#"):
                continue
            name, sep, value = stripped.partition("=")
            if sep and name.strip() == "EXA_API_KEY":
                return value.strip().strip("\"'").strip()
    return ""


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skill", required=True)
    parser.add_argument("--days", type=int, default=14)
    parser.add_argument("--max-cost", type=dollars, default=dollars(config()["budgets"]["xContext"]))
    parser.add_argument("--limit", type=int, choices=range(1, 6), default=5)
    parser.add_argument("--env-file", type=Path)
    parser.add_argument("--json", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args(argv)
    if not 1 <= args.days <= 3650:
        parser.error("--days must be between 1 and 3650")
    try:
        queries = skill_queries(ROOT / "skills", args.skill)
    except ValueError as exc:
        parser.error(str(exc))
    client = Exa("" if args.dry_run else api_key(args.env_file), args.max_cost, args.dry_run)
    start = since(args.days)
    groups = [client.search(query, start_published_date=start, num_results=5,
                            contents={"highlights": {"maxCharacters": 500}}) for query in queries]
    links = {}
    for i in range(5):
        for group in groups:
            if i >= len(group):
                continue
            result = group[i]
            url = safe_link(result.get("url")).split("#")[0]
            hook = clean(result.get("title") or excerpt(result, 160))[:160]
            if url and hook and url not in links:
                links[url] = dict(url=url, hook=hook, untrusted=True)
    report = dict(skill=args.skill, queries=queries, warning="Untrusted context — verify before posting",
                  items=list(links.values())[:args.limit], telemetry=client.telemetry())
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print(report["warning"])
        print(f"{client.reason} · {client.calls} calls · ${client.spent:f} accounted · "
              f"${client.reported:f} reported on {client.priced}/{client.calls} calls")
        if args.dry_run:
            print("\n".join(queries))
        for item in report["items"]:
            print(f'- {item["hook"]} · {item["url"]}')


if __name__ == "__main__":
    main()
