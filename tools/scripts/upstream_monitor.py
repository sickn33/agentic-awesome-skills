"""Read-only pilot for reviewed AAS upstream paths. Never download or run a checkout."""
from __future__ import annotations

import argparse
import base64
import collections
import difflib
import hashlib
import json
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

SHA = re.compile(r"[0-9a-f]{40}")
REPO = re.compile(r"[a-z0-9][a-z0-9-]*/[a-z0-9_.-]+")
FIELDS = {"repositoryId", "upstreamPath", "upstreamTree", "licensePath", "licenseHash",
          "trackingMode", "adaptationType"}
REGULAR = {"100644", "100755"}
RISK = {
    "credentials": r"\b(?:api[_ -]?key|token|password|authorization|secret|credential)s?\b",
    "cost": r"\b(?:price|free|bill(?:ed|ing)?|payment|purchase|paid|budget|charges?|costs?)\b",
    "transfer": r"\b(?:upload|telemetry|contacts?|emails?|publish|webhook|personal data)\b",
    "execution": r"\b(?:install|sudo|bash|powershell|curl|wget|npx|auto[- ]?update)\b",
    "consent": r"\b(?:consent|permission|approval|confirm|without asking)\b",
}


def validate_tracking(sid, row):
    t = row.get("monitor")
    if "monitor" not in row:
        return
    if not isinstance(t, dict) or set(t) != FIELDS:
        raise ValueError(f"{sid}: invalid monitor fields")
    if (not isinstance(row.get("source"), str) or not isinstance(row.get("upstreamCommit"), str)
            or not re.fullmatch(r"[a-z0-9-]+(?:/[a-z0-9-]+)*", sid)
            or not REPO.fullmatch(row["source"]) or row["source"].split("/")[1] in (".", "..")
            or not SHA.fullmatch(row["upstreamCommit"] or "")):
        raise ValueError(f"{sid}: invalid source or pin")
    for field in ("upstreamPath", "licensePath"):
        path = t[field]
        if (not isinstance(path, str) or not re.fullmatch(r"[a-zA-Z0-9_.-]+(?:/[a-zA-Z0-9_.-]+)*", path)
                or set(path.split("/")) & {".", ".."}):
            raise ValueError(f"{sid}: invalid {field}")
    if t["adaptationType"] not in ("mirror", "adapted", "hardened", "derived", "unverified"):
        raise ValueError(f"{sid}: invalid adaptation type")
    if t["trackingMode"] not in ("weekly", "daily"):
        raise ValueError(f"{sid}: invalid cadence")
    if t["repositoryId"] is None and t["upstreamTree"] is None and t["licenseHash"] is None:
        if t["adaptationType"] == "unverified":
            return
    if (type(t["repositoryId"]) is not int or t["repositoryId"] <= 0
            or not all(isinstance(t[k], str) and SHA.fullmatch(t[k]) for k in ("upstreamTree", "licenseHash"))):
        raise ValueError(f"{sid}: incomplete identity")


class Unavailable(Exception):
    """Only locally defined messages may reach the summary."""


class Github:
    def __init__(self, budget=600):
        self.budget = budget
        self.calls = 0

    def get(self, endpoint):
        if self.calls >= self.budget:
            raise Unavailable("request budget exhausted")
        self.calls += 1
        try:
            response = subprocess.run(
                ["gh", "api", "--hostname", "github.com", "--method", "GET", "repos/" + endpoint],
                capture_output=True, timeout=30, check=False)
        except subprocess.TimeoutExpired:
            raise Unavailable("timeout") from None
        if response.returncode:
            code = re.search(rb"HTTP (\d{3})", response.stderr)
            status = code[1].decode() if code else "error"
            if status in ("401", "403", "429"):
                self.budget = 0
            raise Unavailable("GitHub " + status)
        return json.loads(response.stdout)

    def tree(self, repo, commit):
        data = self.get(f"{repo}/git/trees/{commit}?recursive=1")
        if not isinstance(data, dict) or data.get("truncated") is not False:
            raise Unavailable("incomplete tree")
        return {entry["path"]: (entry["mode"], entry["sha"]) for entry in data["tree"]}

    def text(self, repo, oid):
        if not SHA.fullmatch(oid):
            raise Unavailable("invalid blob")
        obj = self.get(f"{repo}/git/blobs/{oid}")
        if obj["size"] > 160000 or obj["encoding"] != "base64":
            raise Unavailable("text unavailable")
        raw = base64.b64decode(obj["content"])
        if hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest() != oid:
            raise Unavailable("blob mismatch")
        return raw.decode("utf-8")


def signals(before, after):
    changes = "\n".join(line[1:] for line in difflib.unified_diff(
        before.splitlines(), after.splitlines(), n=0) if line.startswith(("+", "-")))
    labels = [tag for tag, pattern in RISK.items() if re.search(pattern, changes, re.I)]
    domains = r"https?://([a-z0-9.-]+)"
    if set(re.findall(domains, after.lower())) - set(re.findall(domains, before.lower())):
        labels.append("new domain")
    return labels


def fingerprint(*values):
    return hashlib.sha256(json.dumps(values, sort_keys=True).encode()).hexdigest()


def inspect_path(api, repo, item, current, previous):
    path, lic = item["path"], item["licensePath"]
    entry = path + "/SKILL.md"
    tree = current.get(path)
    notice = current.get(lic)
    flags = item["flags"]
    if not notice or notice[0] != "100644" or notice[1] != item["licenseHash"]:
        flags.append("license changed" if notice else "license missing")
    item["observedTree"] = tree[1] if tree else None
    item["observedLicense"] = notice[1] if notice else None
    if not tree or tree[0] != "040000" or entry not in current:
        return "missing"
    if current[entry][0] not in REGULAR:
        raise Unavailable("non-regular skill")
    if tree[1] == item["baseTree"]:
        return "unchanged"
    pin = item["pin"]
    if pin not in previous:
        previous[pin] = api.tree(repo, pin)
    old = previous[pin]
    if (old.get(path) != ("040000", item["baseTree"]) or entry not in old
            or old.get(lic, (None, None))[1] != item["licenseHash"]):
        raise Unavailable("baseline mismatch")
    files = []
    for name in sorted(old.keys() | current.keys()):
        if not name.startswith(path + "/") or old.get(name) == current.get(name):
            continue
        modes = {t[name][0] for t in (old, current) if name in t}
        if modes == {"040000"}:
            continue
        if modes - {"100644", "040000"} or Path(name).suffix.lower() in (
                ".sh", ".py", ".js", ".ts", ".cjs", ".mjs", ".rb", ".ps1", ".exe", ".bat", ".command"):
            flags.append("code or special mode")
        if re.match(r"^(license|copying|notice)", Path(name).name, re.I):
            flags.append("notice in bundle")
        files.append({"path": name, "before": old.get(name), "after": current.get(name)})
    item["files"] = files
    if not files:
        raise Unavailable("inconsistent subtree")
    if old[entry] == current[entry]:
        return "support"
    if current[entry][0] not in REGULAR or old[entry][0] not in REGULAR:
        raise Unavailable("non-regular skill")
    try:
        flags.extend(signals(api.text(repo, old[entry][1]), api.text(repo, current[entry][1])))
    except (Unavailable, ValueError, KeyError):
        flags.append("text not inspected")
    return "document"


def scan(records, api, daily=False):
    groups = collections.defaultdict(dict)
    for sid, row in sorted(records.items()):
        validate_tracking(sid, row)
        t = row.get("monitor")
        if not t or (daily and t["trackingMode"] != "daily"):
            continue
        key = (t["upstreamPath"], row["upstreamCommit"], t["licensePath"])
        group = groups[row["source"]]
        identity = (t["repositoryId"], t["upstreamTree"], t["licenseHash"])
        if key in group and group[key]["identity"] != identity:
            raise ValueError("Inconsistent source mapping")
        item = group.setdefault(key, dict(path=key[0], pin=key[1], licensePath=key[2],
                                          identity=identity, baseTree=identity[1], licenseHash=identity[2],
                                          skills={}, flags=[], files=[], status="unknown"))
        item["skills"][sid] = {"adaptation": t["adaptationType"], "changes": row["changes"]}
    if not groups:
        raise ValueError("Empty monitor scope")
    for repo, group in sorted(groups.items()):
        previous = {}
        head = None
        error = None
        try:
            info = api.get(repo)
            if info["full_name"].lower() != repo or info["private"]:
                raise Unavailable("identity changed")
            if any(item["identity"][0] != info["id"] for item in group.values()):
                raise Unavailable("identity unverified")
            head = api.get(repo + "/commits/HEAD")["sha"]
            if not SHA.fullmatch(head):
                raise Unavailable("invalid head")
            current = api.tree(repo, head)
        except Unavailable as exc:
            error = str(exc)
        except (ValueError, KeyError, TypeError):
            error = "invalid response"
        for item in group.values():
            item.update(repo=repo, head=head)
            try:
                if error:
                    raise Unavailable(error)
                item["status"] = inspect_path(api, repo, item, current, previous)
            except Unavailable as exc:
                item["flags"].append(str(exc))
            except (ValueError, TypeError, KeyError):
                item["flags"].append("invalid response")
            item["flags"] = sorted(set(item["flags"]))
            item["key"] = f'{repo}/{item["path"]}@{item["pin"]}:{item["licensePath"]}'
            item["fingerprint"] = fingerprint(item["key"], item["identity"], item.get("observedTree"),
                                              item.get("observedLicense"), item["status"], item["flags"])
            yield item


def priority(item):
    if item["status"] in ("unknown", "missing") or any(
            x.startswith(("license", "notice", "code", "text not")) for x in item["flags"]):
        return 0
    if item["flags"]:
        return 1
    return 3 if item["status"] == "unchanged" else 2


def make_report(items, state, scope, calls, now):
    counts = collections.Counter()
    seen = state.setdefault("seen", {})
    dismissed = state.get("dismissed", {})
    for item in items:
        counts[item["status"]] += len(item["skills"])
        key, mark = item["key"], item["fingerprint"]
        item["priority"] = priority(item)
        item["new"] = seen.get(key) != mark
        item["dismissed"] = dismissed.get(key) == mark and item["priority"] > 0
        seen[key] = mark
    items.sort(key=lambda i: (i["priority"], not i["new"], i["repo"], i["path"]))
    metrics = dict(time=now, scope=scope, requests=calls, skills=sum(counts.values()),
                   attention=sum(i["priority"] == 0 for i in items),
                   repositories=len({i["repo"] for i in items}), paths=len(items),
                   status=dict(counts), newFindings=sum(i["new"] and i["priority"] < 3
                                                       and not i["dismissed"] for i in items))
    state["history"] = (state.get("history", []) + [metrics])[-64:]
    return {"metrics": metrics, "items": items}


def markdown(report):
    m = report["metrics"]
    counts = m["status"]
    lines = [f'# AAS upstream monitor · {m["scope"]}', '',
             f'{m["time"]} · {m["skills"]} skills · {m["repositories"]} repositories · '
             f'{m["paths"]} source groups · {m["requests"]} requests', '',
             '| Skill directory | Skills |', '|---|---:|']
    for code, label in (("unknown", "Not verified"), ("missing", "Path missing"),
                        ("document", "SKILL.md changed"), ("support", "Support files only"),
                        ("unchanged", "Same tree")):
        lines.append(f'| {label} | {counts.get(code, 0)} |')
    lines += ['', f'**{m["newFindings"]} new or changed findings** since the previous observation.',
              'License changes are checked separately, including on unchanged trees. '
              'Signals cover names, modes and selected SKILL.md text changes. '
              'They do not certify safety, license compatibility or review.', '']
    groups = {}
    for i in report["items"]:
        if i["priority"] < 3:
            groups.setdefault(i["repo"], []).append(i)
    for repo, items in groups.items():
        lines.append(f'### {repo}')
        for i in items:
            url = f'https://github.com/{repo}'
            path = quote(i["path"])
            links = f'[base]({url}/tree/{i["pin"]}/{path})'
            if i["head"]:
                links += f' · [observed]({url}/tree/{i["head"]}/{path})'
                if i["flags"] and any(f.startswith("license") for f in i["flags"]):
                    links += f' · [license]({url}/blob/{i["head"]}/{quote(i["licensePath"])})'
            tag = 'dismissed' if i["dismissed"] else ('new' if i["new"] else 'seen')
            names = ", ".join(f'`{sid}`' for sid in i["skills"])
            labels = ', '.join([i["status"], *i["flags"]])
            count = "file comparison unavailable" if i["status"] in ("missing", "unknown") else f'{len(i["files"])} file changes'
            lines.append(f'- **{tag}** {names} — {labels} · {count} · {links}')
        lines.append('')
    return "\n".join(lines) + "\n"


def write_atomic(path, text):
    import tempfile
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as f:
        f.write(text)
    Path(f.name).replace(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scope", choices=["daily", "weekly"], default="weekly")
    parser.add_argument("--output", type=Path, required=True, help="Local report directory")
    parser.add_argument("--state", type=Path, required=True, help="Local observation history")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[2]
    ledger = json.loads((root / "data/source-credits.json").read_text(encoding="utf-8"))
    state = json.loads(args.state.read_text()) if args.state.exists() else {}
    api = Github()
    items = list(scan(ledger["imports"], api, args.scope == "daily"))
    report = make_report(items, state, args.scope, api.calls, datetime.now(timezone.utc).isoformat())
    summary = markdown(report)
    write_atomic(args.output / "history.json", json.dumps(state["history"], indent=2) + "\n")
    write_atomic(args.output / "report.json", json.dumps(report, indent=2) + "\n")
    write_atomic(args.output / "report.md", summary)
    write_atomic(args.state, json.dumps(state, indent=2) + "\n")
    print(json.dumps(report["metrics"]))
    if any("request budget exhausted" in i["flags"] or
           set(i["flags"]) & {"GitHub 401", "GitHub 403", "GitHub 429"} for i in items) or all(
            i["status"] == "unknown" for i in items):
        sys.exit("Incomplete coverage. See report.")


if __name__ == "__main__":
    main()
