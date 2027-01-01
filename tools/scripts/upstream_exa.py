"""Optional, read-only Exa observations and the weekly AAS triage artifact."""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
import difflib
import hashlib
import html
from http.client import HTTPException
import json
import os
from pathlib import Path
import re
import sys
import time
from urllib.error import HTTPError
from urllib.parse import quote, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

# Isolated mode excludes the script directory. Import only the sibling monitor.
sys.path.insert(0, str(Path(__file__).resolve().parent))
import upstream_monitor as mon

ROOT = Path(__file__).resolve().parents[2]
DAY = 86400
PAGE = Decimal("0.001")
SEARCH = Decimal("0.005")
# Allow for the public auto rate even when the OSS estimate is lower.
SEARCH_RESERVE = Decimal("0.007")
SUMMARY_QUERY = ("Summarize breaking changes, CLI/API changes, license changes, and security risks "
                 "in at most 3 concise bullet points.")
DOMAINS = ["github.com", "gitlab.com", "codeberg.org", "huggingface.co"]
ENDPOINTS = {"contents": ("https://api.exa.ai/contents", 2_000_000),
             "search": ("https://api.exa.ai/search", 256_000)}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None  # Never forward credentials.


class Exa:
    def __init__(self, key, limit, dry_run=False):
        key = (key or "").strip()
        self.enabled = bool(key) and not dry_run
        self.reason = "Dry run" if dry_run else "Enabled" if key else "EXA_API_KEY missing, enrichment disabled"
        self.key = key
        self.limit = limit
        self.spent = Decimal(0)
        self.reserved = Decimal(0)
        self.contents = 0
        self.calls = 0
        self.stopped = False
        self.opener = build_opener(NoRedirect())

    def remaining(self, unit):
        if not self.enabled or self.stopped:
            return 0
        return max(0, int((self.limit - self.reserved) / unit))

    def post(self, endpoint, payload):
        url, cap = ENDPOINTS[endpoint]
        estimate = PAGE * len(payload["urls"]) if endpoint == "contents" else SEARCH
        reserve = estimate if endpoint == "contents" else SEARCH_RESERVE
        if estimate <= 0 or not self.remaining(reserve):
            return None
        request = Request(url, data=json.dumps(payload).encode(),
                          headers={"x-api-key": self.key, "Content-Type": "application/json"})
        self.calls += 1
        if endpoint == "contents":
            self.contents += len(payload["urls"])
        self.spent += estimate
        self.reserved += reserve  # Keep the reservation on a lost or unreadable response.
        try:
            with self.opener.open(request, timeout=15) as response:
                raw = response.read(cap + 1)
            if len(raw) > cap:
                raise ValueError
            data = json.loads(raw, parse_float=Decimal)
            if not isinstance(data, dict):
                raise ValueError
            cost = data.get("costDollars")
            total = cost.get("total") if isinstance(cost, dict) else None
            if isinstance(total, (Decimal, int)) and not isinstance(total, bool):
                reported = Decimal(total)
                if reported.is_finite() and reported >= 0:
                    self.spent += reported - estimate
                    if reported > reserve:
                        self.reserved += reported - reserve
            if not isinstance(data.get("results"), list):
                raise ValueError
            return [r for r in data["results"] if isinstance(r, dict)]
        except HTTPError as exc:
            exc.close()
            self.stopped = exc.code in (401, 402, 403, 429)
            self.reason = f"HTTP {exc.code}" + (" — requests stopped" if self.stopped else "")
        except (OSError, ValueError, HTTPException, RecursionError):
            self.reason = "Request failed or invalid response"
        return None


def clean(text):
    return "".join(c if c.isprintable() else " " for c in text)


def cell(text):
    value = html.escape(clean(str(text)), quote=False)
    return re.sub(r"([\\|`\[\]*~])", r"\\\1", value).replace("@", "&#64;")


def safe_link(url):
    return quote(url, safe=":/?%&=+#,.-_") if mon.public_url(url) else ""


def candidates(results):
    found = {}
    for result in results:
        url = result.get("url")
        if not mon.public_url(url):
            continue
        domain = urlsplit(url).hostname
        if domain not in DOMAINS:
            continue
        url = safe_link(url)
        if not mon.public_url(url) or url in found:
            continue
        title = result.get("title")
        title = clean(title[:512]) if isinstance(title, str) else ""
        title = re.sub(r"(?i)(?:javascript|data):|[<>\\|`\[\]]", " ", title)
        found[url] = dict(url=url, domain=domain, title=" ".join(title.split())[:80], verified=False)
        if len(found) == 3:
            break
    return list(found.values())


HEADING = re.compile(r"^(#{1,6})\s+(.+)$")
FENCE = re.compile(r"^(`{3,}|~{3,})")
BOILERPLATE = re.compile(
    r"^(?:#{1,6}\s*)?(?:footer|cookies?(?: policy| settings| preferences| notice)?|"
    r"(?:accept|reject|manage)(?: all)? cookies|we use cookies|newsletter|"
    r"subscribe to (?:the|our) newsletter|copyright|on this page|last (?:updated|modified)|"
    r"all rights reserved)\b|^©", re.I)
DATE = re.compile(r"\b(?:\d{4}[-/]\d\d?[-/]\d\d?(?:T[\d:.+-]+Z?)?|"
                  r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d\d?,? \d{4})\b", re.I)
COUNTER = re.compile(r"(?:\b\d[\d.,]{0,20}[km]?\s+stars?\b|(?:\bstars?:?|[★⭐])\s*\d[\d.,]{0,20}[km]?\b)", re.I)
QUERY = re.compile(r"\?[^#\s)]+")


def strip_tracking(match):
    pairs = [p for p in match[0][1:].split("&")
             if not re.match(r"(?:utm_\w+|gclid|fbclid|mc_cid|mc_eid)=", p, re.I)]
    return "?" + "&".join(pairs) if pairs else ""


def canonicalize(text):
    lines = text.splitlines()
    start = next((i for i, line in enumerate(lines) if re.match(r"^#{1,2}\s+", line.strip())), 0)
    output = []
    fence = None
    skip = False
    for raw in lines[start:]:
        line = clean(raw).strip()
        if fence:
            output.append(clean(raw).rstrip())
            if line.startswith(fence) and not line[len(fence):].strip(fence[0]):
                fence = None
            continue
        if HEADING.match(line):
            skip = False
        if BOILERPLATE.match(line):
            skip = line.startswith("#") or line.lower() in ("footer", "on this page", "newsletter")
            continue
        if skip or not line:
            continue
        marker = FENCE.match(line)
        if marker:
            fence = marker[1]
        else:
            line = QUERY.sub(strip_tracking, line)
            line = COUNTER.sub("<stars>", DATE.sub("<date>", line))
            line = " ".join(line.split())
        output.append(line)
    return "\n".join(output)


def structure(text):
    sections, code = [], []
    heading, body, fence = "", [], None
    for line in text.splitlines():
        match = HEADING.match(line)
        marker = FENCE.match(line)
        if fence or marker:
            code.append(line)
            if marker and not fence:
                fence = marker[1]
            elif fence and line.startswith(fence) and not line[len(fence):].strip(fence[0]):
                fence = None
        elif match:
            if heading or body:
                sections.append((heading, "\n".join(body)))
            heading, body = line, []
            continue
        body.append(line)
    sections.append((heading, "\n".join(body)))
    return sections, code


def observe(text, previous, base):
    after = canonicalize(text)
    if not after:
        return None
    sections, code = structure(after)
    digest = hashlib.sha256(json.dumps(sections, separators=(",", ":")).encode()).hexdigest()
    prior = previous.get("structuralHash") or base
    before = previous.get("text", "")
    flags, excerpt = [], ""
    if not prior:
        status = "baseline"
    elif digest == prior:
        status = "unchanged"
    elif not before or previous.get("truncated"):
        status, flags = "document", ["text not inspected"]
    else:
        old, old_code = structure(before)
        diff = list(difflib.unified_diff(before.splitlines(), after.splitlines(),
                                         "previous", "observed", n=1, lineterm=""))
        flags = mon.signals(before, after)
        changed = sum(line.startswith(("+", "-")) and len(line[1:].strip()) >= 8 for line in diff[2:])
        if (flags or code != old_code
                or [h for h, _ in old] != [h for h, _ in sections] or changed >= 3
                or difflib.SequenceMatcher(None, before, after).ratio() < 0.96):
            status = "document"
            excerpt = re.sub(r"(?i)\b(?:javascript|data):", "[scheme removed]",
                             "\n".join(diff[:20]))[:1200]
        else:
            status = "noise_filtered"
    raw = after.encode()
    snapshot = dict(structuralHash=digest, text=raw[:40000].decode(errors="ignore"),
                    truncated=len(raw) > 40000, failures=0)
    if status == "noise_filtered":
        # Keep the last meaningful baseline to detect cumulative small changes.
        snapshot = dict(previous, lastNoiseHash=digest, failures=0)
    elif status == "document" and previous.get("structuralHash"):
        # Retain the reviewed/initial baseline until repinned so missed runs never hide changes.
        snapshot = dict(previous, lastObservedHash=digest, failures=0)
    return snapshot, dict(status=status, observedDigest=digest, structuralHash=digest,
                          flags=flags, diffExcerpt=excerpt)


def due(record, now, force):
    failures = record.get("failures", 0)
    if failures:
        return now >= record["checked"] + DAY * min(28, 2 ** min(failures, 5))
    return force or "checked" not in record or now >= record["checked"] + 6 * DAY


def monitor_web(items, state, exa, maximum, force, now):
    pages = state.setdefault("pages", {})
    grouped = defaultdict(list)
    for item in items:
        if item["watch"] == "web" and mon.public_url(item["path"]):
            grouped[item["path"]].append(item)
    # Oldest observations first so a page cap cannot starve the same URLs every week.
    todo = sorted((u for u in grouped if due(pages.get(u, {}), now, force)),
                  key=lambda u: (pages.get(u, {}).get("checked", 0), u))[:maximum]
    while todo:
        size = min(50, exa.remaining(PAGE))
        if not size:
            break
        batch, todo = todo[:size], todo[size:]
        results = exa.post("contents", {"urls": batch, "maxAgeHours": 168, "text": True})
        texts = {}
        for result in results or []:
            url, text = result.get("url"), result.get("text")
            if (mon.public_url(url) and url in batch and isinstance(text, str)
                    and len(text.encode(errors="replace")) <= 160000):
                texts[url] = text
        for url in batch:
            previous = pages.get(url, {})
            prior_marks = previous.get("fingerprints") if isinstance(previous.get("fingerprints"), dict) else {}
            marks = dict(prior_marks)
            next_snapshot = None
            for item in grouped[url]:
                base = item.get("baseDigest")
                observation = observe(texts.get(url, ""), previous, base)
                if observation:
                    snapshot, change = observation
                else:
                    snapshot = dict(previous, failures=previous.get("failures", 0) + 1)
                    change = dict(status="unknown", flags=["web observation unavailable"],
                                  observedDigest=None, diffExcerpt="")
                item.update(change)
                mark = mon.fingerprint(url, base, item["observedDigest"], item["status"])
                item_key = item.get("key") or ",".join(sorted(item["skills"]))
                prev_mark = prior_marks.get(item_key, previous.get("fingerprint"))
                item.update(fingerprint=mark, new=prev_mark != mark,
                            priority=mon.priority(item), dismissed=False)
                marks[item_key] = mark
                if next_snapshot is None or (change["status"] == "baseline" and not next_snapshot.get("structuralHash")):
                    next_snapshot = snapshot
            if next_snapshot is not None:
                next_snapshot.pop("fingerprint", None)
                pages[url] = dict(next_snapshot, checked=now, fingerprints=marks)


def recover(items, state, exa, maximum):
    if state.get("searchType") != "auto" and maximum > 0 and exa.remaining(SEARCH_RESERVE):
        state.update(searchType="auto", searches={})
    searches = state.setdefault("searches", {})
    for item in sorted(items, key=lambda i: (i["priority"], not i["new"])):
        if (item["watch"] in ("web", "hosted") or item["status"] not in ("missing", "unknown")
                or item.get("priority", 0) >= 3):
            continue
        mark = item["fingerprint"]
        if mark not in searches and maximum > 0 and exa.remaining(SEARCH_RESERVE):
            maximum -= 1
            query = " ".join([item["repo"], item["path"], *sorted(item["skills"])])[:400]
            results = exa.post("search", dict(query=query, type="auto", numResults=5, includeDomains=DOMAINS))
            if results is not None:
                searches[mark] = candidates(results)
        item["exaCandidates"] = candidates(searches.get(mark, []))


def summary_url(item, imports):
    # Reports may be stale. Derive destinations only from currently enrolled sources.
    for sid in item["skills"]:
        row = imports.get(sid, {})
        tracking = row.get("monitor") or {}
        if tracking.get("watch", "skill") != item["watch"] or not tracking:
            continue
        if item["watch"] == "web":
            if tracking.get("url") == item["path"] and mon.public_url(item["path"]):
                return item["path"]
        elif item["watch"] == "hosted":
            if mon.HOSTED.get(sid) == item["path"] == row.get("source"):
                return item["path"]
        else:
            repo = tracking.get("canonicalRepo", row.get("source"))
            if (repo == item["repo"] and mon.REPO.fullmatch(repo)
                    and repo.split("/")[1] not in (".", "..")):
                return f"https://github.com/{repo}/releases"
    return None


def summarize(items, imports, state, exa, max_contents, max_summaries):
    cache = state.get("summaries", {})
    current = {}
    grouped = defaultdict(list)
    pages, repos = [], []
    for item in sorted(items, key=lambda i: (i["priority"], not i["new"])):
        item.pop("exaSummary", None)
        web = item["watch"] in ("web", "hosted")
        if item["status"] == "web_pending":
            # Keep the last summary during the text observation cooldown.
            page = state.get("pages", {}).get(item["path"], {})
            mark = page.get("fingerprints", {}).get(item["key"])
            if mark in cache:
                current[mark] = mon.plain_text(cache[mark], 400)
            continue
        if item.get("dismissed") or item["status"] in ("missing", "unknown", "held"):
            continue
        if (web and item["status"] != "document") or (not web and item["priority"] > 1):
            continue
        url = summary_url(item, imports)
        if not url:
            continue
        mark = item["fingerprint"]
        summary = mon.plain_text(cache.get(mark), 400)
        if summary:
            current[mark] = item["exaSummary"] = summary
        else:
            if url not in grouped:
                (pages if web else repos).append(url)
            grouped[url].append(item)

    # Group shared sources before applying the repository cap. Text observations
    # and summary-only requests draw from the same per-run page allowance.
    todo = pages + repos[:max_summaries]
    while todo:
        size = min(50, max_contents - exa.contents, exa.remaining(PAGE))
        if size <= 0:
            break
        batch, todo = todo[:size], todo[size:]
        results = exa.post("contents", {"urls": batch, "summary": {"query": SUMMARY_QUERY}})
        for result in results or []:
            url = result.get("url")
            summary = mon.plain_text(result.get("summary"), 400)
            if summary and url in batch:
                for item in grouped[url]:
                    current[item["fingerprint"]] = item["exaSummary"] = summary
    state["summaries"] = current


KINDS = {"skill": "githubPath", "repository": "githubRepo",
         "project": "githubProjectOrAvailability", "availability": "githubProjectOrAvailability",
         "hosted": "hostedAndWebExa", "web": "hostedAndWebExa"}
REASONS = {"unknown": "Observation incomplete", "missing": "Source path missing",
           "project": "Project activity only", "support": "Support files changed",
           "document": "Document changed", "changed": "Tree details incomplete",
           "unchanged": "Separate notice or path signal"}
ACTIONS = {
    (kind, status, adaptation): action
    for kind in KINDS for adaptation, action in {
        "mirror": "Inspect the complete diff and license before updating the mirror.",
        "adapted": "Compare the complete source and retain reviewed local changes.",
        "hardened": "Review the complete diff and preserve local safety controls.",
        "derived": "Assess relevance to the derived skill before porting changes.",
        "unverified": "Verify provenance and license before considering adoption.",
    }.items() for status in ("document", "support")
}
for kind in KINDS:
    for adaptation in mon.ADAPTATIONS:
        for status, action in {
            "missing": "Verify the original owner and path before remapping.",
            "unknown": "Retry the observation and verify source identity. Keep the local copy.",
            "project": "Check for skill-specific changes before considering an update.",
            "changed": "Inspect the complete trees and notices manually.",
            "unchanged": "Review the notice or restored path independently.",
        }.items():
            ACTIONS[kind, status, adaptation] = action


def coverage(items, inventory):
    counts = dict.fromkeys(KINDS.values(), 0)
    seen = set()
    for item in items:
        ids = set(item["skills"])
        if seen.intersection(ids):
            raise ValueError("Skill counted twice in monitor coverage")
        seen.update(ids)
        counts[KINDS[item["watch"]]] += len(ids)
    total = inventory["catalog"]
    counts.update(nativeAas=inventory.get("native", 0), untrackedDiscovery=len(inventory["untracked"]))
    if sum(counts.values()) != total:
        raise ValueError("Catalog coverage does not balance")
    return dict(catalogTotal=total, **counts)


def triage(items):
    queue, anomalies = [], []
    for item in items:
        if item["status"] == "held" or item["priority"] >= 3 or item.get("dismissed"):
            continue
        kind, status = item["watch"], item["status"]
        source = item["path"] if kind in ("web", "hosted") else item["repo"] + "/" + item["path"]
        groups = defaultdict(list)
        for sid, info in item["skills"].items():
            groups[info["adaptation"]].append(sid)
        for adaptation, ids in sorted(groups.items()):
            entry = dict(priority=item["priority"], state="new" if item["new"] else "seen",
                         skillIds=sorted(ids), sourceKind=kind, source=source,
                         adaptationType=adaptation, status=status, reason=REASONS[status],
                         riskFlags=item["flags"], diffUrl=item.get("compareUrl"),
                         diffExcerpt=item.get("diffExcerpt", ""),
                         suggestedAction=ACTIONS[kind, status, adaptation], fingerprint=item["fingerprint"])
            if item.get("exaSummary"):
                entry["exaSummary"] = mon.plain_text(item["exaSummary"], 400)
            queue.append(entry)
            if status in ("unknown", "missing"):
                anomalies.append(dict(entry, exaCandidates=item.get("exaCandidates", [])))
    def order(row):
        return row["priority"], row["state"], row["source"], row["skillIds"]
    return sorted(queue, key=order), sorted(anomalies, key=order)


def held_rows(items):
    return [dict(priority=3, state="new" if i["new"] else "seen", status="held",
                 skillIds=sorted(i["skills"]), sourceKind=i["watch"], source=i["repo"] + "/" + i["path"],
                 riskFlags=i["flags"], diffUrl=i.get("compareUrl"), fingerprint=i["fingerprint"],
                 head=i.get("head"), observedTree=i.get("observedTree"), observedLicense=i.get("observedLicense"),
                 holdReasons=[mon.plain_text(reason, 240) for reason in i["holdReasons"]])
            for i in items if i["status"] == "held"]


def fenced(excerpt):
    text = "\n".join(clean(line) for line in excerpt.splitlines()[:20])[:1200]
    fence = "`" * max([3] + [len(run) + 1 for run in re.findall(r"`+", text)])
    return f"{fence}diff\n{text}\n{fence}"


def markdown(data, metrics, history):
    c, t = data["coverage"], data["telemetry"]
    total = c["catalogTotal"]
    header = [f'# AAS upstream monitor · {cell(data["scope"])} · {cell(data["generatedAt"])}', "",
              "## Catalog coverage · 100% of IDs by category", "",
              "Accounting includes discovery gaps. A classification does not prove a successful check.", "",
              "| Category | Skills |", "|---|---:|"]
    for key, label in (("githubPath", "GitHub skill path"), ("githubRepo", "GitHub repository"),
                       ("githubProjectOrAvailability", "GitHub project or availability"),
                       ("hostedAndWebExa", "Hosted and web"), ("nativeAas", "Native AAS"),
                       ("untrackedDiscovery", "Untracked · needs discovery"), ("catalogTotal", "Total")):
        header.append(f"| {label} | {c[key]} |")
    header += ["", f'{total - c["untrackedDiscovery"]}/{total} enrolled or native. '
               f'Pending web checks · {metrics["status"].get("web_pending", 0)}. '
               f'Held revisions · groups {len(data.get("held", []))} · skills {metrics["status"].get("held", 0)}. '
               f'GitHub runs in history · {len(history)}.', "",
               "## New skills to review now", "",
               "P0 first. Project activity and recovery candidates alone do not establish an update.", "",
               "| Priority | Skills | Finding | Action |", "|---|---|---|---|"]
    summary, details, recovery = [], [], []
    sources = defaultdict(list)
    for row in data["queue"]:
        names = cell(", ".join(row["skillIds"]))
        if row["state"] == "new":
            summary.append(f'| P{row["priority"]} | {names} | {row["reason"]} | {row["suggestedAction"]} |')
        key = row["source"] if row["sourceKind"] in ("web", "hosted") else "/".join(row["source"].split("/")[:2])
        sources[key].append(row)
    for source, rows in sources.items():
        details.append(f"### {cell(source)}")
        for row in rows:
            url = safe_link(row["diffUrl"])
            link = f" · [compare]({url})" if url else ""
            names = cell(", ".join(row["skillIds"]))
            flags = cell(", ".join(row["riskFlags"]) or "none")
            body = (f'- **P{row["priority"]} {row["state"]}** {names} · {row["adaptationType"]} · '
                    f'{row["reason"]} · {cell(row["source"])}{link} · Flags {flags}. {row["suggestedAction"]}')
            if row.get("exaSummary"):
                body += f'\n  - Untrusted external summary (Exa) · {cell(row["exaSummary"])}'
            if row["diffExcerpt"]:
                body += "\n\n" + fenced(row["diffExcerpt"]) + "\n"
            details.append(body)
    for row in data["anomalies"]:
        recovery.append(f'- {cell(", ".join(row["skillIds"]))} · {row["status"]}')
        for candidate in row["exaCandidates"]:
            url = safe_link(candidate["url"])
            if url:
                recovery.append(f'  - Unverified · [{candidate["domain"]}]({url}) · {cell(candidate["title"])}')
    footer = ["", "## Cost & Budget Telemetry", "",
              f'GitHub API calls {t["githubApiCalls"]}/{t["githubBudget"]}. '
              f'Exa · {cell(t["exaReason"])} · {t["exaRequests"]} requests · '
              f'${t["exaCostDollars"]:.4f} of ${t["exaMaxCostUsd"]:.4f} per run. '
              f'Monthly estimate ${t["exaMonthlyEstimate"]:.4f} against the $350 OSS allowance.', ""]
    lines = header[:]
    remaining = 949000 - len("\n".join(header + footer).encode())
    for title, entries, fraction in (("", summary, 0.3), ("Detailed findings", details, 0.8),
                                     ("Anomalies & Exa Recovery · unverified leads only", recovery, 1)):
        if title:
            lines.extend(["", "## " + title, ""])
        budget = int(remaining * fraction)
        for entry in entries or ["No findings."]:
            size = len(entry.encode()) + 1
            if size > budget:
                lines.append("\nShortened. See triage-queue.json for all findings.")
                break
            lines.append(entry)
            budget -= size
            remaining -= size
    return "\n".join(lines + footer)


def read(path, default):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else default


def api_key(env_file):
    key = os.getenv("EXA_API_KEY", "").strip()
    if not key and env_file and not os.getenv("CI") and not os.getenv("GITHUB_ACTIONS") and env_file.is_file():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            name, _, value = line.partition("=")
            if name.strip() == "EXA_API_KEY":
                return value.strip().strip("\"'").strip()
    return key


def parse_dollars(value):
    try:
        amount = Decimal(str(value).strip())
    except InvalidOperation as exc:
        raise argparse.ArgumentTypeError("invalid dollar amount") from exc
    if not amount.is_finite() or not 0 <= amount <= Decimal("1000000"):
        raise argparse.ArgumentTypeError("dollar amount must be finite and between 0 and 1000000")
    return amount


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report-dir", type=Path, required=True)
    parser.add_argument("--state", type=Path, required=True)
    parser.add_argument("--ledger", type=Path, default=ROOT / "data/source-credits.json")
    parser.add_argument("--max-contents", type=int, default=(os.getenv("EXA_MAX_CONTENTS") or "").strip() or "250")
    parser.add_argument("--max-search", type=int, default=(os.getenv("EXA_MAX_SEARCH") or "").strip() or "60")
    parser.add_argument("--max-summaries", type=int, default=(os.getenv("EXA_MAX_SUMMARIES") or "").strip() or "25")
    parser.add_argument("--max-cost-usd", type=parse_dollars,
                        default=(os.getenv("EXA_MAX_COST_USD") or "").strip() or "3.00")
    parser.add_argument("--force", action="store_true", help="Bypass successful page cooldowns")
    parser.add_argument("--dry-run", action="store_true", help="Write local reports without requests or state changes")
    parser.add_argument("--env-file", type=Path)
    args = parser.parse_args(argv)
    if min(args.max_contents, args.max_search, args.max_summaries) < 0:
        parser.error("Budgets must be finite and nonnegative")
    directory = args.report_dir
    report = read(directory / "report.json", None)
    inventory = read(directory / "coverage.json", {})
    history = read(directory / "history.json", [])
    metrics, items = report["metrics"], report["items"]
    ledger = read(args.ledger, {})
    counts = coverage(items, inventory)
    state = read(args.state, {})
    exa = Exa(api_key(args.env_file), args.max_cost_usd, args.dry_run)
    # A local report can be stale. Send only URLs still enrolled in the reviewed ledger.
    enrolled = []
    for item in items:
        if item["watch"] != "web":
            continue
        for sid in item["skills"]:
            row = ledger.get("imports", {}).get(sid) or {}
            tracking = row.get("monitor") or {}
            if tracking.get("watch") == "web" and tracking.get("url") == item["path"]:
                mon.validate_tracking(sid, row)
                enrolled.append(item)
                break
    monitor_web(enrolled, state, exa, args.max_contents, args.force, int(time.time()))
    recover(items, state, exa, args.max_search)
    summarize(items, ledger.get("imports", {}), state, exa, args.max_contents, args.max_summaries)
    active_urls = {i["path"] for i in enrolled}
    if isinstance(state.get("pages"), dict):
        state["pages"] = {u: v for u, v in state["pages"].items() if u in active_urls}
    active_marks = {i["fingerprint"] for i in items
                    if i["watch"] not in ("web", "hosted") and i["status"] in ("missing", "unknown")}
    if isinstance(state.get("searches"), dict):
        state["searches"] = {m: v for m, v in state["searches"].items() if m in active_marks}
    items.sort(key=lambda i: (i["priority"], not i["new"], i["repo"], i["path"]))
    metrics.update(status=dict(Counter(i["status"] for i in items for _ in i["skills"])),
                   textNotInspected=sum(len(i["skills"]) for i in items if "text not inspected" in i["flags"]),
                   attention=sum(i["priority"] == 0 for i in items),
                   newFindings=sum(i["new"] and i["priority"] < 3 and not i.get("dismissed") for i in items))
    generated = datetime.now(timezone.utc).isoformat()
    telemetry = dict(githubApiCalls=metrics["requests"], githubBudget=metrics.get("githubBudget", mon.DEFAULT_BUDGET),
                     exaEnabled=exa.enabled, exaReason=exa.reason, exaRequests=exa.calls,
                     exaCostDollars=float(exa.spent), exaMonthlyEstimate=round(float(exa.spent) * 4.33, 4),
                     exaMaxCostUsd=float(exa.limit))
    report["telemetry"] = telemetry
    queue, anomalies = triage(items)
    data = dict(generatedAt=generated, scope=metrics["scope"], coverage=counts,
                telemetry=telemetry, queue=queue, anomalies=anomalies, held=held_rows(items))
    summary = markdown(data, metrics, history)
    for name, value in (("report.json", report), ("triage-queue.json", data)):
        mon.write_atomic(directory / name, json.dumps(value, indent=2) + "\n")
    mon.write_atomic(directory / "report.md", summary)
    if not args.dry_run:
        state["history"] = (state.get("history", []) + [dict(generatedAt=generated, **telemetry)])[-16:]
        mon.write_atomic(args.state, json.dumps(state, indent=2) + "\n")
    print(json.dumps(telemetry))


if __name__ == "__main__":
    main()
