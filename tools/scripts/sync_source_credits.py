#!/usr/bin/env python3
"""Generate README source attribution without dropping the reviewed legacy credits."""
from __future__ import annotations
import argparse
import hashlib
import json
import re
import subprocess
from datetime import date
from check_readme_credits import extract_credit_repos, normalize_repo_slug, parse_frontmatter, classify_source
from _project_paths import find_repo_root
from upstream_monitor import validate_non_upstream, validate_tracking

TITLES = {"official": "Official Sources", "community": "Community Contributors"}
def load_ledger(text):
    ledger = json.loads(text)
    if ledger.get("schemaVersion") != 1 or set(ledger.get("sections", {})) != set(TITLES):
        raise ValueError("Invalid source credit ledger")
    for key, value in ledger["sections"].items():
        if isinstance(value, list) and all(isinstance(line, str) for line in value):
            ledger["sections"][key] = "\n".join(value)
    if any(not isinstance(value, str) for value in ledger["sections"].values()):
        raise ValueError("Source credit sections must be text")
    validate_imports(ledger.get("imports", {}))
    if "nonUpstream" in ledger:
        validate_non_upstream(ledger["nonUpstream"], ledger.get("imports", {}))
    return ledger

def render_sections(ledger, skills):
    sections = dict(ledger["sections"])
    known = extract_credit_repos("\n".join("### " + TITLES[k] + "\n" + v for k,v in sections.items()))
    additions = {key: {} for key in TITLES}
    for skill_id, metadata in sorted(skills):
        raw = metadata.get("source_repo")
        if raw is None or classify_source(metadata) == "self":
            continue
        repo = normalize_repo_slug(raw)
        if not repo or classify_source(metadata) is None:
            raise ValueError(f"{skill_id}: invalid source provenance")
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*(?:/[a-z0-9]+(?:-[a-z0-9]+)*)*", skill_id):
            raise ValueError("Invalid canonical skill ID")
        bucket = "official" if classify_source(metadata) == "official" else "community"
        if repo not in known[bucket]:
            additions[bucket].setdefault(repo, []).append(skill_id)
    for bucket in TITLES:
        rows = [f"- **[{repo}](https://github.com/{repo})**: Source for " + ", ".join(f"`{sid}`" for sid in ids) + "."
                for repo,ids in sorted(additions[bucket].items())]
        if rows:
            sections[bucket] = sections[bucket].rstrip() + "\n\n" + "\n".join(rows)
    return sections

def update_readme(text, sections):
    for bucket,title in TITLES.items():
        marker = "### " + title + "\n"
        if text.count(marker) != 1:
            raise ValueError(f"Expected one {title} heading")
        start = text.index(marker) + len(marker)
        end = text.index("</details>", start)
        text = text[:start] + "\n" + sections[bucket].strip("\n") + "\n\n" + text[end:]
    return text

def read_skills(root):
    skills = []
    for path in sorted((root / "skills").rglob("SKILL.md")):
        if path.is_symlink():
            raise ValueError("Linked skill metadata is not a credit source")
        skills.append((path.parent.relative_to(root / "skills").as_posix(), parse_frontmatter(path.read_text())))
    return skills

def generate(root):
    ledger = load_ledger((root / "data/source-credits.json").read_text())
    skills = read_skills(root)
    return update_readme((root / "README.md").read_text(), render_sections(ledger, skills))

SHA = r"[0-9a-f]{40}"
GITHUB = re.compile(r"https://github\.com/([\w.-]+/[\w.-]+)(?:/(?:tree|blob)/(" + SHA + r")(?=/|$))?", re.I)
FIELDS = {"source", "upstreamCommit", "license", "addedOn", "aasCommit", "changes", "lastVerified"}

def validate_imports(records):
    if not isinstance(records, dict):
        raise ValueError("Invalid imports map")
    for sid, row in records.items():
        if not sid or not isinstance(row, dict) or set(row) - {"monitor"} != FIELDS or not row["source"]:
            raise ValueError(f"{sid}: invalid import fields")
        validate_tracking(sid, row)
        for key, value in row.items():
            if key == "monitor":
                continue
            if value is None:
                continue
            if not isinstance(value, str) or not value.strip():
                raise ValueError(f"{sid}: invalid {key}")
            if key.endswith("Commit") and not re.fullmatch(SHA, value):
                raise ValueError(f"{sid}: expected full {key}")
            if key in ("addedOn", "lastVerified") and date.fromisoformat(value).isoformat() != value:
                raise ValueError(f"{sid}: expected ISO {key}")

def import_metadata(meta):
    if classify_source(meta) == "self":
        return None
    raw = str(meta.get("source") or "").strip()
    repo = normalize_repo_slug(meta.get("source_repo"))
    match = GITHUB.search(raw)
    if not repo and match:
        repo = normalize_repo_slug(match[1])
    legacy = re.fullmatch(r"([\w.-]+/[\w.-]+) \(MIT\)", raw)
    if not repo and legacy:
        repo = normalize_repo_slug(legacy[1])
    if not repo and raw == "vibeship-spawner-skills (Apache 2.0)":
        repo = "vibeforge1111/vibeship-spawner-skills"
    if not repo and not raw.startswith("https://") and raw not in ("AppDeploy (MIT)", "agentfolio.io"):
        return None
    pins = set()
    if meta.get("upstream_commit"):
        pins.add(str(meta["upstream_commit"]).lower())
    for url in (raw, str(meta.get("upstream", ""))):
        ref = GITHUB.match(url)
        if ref and ref[2] and normalize_repo_slug(ref[1]) == repo:
            pins.add(ref[2].lower())
    if len(pins) > 1:
        raise ValueError(f"{repo}: inconsistent upstream commits")
    license_id = meta.get("license")
    if not license_id and (legacy or raw == "AppDeploy (MIT)"):
        license_id = "MIT"
    if not license_id and raw == "vibeship-spawner-skills (Apache 2.0)":
        license_id = "Apache-2.0"
    return {"source": repo or raw, "license": license_id, "upstreamCommit": next(iter(pins), None)}

def additions(root):
    def git(*args):
        return subprocess.check_output(["git", *args], cwd=root, text=True)
    if git("rev-parse", "--is-shallow-repository").strip() != "false":
        raise ValueError("Full history required to date AAS imports")
    history = git("log", "--first-parent", "--diff-filter=A", "--no-renames",
                  "--format=@%cs %H", "--name-only", "HEAD", "--", "skills/**/SKILL.md")
    result = {}
    for line in history.splitlines():
        if line.startswith("@"):
            day, commit = line[1:].split()
        elif line.startswith("skills/") and line.endswith("/SKILL.md"):
            result.setdefault(line[7:-9], (day, commit))
    return result

def provenance_hash(meta):
    fields = ("source", "source_repo", "source_type", "upstream", "upstream_commit", "license")
    return hashlib.sha256(json.dumps([meta.get(k) for k in fields], sort_keys=True).encode()).hexdigest()


def refresh_imports(records, skills, history, non_upstream=None):
    # Keep retired IDs and human review notes. Never transfer an attestation to a new pin.
    result = dict(records)
    for sid, meta in skills:
        if non_upstream and sid in non_upstream and non_upstream[sid]["metadataHash"] != provenance_hash(meta):
            raise ValueError(f"{sid}: review nonUpstream classification after provenance change")
        fields = import_metadata(meta)
        if fields is None:
            tracking = records.get(sid, {}).get("monitor", {})
            # Explicit historical attribution or a self-published source repository.
            if tracking.get("metadataHash") == provenance_hash(meta):
                continue
            if tracking:
                raise ValueError(f"{sid}: remove tracking explicitly after provenance review")
            continue
        day, commit = history.get(sid, (None, None))
        previous = records.get(sid, {})
        if previous.get("monitor", {}).get("upstreamPath"):
            tracking = previous["monitor"]
            path = tracking["upstreamPath"]
            source = str(meta.get("source", ""))
            ref = GITHUB.match(source)
            suffix = source[ref.end():].strip("/") if ref and ref[2] else ""
            if (suffix and suffix not in (path, "SKILL.md" if path == "." else path + "/SKILL.md")
                    and tracking.get("metadataHash") != provenance_hash(meta)):
                raise ValueError(f"{sid}: changed upstream path requires review")
        # Historical reports may pin a revision absent from frontmatter.
        if previous:
            for field in ("upstreamCommit", "license"):
                if fields[field] is None:
                    fields[field] = previous[field]
        row = {"addedOn": day, "aasCommit": commit, "changes": None, "lastVerified": None,
               **previous, **fields}
        if not row["aasCommit"] and commit:
            row.update(addedOn=day, aasCommit=commit)
        if previous and any(previous[k] != fields[k] for k in fields):
            raise ValueError(f"{sid}: review changed source, license or revision and update the ledger explicitly")
        result[sid] = row
    validate_imports(result)
    return result

def import_text(ledger, records):
    # One line per skill keeps independent imports easy to review and merge.
    dumps = lambda obj: json.dumps(obj, ensure_ascii=False)
    maps = {"imports": records}
    if "nonUpstream" in ledger:
        maps["nonUpstream"] = ledger["nonUpstream"]
    base = {k: v for k, v in ledger.items() if k not in maps}
    output = json.dumps(base, ensure_ascii=False, indent=2)[:-2]
    for key, entries in maps.items():
        rows = [f"    {dumps(sid)}: {dumps(entries[sid])}" for sid in sorted(entries)]
        output += f',\n  "{key}": {{\n' + ",\n".join(rows) + "\n  }"
    return output + "\n}\n"

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--imports", action="store_true", help="Refresh only the editorial import register")
    args = parser.parse_args()
    root = find_repo_root(__file__)
    if args.imports:
        path = root / "data/source-credits.json"
        original = path.read_text()
        ledger = load_ledger(original)
        records = refresh_imports(ledger.get("imports", {}), read_skills(root), additions(root),
                                  ledger.get("nonUpstream"))
        output = import_text(json.loads(original), records)
        if args.check and output != original:
            raise SystemExit("Run npm run sync:source-credits -- --imports")
        if not args.check and output != original:
            path.write_text(output)
        print(f"[source-credits] {len(records)} import records")
        return
    output = generate(root)
    readme = root / "README.md"
    if args.check and output != readme.read_text():
        raise SystemExit("README source credits need sync:source-credits")
    if not args.check:
        readme.write_text(output)
    print("[source-credits] checked" if args.check else "[source-credits] synchronized")
if __name__ == "__main__":
    main()
