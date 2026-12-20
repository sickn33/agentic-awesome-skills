"""Refresh the second README badge row once, before release snapshot sealing."""
import json
import re
import sys
from http.client import HTTPException
from pathlib import Path
from urllib.request import Request, urlopen

from update_readme import GITHUB_REPO


def fetch_json(url):
    request = Request(url, headers={"Accept": "application/json", "User-Agent": "AAS-release"})
    with urlopen(request, timeout=10) as response:
        return json.load(response)


def contributor_label():
    # Match the public sidebar. REST /contributors omits unlinked identities.
    sidebar = fetch_json(f"https://github.com/{GITHUB_REPO}/_sidebar")
    count = sidebar["contributors"]["contributorCount"]
    if type(count) is not int or count < 10:
        raise ValueError("invalid contributor count")
    return f"{count // 10 * 10}+ Contributors"


def topic_label():
    result = fetch_json(
        "https://api.github.com/search/repositories?q=topic:skill-library+fork:false"
        "&sort=stars&order=desc&per_page=100"
    )
    if result["incomplete_results"] is not False or not result["items"]:
        raise ValueError("incomplete topic search")
    for rank, item in enumerate(result["items"], 1):
        if item["full_name"] == GITHUB_REPO:
            return f"Skill Library #{rank}"
    if len(result["items"]) < min(result["total_count"], 100):
        raise ValueError("truncated topic search")
    # A complete first page without AAS no longer supports a top-100 claim.
    return "Skill Library"


def refresh_badges(root, dry_run=False):
    root = Path(root)
    readme = root / "README.md"
    changes = {readme: readme.read_text(encoding="utf-8")}
    for name, pattern, get_label in (
        ("community", r"\d+\+ Contributors", contributor_label),
        ("topic", r"Skill Library(?: #\d+)?", topic_label),
    ):
        try:
            label = get_label()
        except (OSError, HTTPException, ValueError, KeyError, TypeError) as error:
            print(f"[badges] Keeping previous {name} value ({type(error).__name__}: {error})", file=sys.stderr)
            continue
        print(f"[badges] {name}: {label}")
        alt = rf'{pattern}(?=" src="assets/{name}-light\.svg")'
        changes[readme], hits = re.subn(alt, label, changes[readme])
        if hits != 1:
            raise ValueError(f"Expected one README alt text for {name}")
        for theme in ("light", "dark"):
            path = root / f"assets/{name}-{theme}.svg"
            changes[path], hits = re.subn(pattern, label, path.read_text(encoding="utf-8"))
            if hits != 2:
                raise ValueError(f"Expected a title and visible label in {path.name}")
    if not dry_run:
        for path, content in changes.items():
            if content != path.read_text(encoding="utf-8"):
                path.write_text(content, encoding="utf-8")
