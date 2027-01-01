"""Read-only monitoring of AAS upstream paths. Never download or run a checkout."""
from __future__ import annotations

import argparse
import collections
import difflib
import hashlib
import json
import os
import re
import subprocess
import sys
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.parse import quote, urlsplit

DEFAULT_BUDGET = 1400
ADAPTATIONS = ("mirror", "adapted", "hardened", "derived", "unverified")
SKILL_ID = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*(?:/[a-z0-9]+(?:-[a-z0-9]+)*)*")
DIGEST = re.compile(r"[a-f0-9]{64}")
SHA = re.compile(r"[0-9a-f]{40}")
REPO = re.compile(r"[a-z0-9][a-z0-9-]*/[a-z0-9_.-]+")
FIELDS = {"repositoryId", "upstreamPath", "upstreamTree", "licensePath", "licenseHash",
          "trackingMode", "adaptationType"}
REJECTED_OIDS = {"rejectedCommit", "rejectedTree", "rejectedLicenseHash"}
PUBLISHERS = {"https://docs.dbos.dev/": "dbos-inc/agent-skills",
              "https://docs.convex.dev": "get-convex/agent-skills",
              "AppDeploy (MIT)": "appdeploy-ai/skills"}
HOSTED = {"taasky": "https://docs.taasky.ai/.well-known/agent-skills/default/skill.md"}
REGULAR = {"100644", "100755"}
RISK = {
    "credentials": r"\b(?:api[_ -]?key|token|password|authorization|secret|credential)s?\b",
    "cost": r"\b(?:price|free|bill(?:ed|ing)?|payment|purchase|paid|budget|charges?|costs?)\b",
    "transfer": r"\b(?:upload|telemetry|contacts?|emails?|publish|webhook|personal data)\b",
    "execution": r"\b(?:install|sudo|bash|powershell|curl|wget|npx|auto[- ]?update)\b",
    "consent": r"\b(?:consent|permission|approval|confirm|without asking)\b",
}


def public_url(url):
    # Validate syntax only. Never resolve a ledger or search result host locally.
    if (not isinstance(url, str) or len(url) > 512 or not url.startswith("https://")
            or not url.isascii() or re.search(r'[\s\x00-\x1f\x7f\\<>"\x60]', url)
            or re.search(r"%(?![0-9a-fA-F]{2})", url)):
        return False
    try:
        parts = urlsplit(url)
        host = parts.hostname or ""
        if parts.port == 0 or parts.netloc.endswith(":") or "@" in parts.netloc:
            return False
    except ValueError:
        return False
    # DNS labels and an alphabetic TLD exclude numeric and hex IP spellings.
    labels = host.split(".")
    return (len(host) <= 253 and len(labels) >= 2
            and not host.endswith((".localhost", ".local", ".internal", ".localdomain", ".home.arpa"))
            and bool(re.fullmatch(r"[a-z]{2,63}|xn--[a-z0-9-]+", labels[-1]))
            and all(re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", label)
                    for label in labels))


def validate_non_upstream(non_upstream, imports):
    if not isinstance(non_upstream, dict):
        raise ValueError("Invalid nonUpstream map")
    for sid, row in non_upstream.items():
        # One grandfathered catalog ID predates the hyphen naming convention.
        if not isinstance(sid, str) or (not SKILL_ID.fullmatch(sid) and sid != "android_ui_verification"):
            raise ValueError("Invalid nonUpstream skill ID")
        if imports.get(sid, {}).get("monitor") is not None:
            raise ValueError(f"{sid}: already monitored")
        if (not isinstance(row, dict) or set(row) - {"kind", "metadataHash", "reason"}
                or row.get("kind") not in ("self", "personal", "original", "alias", "no-upstream")
                or not isinstance(row.get("metadataHash"), str) or not DIGEST.fullmatch(row["metadataHash"])):
            raise ValueError(f"{sid}: invalid nonUpstream classification")
        if "reason" in row:
            reason = row["reason"]
            if not isinstance(reason, str) or not reason.strip() or len(reason) > 240 or not reason.isprintable():
                raise ValueError(f"{sid}: invalid reason")


def plain_text(value, limit):
    if not isinstance(value, str):
        return ""
    return " ".join("".join(c if c.isprintable() else " " for c in value).split())[:limit]


def validate_tracking(sid, row):
    t = row.get("monitor")
    if "monitor" not in row:
        return
    if isinstance(t, dict) and t.get("watch") == "hosted":
        if (set(t) != {"watch", "sha256", "trackingMode"} or sid not in HOSTED
                or row["source"] != HOSTED[sid] or t["trackingMode"] != "weekly"
                or not isinstance(t["sha256"], str) or not re.fullmatch("[0-9a-f]{64}", t["sha256"])):
            raise ValueError(f"{sid}: invalid hosted document")
        return
    if not isinstance(t, dict):
        raise ValueError(f"{sid}: invalid monitor fields")
    if ("metadataHash" in t or "evidence" in t) and (t.get("evidence") not in ("import-history", "attribution",
            "author-repository", "content-match") or not isinstance(t.get("metadataHash"), str)
            or not DIGEST.fullmatch(t["metadataHash"])):
        raise ValueError(f"{sid}: invalid provenance")
    if t.get("watch") == "web":
        required = {"watch", "url", "trackingMode", "adaptationType"}
        digest = t.get("contentHash")
        if (not isinstance(sid, str) or not SKILL_ID.fullmatch(sid)
                or not isinstance(row.get("source"), str) or not row["source"].strip()
                or not required <= set(t) <= required | {"contentHash", "evidence", "metadataHash"}
                or not public_url(t["url"]) or t["trackingMode"] != "weekly"
                or t["adaptationType"] not in ADAPTATIONS
                or (digest is not None and (not isinstance(digest, str) or not DIGEST.fullmatch(digest)))):
            raise ValueError(f"{sid}: invalid web document")
        return
    optional = {"observedFrom", "canonicalRepo", "entry", "watch", "evidence", "metadataHash",
                "formerPath", "formerCommit", "followPath", "holdReason", "rejectedAt"} | REJECTED_OIDS
    if not FIELDS <= set(t) <= FIELDS | optional:
        raise ValueError(f"{sid}: invalid monitor fields")
    for field in REJECTED_OIDS.intersection(t):
        if not isinstance(t[field], str) or not SHA.fullmatch(t[field]):
            raise ValueError(f"{sid}: invalid {field}")
    if "holdReason" in t or "rejectedAt" in t or REJECTED_OIDS.intersection(t):
        reason = t.get("holdReason")
        if not plain_text(reason, 240) or len(reason) > 240:
            raise ValueError(f"{sid}: invalid holdReason")
    if "rejectedAt" in t:
        day = t["rejectedAt"]
        if not isinstance(day, str) or date.fromisoformat(day).isoformat() != day:
            raise ValueError(f"{sid}: invalid rejectedAt")
    if not re.fullmatch(r"[a-z0-9-]+(?:/[a-z0-9-]+)*", sid):
        raise ValueError("Invalid skill path")
    if not isinstance(row.get("source"), str):
        raise ValueError(f"{sid}: invalid source")
    source = PUBLISHERS.get(row["source"], row["source"])
    for repo in (source, t.get("canonicalRepo", row["source"])):
        if not isinstance(repo, str) or len(repo) > 140 or not REPO.fullmatch(repo) or repo.split("/")[1] in (".", ".."):
            raise ValueError(f"{sid}: invalid repository")
    watch = t.get("watch", "skill")
    if watch not in ("skill", "repository", "project", "availability"):
        raise ValueError(f"{sid}: invalid watch")
    if watch != "skill" and ("holdReason" in t or "rejectedAt" in t or REJECTED_OIDS.intersection(t)):
        raise ValueError(f"{sid}: revision holds require watch=skill")
    if t.get("entry", "SKILL.md") not in ("SKILL.md", "skill.yaml"):
        raise ValueError(f"{sid}: invalid entry")
    paths = ["upstreamPath", "licensePath"]
    if "followPath" in t:
        if watch != "skill" or t["upstreamPath"] == ".":
            raise ValueError(f"{sid}: invalid path move")
        paths.append("followPath")
    if "formerPath" in t or "formerCommit" in t:
        if (watch != "repository" or not isinstance(t.get("formerCommit"), str)
                or not SHA.fullmatch(t["formerCommit"]) or "formerPath" not in t):
            raise ValueError(f"{sid}: invalid historical path")
        paths.append("formerPath")
    for field in paths:
        path = t[field]
        if field == "upstreamPath" and path == ".":
            continue
        if (not isinstance(path, str) or len(path) > 1024 or not re.fullmatch(r"[a-zA-Z0-9_.-]+(?:/[a-zA-Z0-9_.-]+)*", path)
                or set(path.split("/")) & {".", ".."}):
            raise ValueError(f"{sid}: invalid {field}")
    if watch in ("availability", "repository") and t["upstreamPath"] != ".":
        raise ValueError(f"{sid}: expected repository root")
    pin = t.get("observedFrom", row.get("upstreamCommit"))
    if (pin is not None or watch != "availability") and (not isinstance(pin, str) or not SHA.fullmatch(pin)):
        raise ValueError(f"{sid}: invalid baseline")
    if t["adaptationType"] not in ADAPTATIONS:
        raise ValueError(f"{sid}: invalid adaptation type")
    if t["trackingMode"] != "weekly":
        raise ValueError(f"{sid}: invalid cadence")
    if t["repositoryId"] is None and t["upstreamTree"] is None and t["licenseHash"] is None:
        if t["adaptationType"] == "unverified" and watch in ("skill", "availability"):
            return
    if watch == "availability":
        raise ValueError(f"{sid}: unexpected identity")
    if (type(t["repositoryId"]) is not int or t["repositoryId"] <= 0
            or not isinstance(t["upstreamTree"], str) or not SHA.fullmatch(t["upstreamTree"])
            or (t["licenseHash"] is not None and
                (not isinstance(t["licenseHash"], str) or not SHA.fullmatch(t["licenseHash"])))):
        raise ValueError(f"{sid}: incomplete identity")


class Unavailable(Exception):
    """Only locally defined messages may reach the summary."""


class Github:
    def __init__(self, budget=DEFAULT_BUDGET):
        self.budget = budget
        self.calls = 0

    def request(self, *args):
        if self.calls >= self.budget:
            raise Unavailable("request budget exhausted")
        self.calls += 1
        try:
            response = subprocess.run(
                ["gh", "api", "--hostname", "github.com", *args],
                capture_output=True, timeout=30, check=False)
        except subprocess.TimeoutExpired:
            raise Unavailable("timeout") from None
        if args[0] == "graphql" and response.stdout:
            payload = json.loads(response.stdout)
            if not isinstance(payload, dict) or not isinstance(payload.get("errors", []), list):
                raise Unavailable("invalid response")
            errors = payload.get("errors", [])
            if not all(isinstance(e, dict) for e in errors):
                raise Unavailable("invalid response")
            if any(e.get("type") == "RATE_LIMITED" for e in errors):
                self.budget = 0
                raise Unavailable("GitHub 429")
            if all(e.get("type") == "NOT_FOUND" for e in errors) and isinstance(payload.get("data"), dict) and payload["data"]:
                return payload["data"]
            if errors or not response.returncode:
                raise Unavailable("incomplete GitHub query")
        if response.returncode:
            code = re.search(rb"HTTP (\d{3})", response.stderr)
            status = code[1].decode() if code else "error"
            if status in ("401", "403", "429"):
                self.budget = 0
            raise Unavailable("GitHub " + status)
        return json.loads(response.stdout)

    def hosted(self, sid):
        if self.calls >= self.budget:
            raise Unavailable("request budget exhausted")
        self.calls += 1
        try:
            # Fixed public URL only, no redirects, config files, tokens or proxy environment.
            result = subprocess.run(
                ["curl", "-q", "--proto", "=https", "--silent", "--fail", "--max-time", "15",
                 "--max-filesize", "160000", "--write-out", "%{http_code}", HOSTED[sid]],
                env={"PATH": "/usr/bin:/bin"}, capture_output=True, timeout=20, check=False)
        except (OSError, subprocess.TimeoutExpired):
            raise Unavailable("document unavailable") from None
        raw = result.stdout[:-3]
        if (result.returncode or result.stdout[-3:] != b"200" or not raw.startswith(b"---")
                or not re.search(rb"(?m)^name: taasky\s*$", raw)):
            raise Unavailable("document unavailable")
        return hashlib.sha256(raw).hexdigest()

    def get(self, endpoint):
        return self.request("--method", "GET", "repos/" + endpoint)

    def query(self, fields):
        return self.request("graphql", "-f", "query=query {" + " ".join(fields) + "}")

    def snapshots(self, groups):
        # Resolve immutable commits first. All subsequent reads use the exact SHA.
        heads, errors, objects = {}, {}, collections.defaultdict(dict)
        repos = sorted(groups)
        for start in range(0, len(repos), 20):
            chunk = repos[start:start + 20]
            try:
                data = self.query([
                    'r%d:repository(owner:"%s",name:"%s"){databaseId nameWithOwner isPrivate '
                    'defaultBranchRef{target{oid}}}' % (i, *r.split("/")) for i, r in enumerate(chunk)])
            except (Unavailable, ValueError, TypeError, KeyError) as exc:
                for repo in chunk:
                    errors[repo] = str(exc) if isinstance(exc, Unavailable) else "invalid response"
                continue
            for i, repo in enumerate(chunk):
                try:
                    info = data["r" + str(i)]
                    if not info or info["isPrivate"] or info["nameWithOwner"].lower() != repo:
                        raise Unavailable("repository unavailable or renamed")
                    if any(item["identity"][0] != info["databaseId"] or not item["identity"][0]
                           for item in groups[repo].values()):
                        raise Unavailable("identity unverified")
                    head = info["defaultBranchRef"]["target"]["oid"]
                    if not SHA.fullmatch(head):
                        raise Unavailable("invalid head")
                    heads[repo] = head
                except (Unavailable, TypeError, AttributeError, KeyError) as exc:
                    errors[repo] = str(exc) if isinstance(exc, Unavailable) else "invalid response"

        paths = sorted({(r, item[k]) for r in heads for item in groups[r].values()
                        for k in ("path", "licensePath")} |
                       {(r, skill["formerPath"]) for r in heads for item in groups[r].values()
                        for skill in item["skills"].values() if "formerPath" in skill})
        for start in range(0, len(paths), 64):
            chunk = paths[start:start + 64]
            by_repo = collections.defaultdict(list)
            for i, (r, path) in enumerate(chunk):
                expr = heads[r] + ":" + ("" if path == "." else path)
                by_repo[r].append(f'p{i}:object(expression:{json.dumps(expr)}){{oid __typename}}')
            try:
                data = self.query(['r%d:repository(owner:"%s",name:"%s"){%s}' %
                                   (i, *r.split("/"), " ".join(fields))
                                   for i, (r, fields) in enumerate(by_repo.items())])
                for i, r in enumerate(by_repo):
                    result = data["r" + str(i)]
                    if not result:
                        errors[r] = "repository unavailable"
                        continue
                    for j, (repo, path) in enumerate(chunk):
                        if repo != r:
                            continue
                        obj = result["p" + str(j)]
                        if obj is not None:
                            if not SHA.fullmatch(obj["oid"]):
                                raise Unavailable("invalid object")
                            objects[r][path] = (obj["__typename"], obj["oid"])
            except (Unavailable, ValueError, TypeError, KeyError) as exc:
                for r in by_repo:
                    errors[r] = str(exc) if isinstance(exc, Unavailable) else "invalid response"
        return heads, errors, objects

    def tree(self, repo, commit, *, root=False):
        # The trees endpoint can echo a commit ID when queried by commit.
        # Resolve the actual root tree before comparing a root-level bundle.
        oid = commit
        if root:
            oid = self.get(f"{repo}/git/commits/{commit}")["tree"]["sha"]
            if not SHA.fullmatch(oid):
                raise Unavailable("invalid root tree")
        data = self.get(f"{repo}/git/trees/{oid}?recursive=1")
        if not isinstance(data, dict) or data.get("truncated") is not False:
            raise Unavailable("incomplete tree")
        return {".": ("040000", oid),
                **{entry["path"]: (entry["mode"], entry["sha"]) for entry in data["tree"]}}

    def documents(self, keys):
        fields = []
        for i, (repo, oid) in enumerate(keys):
            if not SHA.fullmatch(oid):
                raise Unavailable("invalid blob")
            fields.append('r%d:repository(owner:"%s",name:"%s"){object(oid:"%s"){'
                          '... on Blob{byteSize isTruncated text}}}' % (i, *repo.split("/"), oid))
        data = self.query(fields)
        verified = {}
        for i, key in enumerate(keys):
            obj = (data.get(f"r{i}") or {}).get("object")
            if not obj or obj["isTruncated"] or obj["byteSize"] > 160000 or not isinstance(obj["text"], str):
                continue
            raw = obj["text"].encode()
            if hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest() == key[1]:
                verified[key] = obj["text"]
        return verified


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


def add_compare_url(item):
    repo, pin, head = item["repo"], item.get("pin"), item.get("head")
    if (pin and head and pin != head and REPO.fullmatch(repo)
            and SHA.fullmatch(pin) and SHA.fullmatch(head)):
        item["compareUrl"] = f"https://github.com/{repo}/compare/{pin}...{head}"


def inspect_path(api, repo, item, current, previous):
    path, lic = item["path"], item["licensePath"]
    prefix = "" if path == "." else path + "/"
    entry = prefix + item["entry"]
    tree = current.get(path)
    notice = current.get(lic)
    flags = item["flags"]
    if (notice and notice[0] not in REGULAR) or (notice[1] if notice else None) != item["licenseHash"]:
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
        previous[pin] = api.tree(repo, pin, root=item["root"])
    old = previous[pin]
    base = item["basePath"]
    if (old.get(base) != ("040000", item["baseTree"])
            or old.get(item["baseLicensePath"], (None, None))[1] != item["licenseHash"]):
        raise Unavailable("baseline mismatch")
    if base != path:
        old = {path + name[len(base):]: value for name, value in old.items()
               if name.startswith(base + "/")}
    if entry not in old:
        raise Unavailable("missing baseline document")
    files = []
    for name in sorted(old.keys() | current.keys()):
        if name == "." or not name.startswith(prefix) or old.get(name) == current.get(name):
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
    item["documents"] = [(repo, old[entry][1]), (repo, current[entry][1])]
    return "document"


def compare_trees(records, api):
    hosted = {}
    web = {}
    groups = collections.defaultdict(dict)
    for sid, row in sorted(records.items()):
        validate_tracking(sid, row)
        t = row.get("monitor")
        if not t:
            continue
        if t.get("watch") == "web":
            web[sid] = row
            continue
        if t.get("watch") == "hosted":
            hosted[sid] = row
            continue
        path = t.get("followPath", t["upstreamPath"])
        notice = t["licensePath"]
        if "followPath" in t and notice.startswith(t["upstreamPath"] + "/"):
            notice = path + notice[len(t["upstreamPath"]):]
        key = (path, t.get("observedFrom", row["upstreamCommit"]), notice,
               t.get("watch", "skill") if t["repositoryId"] else "availability", t.get("entry", "SKILL.md"),
               t["upstreamPath"], t["licensePath"])
        group = groups[t.get("canonicalRepo", row["source"])]
        identity = (t["repositoryId"], t["upstreamTree"], t["licenseHash"])
        if key in group and group[key]["identity"] != identity:
            raise ValueError("Inconsistent source mapping")
        item = group.setdefault(key, dict(path=key[0], pin=key[1], licensePath=key[2],
                                          watch=key[3], entry=key[4], identity=identity,
                                          basePath=key[5], baseLicensePath=key[6],
                                          baseTree=identity[1], licenseHash=identity[2],
                                          skills={}, flags=[], files=[], status="unknown"))
        item["skills"][sid] = {"adaptation": t["adaptationType"], "changes": row["changes"],
                               "adopted": row["upstreamCommit"], "observationOnly": "observedFrom" in t}
        if "formerPath" in t:
            item["skills"][sid].update(formerPath=t["formerPath"], formerCommit=t["formerCommit"])
    for sid, row in web.items():
        t = row["monitor"]
        url, base = t["url"], t.get("contentHash")
        yield dict(key=f"web:{sid}:{url}", repo="Web documents", watch="web", path=url,
                   pin=None, head=None, status="web_pending", flags=[], files=[], baseDigest=base,
                   observedDigest=None, fingerprint=fingerprint(url, base, "web_pending"),
                   skills={sid: dict(adaptation=t["adaptationType"], changes=row["changes"],
                                     adopted=row.get("upstreamCommit"), observationOnly=base is None)})
    if not groups and not hosted and not web:
        raise ValueError("Empty monitor scope")
    for sid, row in hosted.items():
        key = HOSTED[sid]
        base = row["monitor"]["sha256"]
        try:
            digest = api.hosted(sid)
            status, flags = ("unchanged" if digest == base else "document"), []
        except Unavailable as exc:
            status, flags, digest = "unknown", [str(exc)], None
        yield dict(key=key, repo="Hosted documents", watch="hosted", path=key, pin=None,
                   head=None, status=status, flags=flags, files=[], baseDigest=base,
                   observedDigest=digest, fingerprint=fingerprint(key, base, digest, status),
                   skills={sid: dict(adaptation="unverified", changes=row["changes"],
                                     adopted=None, observationOnly=True)})
    if not groups:
        return
    heads, errors, objects = api.snapshots(groups)
    for repo, group in sorted(groups.items()):
        previous = {}
        root = any(i["path"] == "." and i["watch"] == "skill" for i in group.values())
        head = heads.get(repo)
        current = None
        for item in group.values():
            item.update(repo=repo, head=head, root=root)
            add_compare_url(item)
            try:
                if repo in errors:
                    raise Unavailable(errors[repo])
                obj = objects[repo].get(item["path"])
                notice = objects[repo].get(item["licensePath"])
                tree = obj[1] if obj and obj[0] == "Tree" else None
                license_oid = notice[1] if notice else None
                item.update(observedTree=tree, observedLicense=license_oid)
                if license_oid != item["licenseHash"] or (notice and notice[0] != "Blob"):
                    item["flags"].append("license changed" if notice else "license missing")
                restored = [sid for sid, skill in item["skills"].items()
                            if skill.get("formerPath") in objects[repo]]
                if restored:
                    item["restored"] = restored
                    item["flags"].append("former path present")
                if not tree:
                    item["status"] = "missing"
                elif tree == item["baseTree"]:
                    item["status"] = "unchanged"
                elif item["watch"] != "skill":
                    item["status"] = "project"
                else:
                    item["status"] = "changed"
                    if current is None:
                        current = api.tree(repo, head, root=root)
                    item["status"] = inspect_path(api, repo, item, current, previous)
            except Unavailable as exc:
                item["flags"].append(str(exc))
            except (ValueError, TypeError, KeyError):
                item["flags"].append("invalid response")
            del item["root"]
            item["key"] = f'{repo}/{item["path"]}@{item["pin"]}:{item["licensePath"]}'
            if item["basePath"] != item["path"]:
                item["key"] += ":" + item["basePath"]
            if item["watch"] != "skill":
                item["key"] += ":" + item["watch"]
            yield item


def apply_hold(item, records):
    # Never suppress missing sources, failed comparisons or restored paths.
    if (item["watch"] != "skill" or item["status"] not in ("document", "support", "unchanged")
            or not item.get("observedTree") or "observedLicense" not in item or item.get("restored")):
        return
    tracking = [records[sid]["monitor"] for sid in item["skills"]]
    if not all(t.get("rejectedTree") or t.get("rejectedCommit") for t in tracking):
        return
    for t in tracking:
        if "rejectedTree" in t:
            same = item["observedTree"] == t["rejectedTree"]
            license_oid = t.get("rejectedLicenseHash")
        else:
            same = item["head"] == t["rejectedCommit"]
            license_oid = t.get("rejectedLicenseHash", t["licenseHash"])
        if not same or item["observedLicense"] != license_oid:
            # Even a rollback to the original baseline needs a visible review.
            item["flags"].append("rejected revision changed")
            return
    item.update(status="held", priority=3,
                holdReasons=sorted({plain_text(t["holdReason"], 240) for t in tracking}))


def scan(records, api):
    items = list(compare_trees(records, api))
    for item in items:
        apply_hold(item, records)
        if item["status"] == "held":
            item.pop("documents", None)
    # Finish all tree comparisons before spending requests on optional text signals.
    changed = [item for item in items if "documents" in item]
    for start in range(0, len(changed), 8):
        batch = changed[start:start + 8]
        keys = sorted({key for item in batch for key in item["documents"]})
        try:
            texts = api.documents(keys)
        except (Unavailable, ValueError, TypeError, KeyError, AttributeError):
            texts = {}
        for item in batch:
            before, after = item.pop("documents")
            if before in texts and after in texts:
                item["flags"].extend(signals(texts[before], texts[after]))
            else:
                item["flags"].append("text not inspected")
    for item in items:
        item["flags"] = sorted(set(item["flags"]))
        if item["watch"] not in ("hosted", "web"):
            commit_only = any("rejectedCommit" in records[sid]["monitor"]
                              and "rejectedTree" not in records[sid]["monitor"] for sid in item["skills"])
            item["fingerprint"] = fingerprint(
                item["key"], item["identity"], item.get("observedTree"), item.get("observedLicense"),
                item["status"], item["flags"], *([item["restored"]] if item.get("restored") else []),
                *([item["head"]] if commit_only else []))
        yield item


AVAILABILITY_UNAVAILABLE = (["repository unavailable or renamed"], ["repository unavailable"])


def priority(item):
    if item["status"] in ("held", "web_pending", "baseline", "noise_filtered"):
        return 3
    if (item.get("watch") == "availability" and item["status"] == "unknown"
            and not item.get("restored")
            and item.get("flags") in AVAILABILITY_UNAVAILABLE):
        return 3
    if item.get("restored") or item["status"] in ("unknown", "missing", "changed") or any(
            x.startswith(("license", "notice", "code", "text not")) for x in item["flags"]):
        return 0
    if item["flags"]:
        return 1
    return 3 if item["status"] == "unchanged" else 2


def make_report(items, state, scope, calls, now, github_budget=DEFAULT_BUDGET):
    counts = collections.Counter()
    seen = state.setdefault("seen", {})
    dismissed = state.get("dismissed", {})
    for item in items:
        counts[item["status"]] += len(item["skills"])
        key, mark = item["key"], item["fingerprint"]
        item["priority"] = priority(item)
        item["new"] = seen.get(key) != mark
        if item["status"] == "held":
            dismissed.pop(key, None)
        item["dismissed"] = dismissed.get(key) == mark and item["priority"] > 0
        seen[key] = mark
    items.sort(key=lambda i: (i["priority"], not i["new"], i["repo"], i["path"]))
    metrics = dict(time=now, scope=scope, requests=calls, githubBudget=github_budget, skills=sum(counts.values()),
                   attention=sum(i["priority"] == 0 for i in items),
                   repositories=len({i["repo"] for i in items if i["watch"] not in ("hosted", "web")}), paths=len(items),
                   status=dict(counts), newFindings=sum(i["new"] and i["priority"] < 3
                                                       and not i["dismissed"] for i in items))
    metrics["coverage"] = dict(collections.Counter(
        "observed" if skill["observationOnly"] else "pinned" if skill["adopted"] else "unverified"
        for item in items if item["watch"] in ("skill", "hosted", "web") for skill in item["skills"].values()))
    metrics["textNotInspected"] = sum(len(i["skills"]) for i in items if "text not inspected" in i["flags"])
    metrics["scopeByKind"] = dict(collections.Counter(
        item["watch"] for item in items for _ in item["skills"]))
    state["history"] = (state.get("history", []) + [metrics])[-64:]
    return {"metrics": metrics, "items": items}


def markdown(report):
    m = report["metrics"]
    counts = m["status"]
    lines = [f'# AAS upstream monitor · {m["scope"]}', '',
             f'{m["time"]} · {m["skills"]} skills · {m["repositories"]} repositories · '
             f'{m["paths"]} source groups · {m["requests"]} requests', '',
             f'{m["coverage"].get("pinned", 0)} pinned skill mappings · '
             f'{m["coverage"].get("observed", 0)} observed from first snapshot · '
             f'{m["skills"] - sum(m["coverage"].values())} indirect or unavailable sources. '
             'Project activity alone cannot establish a skill update.', '',
             '| Source comparison | Skills |', '|---|---:|']
    for code, label in (("unknown", "Not verified"), ("missing", "Path missing"),
                        ("changed", "Tree changed, details incomplete"), ("project", "Project activity only"),
                        ("document", "Skill document changed"), ("support", "Support files only"),
                        ("web_pending", "Awaiting web check"), ("unchanged", "Same tree"),
                        ("held", "Held revisions")):
        lines.append(f'| {label} | {counts.get(code, 0)} |')
    lines += ['', f'**{m["newFindings"]} new or changed findings** since the previous observation.',
              'Tracked notices are checked separately, including on unchanged trees. '
              'Signals cover names, modes and selected document text changes. '
              'They do not certify safety, license compatibility or review.', '']
    groups = {}
    for i in report["items"]:
        if i["priority"] < 3:
            groups.setdefault(i["repo"], []).append(i)
    for repo, items in groups.items():
        lines.append(f'### {repo}')
        for i in items:
            url = f'https://github.com/{repo}'
            path = "" if i["path"] == "." else quote(i["path"])
            base_path = quote(i.get("basePath", path)) if path else ""
            links = f'[base]({url}/tree/{i["pin"]}/{base_path})' if i["pin"] else f'[repository]({url})'
            if i["watch"] == "hosted":
                links = f'[document]({i["path"]})'
            if i["head"]:
                links += f' · [observed]({url}/tree/{i["head"]}/{path})'
                if i["flags"] and any(f.startswith("license") for f in i["flags"]):
                    links += f' · [license]({url}/blob/{i["head"]}/{quote(i["licensePath"])})'
            if i.get("compareUrl"):
                links += f' · [compare]({i["compareUrl"]})'
            tag = 'dismissed' if i["dismissed"] else ('new' if i["new"] else 'seen')
            names = ", ".join(f'`{sid}`' for sid in i["skills"])
            labels = ', '.join([i["watch"], i["status"], *i["flags"]])
            count = "file comparison unavailable" if i["status"] in ("missing", "unknown", "project", "changed") else f'{len(i["files"])} file changes'
            if i["watch"] == "hosted":
                count = "digest only"
            lines.append(f'- **{tag}** {names} — {labels} · {count} · {links}')
        lines.append('')
    return "\n".join(lines) + "\n"


def write_atomic(path, text):
    import tempfile
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as f:
        f.write(text)
    Path(f.name).replace(path)


def inventory(records, root, non_upstream=None):
    # The Actions checkout is sparse. Inspect tracked paths without reading skill bodies.
    raw = subprocess.check_output(["git", "ls-tree", "-r", "--name-only", "-z", "HEAD", "--", "skills/"],
                                  cwd=root, timeout=60)
    live = {name[7:-9] for name in raw.decode().split("\0") if name.endswith("/SKILL.md")}
    if not live:
        raise ValueError("Empty catalog")
    enrolled = {sid for sid in live if records.get(sid, {}).get("monitor")}
    result: dict[str, object] = dict(catalog=len(live), enrolled=len(enrolled),
                                     untracked=sorted(live - enrolled), retired=sorted(records.keys() - live))
    if non_upstream is not None:
        native = live.intersection(non_upstream)
        result.update(native=len(native), accounted=len(enrolled | native),
                      untracked=sorted(live - enrolled - native),
                      retiredNonUpstream=sorted(non_upstream.keys() - live),
                      nativeByKind=dict(collections.Counter(non_upstream[k]["kind"] for k in sorted(native))))
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scope", choices=["weekly"], default="weekly")
    parser.add_argument("--output", type=Path, required=True, help="Local report directory")
    parser.add_argument("--state", type=Path, required=True, help="Local observation history")
    parser.add_argument("--github-budget", type=int, default=os.getenv("GITHUB_MONITOR_BUDGET") or str(DEFAULT_BUDGET))
    args = parser.parse_args()
    if args.github_budget < 0:
        parser.error("--github-budget must be nonnegative")
    root = Path(__file__).resolve().parents[2]
    ledger = json.loads((root / "data/source-credits.json").read_text(encoding="utf-8"))
    state = json.loads(args.state.read_text()) if args.state.exists() else {}
    native = ledger.get("nonUpstream", {})
    validate_non_upstream(native, ledger["imports"])
    coverage = inventory(ledger["imports"], root, native)
    active = {sid: row for sid, row in ledger["imports"].items() if sid not in coverage["retired"]}
    api = Github(args.github_budget)
    items = list(scan(active, api))
    report = make_report(items, state, args.scope, api.calls, datetime.now(timezone.utc).isoformat(), args.github_budget)
    summary = markdown(report)
    if len(summary.encode()) > 950000:
        summary = summary.encode()[:940000].decode("utf-8", errors="ignore").rsplit("\n", 1)[0]
        summary += "\n\nSummary shortened. See report.json for all findings.\n"
    summary += (f'\nCatalog coverage across all schedules: {coverage["accounted"]}/{coverage["catalog"]} '
                f'({coverage["native"]} native). '
                'See coverage.json for unenrolled and retired IDs.\n')
    write_atomic(args.output / "coverage.json", json.dumps(coverage, indent=2) + "\n")
    write_atomic(args.output / "history.json", json.dumps(state["history"], indent=2) + "\n")
    write_atomic(args.output / "report.json", json.dumps(report, indent=2) + "\n")
    write_atomic(args.output / "report.md", summary)
    write_atomic(args.state, json.dumps(state, indent=2) + "\n")
    print(json.dumps(report["metrics"]))
    failures = {"request budget exhausted", "GitHub 401", "GitHub 403", "GitHub 429",
                "incomplete GitHub query", "timeout", "invalid response", "GitHub error"}
    checked = [i for i in items if i["status"] != "web_pending"]
    if checked and (api.budget == 0 or any(failures.intersection(i["flags"]) for i in checked)
                    or all(i["status"] == "unknown" for i in checked)):
        sys.exit("Incomplete coverage. See report.")


if __name__ == "__main__":
    main()
