"""Read-only weekly Exa intelligence for AAS maintainers."""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import time
from urllib.parse import unquote, urlsplit

# python -I omits the script directory.
sys.path.insert(0, str(Path(__file__).resolve().parent))
from exa_client import PAGE, ROOT, Exa, cell, clean, config, dollars, excerpt, public_url, safe_link, since

MODES = {"discovery": "discovery", "security": "security", "docs-drift": "docsDrift", "seo": "seo"}
WARNING = "Untrusted external candidate — manual review required"
COMMAND = re.compile(
    r"(?<![\w./-])(npx|npm\s+(?:i|install|add)|pip3?\s+install|uvx|uv\s+(?:pip\s+install|add))"
    r"[ \t]+([^`\n;|&#$]{1,512})", re.I)
MCP_COMMAND = re.compile(r'"command"\s*:\s*"(npx|uvx)"\s*,\s*"args"\s*:\s*\[([^\]]{1,512})\]')
DOMAIN = re.compile(r"https?://([a-z0-9.-]+)(?=[:/?#\s)`\]]|$)", re.I)
NPM = re.compile(r"((?:@[a-z0-9_.-]+/)?[a-z0-9][a-z0-9_.-]*)(?:@[^\s]+)?", re.I)
PYPI = re.compile(r"([a-z0-9][a-z0-9_.-]*)(?:\[[^\]]+\])?(?:[<>=!~].*)?", re.I)


def packages(command, tokens):
    ecosystem = "npm" if command.lower().startswith("n") else "pypi"
    pattern = NPM if ecosystem == "npm" else PYPI
    skip_value = False
    for token in tokens:
        if skip_value:
            skip_value = False
            continue
        if token in ("--python", "--index-url", "--extra-index-url", "--registry", "--prefix", "--target"):
            skip_value = True
            continue
        token = token.strip("'\",")
        if token in ("-r", "--requirement", "-e", "--editable"):
            break
        if token.startswith("-"):
            continue
        if command.lower() == "uvx":
            token = token.partition("@")[0]
        match = pattern.fullmatch(token)
        if not match:
            break
        name = match[1].lower()
        if name.endswith((".", "-")) or name in {
            "and", "or", "with", "for", "to", "the", "your-package", "package-name", "your-library",
            "is", "it", "can", "not", "available", "commands", "executes", "fetches", "from", "unless",
            "package", "pkg", "project-name", "@scope/pkg", "@acme/mcp", "invocation"
        }:
            break
        if ecosystem == "pypi":
            name = re.sub(r"[-_.]+", "-", name)
        yield ecosystem, name
        if command.lower() in ("npx", "uvx"):
            break


def index_skill(index, sid, content):
    def record(command, tokens, server=False):
        for kind, name in packages(command, tokens):
            index[kind][name].add(sid)
            if server or "mcp" in name:
                index["mcp"][name].add(sid)

    for command, args in COMMAND.findall(content):
        record(command, args.split())
    for command, args in MCP_COMMAND.findall(content):
        record(command, re.findall(r'"([^"]+)"', args), True)
    for host in set(DOMAIN.findall(content)):
        if public_url("https://" + host):
            index["domains"][host.lower()].add(sid)


def catalog(root, scan):
    ids = set()
    index = {k: defaultdict(set) for k in ("npm", "pypi", "mcp", "domains")}
    base = root / "skills"
    base_resolved = base.resolve()
    for path in base.rglob("SKILL.md"):
        if path.is_symlink() or not path.is_file():
            continue
        if not path.resolve().is_relative_to(base_resolved):
            continue
        sid = path.parent.relative_to(base).as_posix()
        ids.add(sid)
        if scan:
            with path.open("rb") as fh:
                content = fh.read(1_000_000).decode("utf-8", errors="replace")
            index_skill(index, sid, content)
    ledger = json.loads((root / "data/source-credits.json").read_text(encoding="utf-8"))
    return ids, ledger, index


def repo_id(url, domains):
    if not public_url(url):
        return None
    parts = urlsplit(url)
    host = parts.hostname
    if host not in domains or parts.port not in (443, None):
        return None
    path = unquote(parts.path).strip("/").split("/")
    if len(path) < 2 or path[0].lower() in {"topics", "explore", "orgs", "users", "collections", "search"}:
        return None
    end = 2
    if host == "gitlab.com":
        end = path.index("-") if "-" in path else len(path)
    names = path[:end]
    if not names:
        return None
    names[-1] = re.sub(r"\.git$", "", names[-1], flags=re.I)
    if len(names) < 2 or any(not re.fullmatch(r"[\w-][\w.-]*", n, re.ASCII) for n in names):
        return None
    return host + "/" + "/".join(names).lower()


def known_repos(ledger, domains):
    repos = {"github.com/sickn33/agentic-awesome-skills", "github.com/sickn33/antigravity-awesome-skills"}

    def visit(value):
        if isinstance(value, dict):
            for key, entry in value.items():
                if key in ("source_repo", "source", "sourceRepo") and isinstance(entry, str):
                    address = entry.strip()
                    if "://" not in address:
                        if address.partition("/")[0].lower() not in domains:
                            address = "github.com/" + address
                        address = "https://" + address
                    repo = repo_id(address, domains)
                    if repo:
                        repos.add(repo)
                elif isinstance(entry, (dict, list)):
                    visit(entry)
        elif isinstance(value, list):
            for entry in value:
                visit(entry)

    visit(ledger)
    return repos


def state_key(mode, identity):
    return mode + ":" + hashlib.sha256(identity.encode()).hexdigest()


def prune(seen, now):
    if not isinstance(seen, dict):
        return {}
    valid = [(k, t) for k, t in seen.items() if isinstance(k, str) and len(k) <= 128
             and type(t) in (int, float) and now - 90 * 86400 <= t <= now]
    return dict(sorted(valid, key=lambda pair: pair[1])[-2000:])


def load_state(path, now):
    try:
        if path.stat().st_size <= 1_000_000:
            obj = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(obj, dict):
                return prune(obj.get("seen"), now)
    except (OSError, ValueError, RecursionError):
        pass
    return {}


def hit(result):
    url = result["url"].split("#")[0]
    return dict(url=url, title=clean(result.get("title") or urlsplit(url).hostname)[:120],
                publishedDate=clean(result.get("publishedDate") or "")[:30], summary=excerpt(result))


def domain_matches(url, domains):
    host = urlsplit(url).hostname
    return any(host == d or host.endswith("." + d) for d in domains)


def enrich(client, rows, prompt):
    # Match only requested URLs. Never trust the order or a redirected result.
    targets = {row["url"]: row for row in rows}
    urls = list(targets)
    unit = PAGE * 2
    idx = 0
    while idx < len(urls):
        affordable = client.remaining(unit) if hasattr(client, "remaining") else 10
        if not isinstance(affordable, int):
            affordable = 10
        if affordable <= 0:
            break
        batch = urls[idx:idx + min(10, affordable)]
        idx += len(batch)
        for result in client.contents(batch, text=False, highlights={"maxCharacters": 800},
                                      summary={"query": prompt}):
            if result["url"] in batch:
                row = targets[result["url"]]
                row["summary"] = clean(excerpt(result, 1200) + " " + row["summary"])


def classify(row, cfg):
    evidence = (row["title"] + " " + row["summary"]).lower()
    if any(term in evidence for term in cfg["reject"]):
        return False
    patterns = {"Apache-2.0": r"apache(?: license)?[ -]v?2(?:\.0)?",
                "CC-BY": r"cc[ -]by(?![ -](?:nc|nd|sa))"}
    token = next((name for name in cfg["licenses"] if re.search(
        r"\b" + patterns.get(name, re.escape(name)) + r"\b", evidence, re.I)), None)
    flags = {"promo": r"buy now|subscribe|affiliate|sponsored|promo code",
             "paid": r"paid|premium|subscription|pricing",
             "unpinned-curl": r"curl\b.{0,180}\|\s*(?:sudo\s+)?(?:ba)?sh\b",
             "wallet": r"wallet|seed phrase|private key"}
    row["redFlags"] = [flag for flag, pattern in flags.items() if re.search(pattern, evidence)]
    row["permissiveLicenseSignal"] = bool(token)
    row["licenseToken"] = token
    row["score"] = 4 * bool(token) + 2 * ("skill.md" in evidence) - 5 * len(row["redFlags"])
    row["warning"] = WARNING
    return True


def discovery(client, cfg, start, seen, ids, repos):
    candidates = {}
    known = {sid.split("/")[-1].lower() for sid in ids}
    for query in cfg["queries"]:
        for result in client.search(query, start_published_date=start, include_domains=cfg["domains"],
                                    contents={"highlights": {"maxCharacters": 600}}):
            repo = repo_id(result["url"], cfg["domains"])
            if not repo or repo in repos or repo in candidates or repo.split("/")[-1] in known:
                continue
            path = unquote(urlsplit(result["url"]).path.lower()).strip("/").split("/")
            if len(path) > 2 and (path[-1] in known or (path[-1] == "skill.md" and path[-2] in known)):
                continue
            row = dict(hit(result), repo=repo)
            row["summary"] = excerpt(result, 1200)
            if classify(row, cfg):
                candidates[repo] = row

    def rank(r):
        return (state_key("discovery", r["repo"]) in seen, -r["score"], r["repo"])

    rows = sorted(candidates.values(), key=rank)
    novel = [r for r in rows if state_key("discovery", r["repo"]) not in seen][:20]
    enrich(client, novel, "In one sentence identify skills, license, paid requirements and installation risks.")
    return sorted((r for r in rows if classify(r, cfg)), key=rank)[:20]


def security(client, cfg, start, index):
    # Keep ecosystems separate. Reserve slots for MCP even if common CLI tools dominate.
    selected = []
    for kind in ("npm", "pypi", "mcp"):
        entries = sorted(index[kind].items(), key=lambda p: (-len(p[1]), p[0]))
        selected.append([(kind, name, ids) for name, ids in entries[:cfg["maxPackages"]]])
    targets = [group[i] for i in range(cfg["maxPackages"]) for group in selected if i < len(group)]
    rows = {}
    for kind, name, ids in targets[:cfg["maxPackages"]]:
        query = cfg["templates"][kind].format(name=name)
        for result in client.search(query, num_results=5, start_published_date=start,
                                    include_domains=cfg["domains"], contents={"highlights": True}):
            if not domain_matches(result["url"], cfg["domains"]):
                continue
            row = hit(result)
            evidence = row["title"] + " " + excerpt(result, 3000) + " " + unquote(row["url"])
            package = re.escape(name) if kind != "pypi" else r"[-_.]+".join(map(re.escape, name.split("-")))
            if not re.search(r"(?<![\w@/-])" + package + r"(?![\w-])", evidence, re.I):
                continue
            if kind in ("npm", "pypi"):
                npm = re.search(r"\bnpm\b", evidence, re.I)
                pypi = re.search(r"\b(?:pypi|pip)\b", evidence, re.I)
                if (kind == "npm" and pypi and not npm) or (kind == "pypi" and npm and not pypi):
                    continue
                if name in {"skills", "requests", "serve", "expo"} and not (npm or pypi):
                    continue
            if not re.search(r"cve\b|malware|malicious|takeover|compromis|vulnerab|advisory|GHSA|backdoor|supply.chain", evidence, re.I):
                continue
            urgent = re.search(r"\bCVE\b|malware|malicious|takeover|compromis|backdoor", evidence, re.I)
            key = (kind, name, row["url"])
            rows[key] = dict(row, ecosystem=kind, package=name, skillIds=sorted(ids),
                             priority="P0" if urgent else "P1")
    return sorted(rows.values(), key=lambda r: (r["priority"], -len(r["skillIds"])))


def docs_drift(client, cfg, start, seen, native):
    rows = {}
    for tech in cfg:
        ids = sorted(native.intersection(tech["skillIds"]))
        if not ids:
            continue
        query = tech["name"] + " release notes changelog breaking changes deprecations"
        for result in client.search(query, num_results=3, start_published_date=start,
                                    include_domains=tech["domains"]):
            if not domain_matches(result["url"], tech["domains"]):
                continue
            row = hit(result)
            url = row["url"]
            if state_key("docs-drift", url) in seen:
                continue
            entry = rows.setdefault(url, dict(row, technologies=[], skillIds=[]))
            entry["technologies"] = sorted(set(entry["technologies"] + [tech["name"]]))
            entry["skillIds"] = sorted(set(entry["skillIds"] + ids))
    enrich(client, rows.values(), "Summarize the version, breaking changes and migration steps in one sentence.")
    return list(rows.values())


def seo(client, cfg, start):
    rows = {}
    topics = Counter()
    queries = [f'"{brand}" agent skills' for brand in cfg["brands"]]
    queries += [f'"{peer}" best agent skill directories guide' for peer in cfg["peers"]]
    for query in queries + cfg["queries"]:
        for result in client.search(query, start_published_date=start, exclude_domains=["aaskills.tech"],
                                    contents={"text": {"maxCharacters": 12000}}):
            row = hit(result)
            url = row["url"]
            if url in rows or domain_matches(url, ["aaskills.tech"]):
                continue
            evidence = (row["title"] + " " + url + " " + excerpt(result, 16000)).lower()
            brands = [b for b in cfg["brands"] if b in evidence]
            peers = [p for p in cfg["peers"] if p in evidence]
            owned = any(domain_matches(url, [p]) for p in peers if "." in p)
            kind = "citation" if brands else "outreach" if peers and not owned else "topic"
            rows[url] = dict(row, kind=kind, brands=brands, peers=peers)
            terms = re.findall(r"\b[a-z][a-z0-9+#-]{2,}\b", row["title"].lower())
            topics.update(sorted(set(terms) - set("the and for with from best top skills skill agent agents guide how you your".split())))
    return sorted(rows.values(), key=lambda r: r["kind"]), [t for t, n in topics.most_common(12) if n > 1]


def identity(row):
    if "package" in row:
        return "|".join((row["ecosystem"], row["package"], row["url"]))
    return row.get("repo", row["url"])


def run(args, client, cfg, root, seen, now):
    ids, ledger, index = catalog(root, args.mode in ("all", "security"))
    native = ids.intersection(ledger.get("nonUpstream", {}))
    repos = known_repos(ledger, cfg["discovery"]["domains"])
    stats = dict(skills=len(ids), nativeSkills=len(native), excludedRepos=len(repos),
                 references={k: len(v) for k, v in index.items()})
    report = dict(schema_version=1, generatedAt=datetime.fromtimestamp(now, timezone.utc).isoformat(),
                  catalog=stats, topics=[], **{key: [] for key in MODES.values()})
    modes = {}
    for mode, key in MODES.items():
        if args.mode not in ("all", mode):
            continue
        days = args.days or (30 if mode == "security" else 14)
        start = since(days)
        client.begin_mode(cfg["budgets"][key])
        calls, spent, errors = client.calls, client.spent, client.errors
        if mode == "discovery":
            rows = discovery(client, cfg[key], start, seen, ids, repos)
        elif mode == "security":
            rows = security(client, cfg[key], start, index)
        elif mode == "docs-drift":
            rows = docs_drift(client, cfg[key], start, seen, native)
        else:
            rows, report["topics"] = seo(client, cfg[key], start)
        for row in rows:
            token = state_key(mode, identity(row))
            row["novelty"] = "seen" if token in seen else "new"
            seen[token] = now
        report[key] = sorted(rows, key=lambda r: r["novelty"])
        modes[key] = dict(days=days, calls=client.calls - calls, costDollars=float(client.spent - spent),
                          errors=client.errors - errors, count=len(rows), new=sum(r["novelty"] == "new" for r in rows),
                          budgetBlocked=client.budget_blocked, maxCostUsd=cfg["budgets"][key])
    telemetry = client.telemetry()
    telemetry.update(exaMonthlyEstimate=float(client.spent * 52 / 12), modes=modes,
                     budgetBlocked=any(v["budgetBlocked"] for v in modes.values()))
    report["telemetry"] = telemetry
    return report


def detail(mode, row):
    if mode == "discovery":
        return f'{row["repo"]} · {row["licenseToken"] or "license unknown"} · {", ".join(row["redFlags"]) or "check provenance"}'
    if mode in ("security", "docs-drift"):
        ids = row["skillIds"]
        label = (f'{row["priority"]} {row["ecosystem"]} {row["package"]}' if mode == "security"
                 else ", ".join(row["technologies"]))
        return f'{label} · {len(ids)} skills · {", ".join(ids[:8])}' + (" …" if len(ids) > 8 else "")
    return row["kind"] + " " + ", ".join(row["brands"] + row["peers"])


def render(report, markdown=True, limit=8):
    fmt = cell if markdown else clean
    t = report["telemetry"]
    lines = [("# " if markdown else "") + "AAS Exa radar · " + fmt(report["generatedAt"]), "",
             "> " + WARNING + ". Verify claims and versions before acting.", "",
             f'{fmt(t["exaReason"])} · {int(t["exaCalls"])} calls · {int(t["exaErrors"])} errors · '
             f'${float(t["exaCostDollars"]):.4f} accounted / ${float(t["exaMaxCostUsd"]):.2f} · '
             f'${float(t["exaMonthlyEstimate"]):.4f} monthly estimate', ""]
    for mode, key in MODES.items():
        if key not in report or key not in t["modes"]:
            continue
        m = t["modes"][key]
        lines += [("## " if markdown else "") + mode + f' · {int(m["new"])} new / {int(m["count"])} total'
                  f' · ${float(m["costDollars"]):.4f}' + (" · budget reached" if m["budgetBlocked"] else ""), ""]
        if mode == "seo" and report.get("topics"):
            lines += ["Recurring topics · " + fmt(", ".join(report["topics"])), ""]
        rows = report[key][:limit]
        if markdown and rows:
            lines += ["State | Source | Review | Evidence", "--- | --- | --- | ---"]
        for row in rows:
            url = safe_link(row["url"])
            title = fmt(row["title"])
            link = f"[{title}]({url})" if markdown and url else f"{title} {url}"
            state = "NEW" if row["novelty"] == "new" else "seen"
            if markdown and state == "NEW":
                state = "**NEW**"
            lines.append(" | ".join([state, link, fmt(detail(mode, row)), fmt(row["summary"][:160])]))
        if len(report[key]) > limit:
            lines.append(f'\nShowing {limit} of {len(report[key])}. See the JSON artifact for all matches.')
        lines.append("")
    return "\n".join(lines)


def main(argv=None):
    cfg = config()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=["all", *MODES], default="all")
    parser.add_argument("--output", type=Path, default=ROOT / ".tmp/exa-radar")
    parser.add_argument("--state", type=Path)
    parser.add_argument("--max-cost", type=dollars, default=dollars(cfg["budgets"]["globalMaxCostUsd"]))
    parser.add_argument("--days", type=int)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args(argv)
    if args.days is not None and not 1 <= args.days <= 3650:
        parser.error("--days must be between 1 and 3650")
    path = args.state or args.output / "radar-state.json"
    now = int(time.time())
    seen = load_state(path, now)
    client = Exa(os.environ.get("EXA_API_KEY"), args.max_cost, args.dry_run)
    report = run(args, client, cfg, ROOT, seen, now)
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "radar-report.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    (args.output / "radar-report.md").write_text(render(report), encoding="utf-8")
    if not args.dry_run:
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(path.suffix + ".tmp")
        tmp.write_text(json.dumps({"seen": prune(seen, now)}) + "\n", encoding="utf-8")
        tmp.replace(path)
    print(json.dumps({key: report[key] for key in ("catalog", "telemetry")}))


if __name__ == "__main__":
    main()
