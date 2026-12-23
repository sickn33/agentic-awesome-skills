#!/usr/bin/env python3
"""Plan or record category assignments for new canonical skills. No source guide edits."""

import argparse
import contextlib
from hashlib import sha256
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
import tempfile

from _category_suggestions import CategoryVocabulary
from _corpus_inventory import CorpusInventory
from _project_paths import find_repo_root
from generate_index import (
    _taxonomy_file, infer_category, load_category_files, parse_frontmatter,
    validate_category_assignments,
)


def inventory(root, head):
    """For intake, read only immutable blobs using tooling and vocabulary on trusted main."""
    if head:
        if not re.fullmatch(r"[a-f0-9]{40}", head):
            raise ValueError("Intake requires a full commit SHA")
        tree = subprocess.check_output(
            ["git", "ls-tree", "-rlz", head, "--", "skills/"], cwd=root,
        )
        for item in tree.split(b"\0"):
            if not item.endswith(b"/SKILL.md"):
                continue
            fields, name = item.split(b"\t", 1)
            mode, kind, oid, size = fields.split()
            path = PurePosixPath(name.decode("utf-8"))
            if any(part.startswith(".") for part in path.parts):
                continue
            if mode not in (b"100644", b"100755") or kind != b"blob":
                raise ValueError(f"Expected a regular guide: {path}")
            yield path, oid.decode("ascii"), int(size)
    else:
        directory = root / "skills"
        if directory.is_symlink() or not directory.is_dir():
            raise ValueError("Missing canonical skills directory")
        for item in CorpusInventory(directory).skill_files(directory):
            path = Path(item.directory) / "SKILL.md"
            if path.is_symlink() or not path.is_file():
                raise ValueError(f"Expected a regular guide: {path}")
            yield PurePosixPath(path.relative_to(root)), item, path.stat().st_size


def plan(root, definitions, assignments, head=None, base=None):
    primary, _, _ = validate_category_assignments(definitions, assignments)
    vocabulary = CategoryVocabulary(definitions, assignments)
    paths = None
    if base is not None:
        if not all(re.fullmatch(r"[a-f0-9]{40}", ref or "") for ref in (base, head)):
            raise ValueError("Scoped intake requires full base and head commit SHAs")
        changed = subprocess.check_output([
            "git", "diff", "--no-ext-diff", "--no-textconv", "--no-renames", "--name-only",
            "-z", f"{base}...{head}", "--", "skills/", "data/category-overrides.json",
            "data/skill-categories.json",
        ], cwd=root)
        paths = {PurePosixPath(name.decode("utf-8")) for name in changed.split(b"\0") if name}
    seen, additions = set(), {}
    for path, ref, size in inventory(root, head):
        skill = path.parent.name
        if skill in seen:
            raise ValueError(f"Duplicate skill ID: {skill}")
        seen.add(skill)
        if skill in primary or (paths is not None and path not in paths):
            continue
        if size > 1024 * 1024:
            raise ValueError(f"Inspect oversized guide separately: {path}")
        content = (subprocess.check_output(["git", "cat-file", "blob", ref], cwd=root).decode("utf-8")
                   if head else ref.read_text())
        with contextlib.redirect_stdout(sys.stderr):
            metadata = parse_frontmatter(content)
        heading = re.search(r"^# +([^\r\n]+)", content, re.M)
        suggested = vocabulary.suggest(skill, path.parent.parent.name, metadata, infer_category,
                                       heading[1].strip() if heading else "")
        # A rebase may keep the ID but replace the guide or move it to a new family.
        source = sha256((str(path) + "\0" + content).encode("utf-8")).hexdigest()
        additions[skill] = {"path": str(path), "guideHash": source, **suggested}
    if not seen:
        raise ValueError("Empty inventory. Use a complete checkout.")
    removed = primary.keys() - seen
    if paths is not None:
        removed &= {p.parent.name for p in paths if p.name == "SKILL.md"}
    return {"count": len(seen), "new": dict(sorted(additions.items())), "removed": sorted(removed),
            "editorialChanges": sorted(str(p) for p in paths or [] if p.parts[0] == "data")}


def guide_hashes(report):
    return {key: entry["guideHash"] for key, entry in report["new"].items()}


def draft(report):
    return {
        "guideHashes": guide_hashes(report),
        "skills": {key: {"category": entry["category"], "technologies": entry["technologies"]}
                   for key, entry in report["new"].items()},
        "technologies": {}, "aliases": {}, "retire": report["removed"],
    }


def updated_files(definitions, assignments, report, decisions):
    """Validate the entire change before touching either file. Never infer a deletion."""
    if not isinstance(decisions, dict) or decisions.keys() - {"skills", "technologies", "aliases", "retire", "guideHashes"}:
        raise ValueError("Invalid fields in the category decision file")
    if "guideHashes" in decisions and decisions["guideHashes"] != guide_hashes(report):
        raise ValueError("The new guides have changed. Regenerate the template and review the current guides.")
    choices = decisions.get("skills", {})
    if not isinstance(choices, dict) or choices.keys() - report["new"].keys():
        raise ValueError("Decisions must refer to new skills only")
    retire = decisions.get("retire", [])
    if (not isinstance(retire, list) or not all(isinstance(item, str) for item in retire)
            or sorted(retire) != report["removed"]):
        raise ValueError("Check deletions and renames. Explicitly list all removed IDs in retire.")
    products = decisions.get("technologies", {})
    if not isinstance(products, dict) or products.keys() & definitions.get("technologies", {}).keys():
        raise ValueError("Only new technology IDs can be added")
    aliases = decisions.get("aliases", {})
    if not isinstance(aliases, dict) or aliases.keys() & definitions.get("technologyAliases", {}).keys():
        raise ValueError("Only new aliases can be added")
    definitions = {**definitions, "technologies": dict(sorted({
        **definitions.get("technologies", {}), **products,
    }.items()))}
    removed = set(report["removed"])
    previous = {name for skill in removed for name in assignments.get("technologies", {}).get(skill, [])}
    primary = {k: v for k, v in assignments["overrides"].items() if k not in removed}
    secondary = {k: v for k, v in assignments.get("technologies", {}).items() if k not in removed}
    retired = {}
    for key, members in assignments.get("retiredFilters", {}).items():
        kept = [item for item in members if item not in removed]
        if kept:
            retired[key] = kept
    missing = []
    for skill, proposal in report["new"].items():
        if skill in choices:
            item = choices[skill]
            if not isinstance(item, dict) or item.keys() != {"category", "technologies"}:
                raise ValueError(f"Specify category and technologies for {skill}")
        elif proposal["review"]:
            missing.append(skill)
            continue
        else:
            item = proposal
        if not isinstance(item["category"], str):
            raise ValueError(f"Choose a primary category for {skill}")
        primary[skill] = item["category"]
        names = item["technologies"]
        if not isinstance(names, list) or not all(isinstance(name, str) for name in names):
            raise ValueError(f"Invalid technologies for {skill}")
        if names:
            secondary[skill] = sorted(names)
    if missing:
        raise ValueError("Review uncertain assignments before writing: " + ", ".join(missing))
    emptied = set(assignments["overrides"].values()) - set(primary.values())
    assignments = {**assignments, "overrides": dict(sorted(primary.items())),
                   "retiredFilters": retired, "technologies": dict(sorted(secondary.items()))}
    used = {name for row in secondary.values() for name in row}
    # A confirmed retirement can remove the last member of a technology.
    for key in previous - used:
        del definitions["technologies"][key]
    if aliases or "technologyAliases" in definitions:
        kept = {k: v for k, v in definitions.get("technologyAliases", {}).items() if v in used}
        definitions["technologyAliases"] = dict(sorted({**kept, **aliases}.items()))
    validate_category_assignments(definitions, assignments)
    if emptied:
        raise ValueError(f"Review emptied primary categories: {sorted(emptied)}")
    check_technology_usage(definitions, assignments)
    return definitions, assignments


def check_technology_usage(definitions, assignments):
    used = {name for row in assignments.get("technologies", {}).values() for name in row}
    unused = definitions.get("technologies", {}).keys() - used
    if unused:
        raise ValueError(f"Review unused technologies: {sorted(unused)}")


def write_files(data, definitions, assignments):
    """Stage both validated documents, then replace regular files. Skip unchanged bytes."""
    staged = {}
    try:
        for name, value in [("skill-categories.json", definitions), ("category-overrides.json", assignments)]:
            target = data / name
            if data.is_symlink() or target.is_symlink() or not target.is_file():
                raise ValueError(f"Expected a regular taxonomy file: {target}")
            encoded = (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode()
            if target.read_bytes() == encoded:
                continue
            with tempfile.NamedTemporaryFile(dir=data, delete=False) as handle:
                staged[target] = Path(handle.name)
                handle.write(encoded)
            staged[target].chmod(target.stat().st_mode & 0o777)
        for target, temp in staged.items():
            os.replace(temp, target)
    finally:
        for temp in staged.values():
            temp.unlink(missing_ok=True)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--dry-run", action="store_true", help="Print the proposed placements (default)")
    mode.add_argument("--template", action="store_true", help="Print an editable local decision file")
    mode.add_argument("--head", help="Inspect a fetched PR commit with the trusted local vocabulary")
    mode.add_argument("--check", action="store_true", help="Require complete canonical coverage")
    mode.add_argument("--write", action="store_true", help="Update the two editorial JSON files only")
    parser.add_argument("--base", help="Limit intake to the diff against the merge base with --head")
    parser.add_argument("--decisions", type=Path, help="Local maintainer decisions for --write")
    args = parser.parse_args(argv)
    if args.decisions and not args.write:
        parser.error("--decisions requires --write")
    if args.base and not args.head:
        parser.error("--base requires --head")
    root = Path(find_repo_root(__file__))
    data = root / "data"
    definitions, assignments = load_category_files(data)
    report = plan(root, definitions, assignments, args.head, args.base)
    if args.write:
        if subprocess.check_output(["git", "branch", "--show-current"], cwd=root).strip() == b"main":
            raise ValueError("Use a source topic branch or an isolated preview checkout")
        choices = _taxonomy_file(args.decisions) if args.decisions else {}
        definitions, assignments = updated_files(definitions, assignments, report, choices)
        write_files(data, definitions, assignments)
    print(json.dumps(draft(report) if args.template else report, indent=2))
    if args.check and (report["new"] or report["removed"]):
        print("Incomplete category coverage. Run npm run maintenance:categories on a source branch.",
              file=sys.stderr)
        return 1
    if args.check:
        check_technology_usage(definitions, assignments)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        sys.exit(f"Category maintenance failed: {error}")
