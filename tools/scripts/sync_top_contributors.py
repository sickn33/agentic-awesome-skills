#!/usr/bin/env python3
"""Synchronize the README Top Contributors rankings.

Two rankings are maintained:

* **Most Commits** - GitHub's own contributor count per account.
* **Most Skills Added** - every current ``skills/**/SKILL.md`` counted once at
  the commit that introduced it, resolved to the pull-request author so a
  contributor who opened the PR is credited even when the squash commit carries
  the maintainer's identity.

Both rankings exclude the repository maintainer accounts and automation, and
both are recomputed from Git history plus the GitHub API. The canonical-sync
lane owns README.md, so this script is what keeps the tables current; it is
invoked by ``npm run sync:repo-state``.

When the GitHub API is unavailable (no ``gh``, no token, fork checkout) the
ranking is left untouched instead of being blanked, so local runs and fork CI
never publish an empty leaderboard.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from _project_paths import find_repo_root
from update_readme import configure_utf8_output, load_metadata

TOP_CONTRIBUTORS_HEADING = "## Top Contributors"
NEXT_SECTION_HEADING = "## Repo Contributors"
TOP_N = 10

# Maintainer handles and automation never appear in either ranking: the point
# is to thank external contributors, and bot/infra commits would otherwise
# dominate both tables.
EXCLUDED_LOGINS = frozenset({
    "sickn33",
    "sck_0",
    "sck000",
    "github-actions[bot]",
    "copilot-swe-agent[bot]",
    "dependabot[bot]",
})

# Accounts whose commits are authored under a non-noreply address. Git cannot
# resolve these on its own, so the mapping is explicit and reviewed.
AUTHOR_LOGIN_OVERRIDES = {
    "niccolo.lucioli@hotmail.com": "sickn33",
}

PR_NUMBER_PATTERN = re.compile(r"\(#(\d+)\)\s*$")
NOREPLY_PATTERN = re.compile(r"^(?:\d+\+)?([^@+]+)@users\.noreply\.github\.com$")


class GithubUnavailable(RuntimeError):
    """Raised when the GitHub API cannot be queried."""


def _run(cmd: list[str], cwd: Path | None = None) -> str:
    result = subprocess.run(cmd, cwd=str(cwd) if cwd else None,
                            capture_output=True, text=True)
    if result.returncode != 0:
        raise GithubUnavailable(result.stderr.strip() or f"command failed: {' '.join(cmd)}")
    return result.stdout


def login_from_email(email: str) -> str | None:
    match = NOREPLY_PATTERN.match(email or "")
    if match:
        return match.group(1)
    return AUTHOR_LOGIN_OVERRIDES.get(email)


def _github_json(command: list[str], resource: str) -> list:
    try:
        payload = json.loads(_run(command))
    except (OSError, ValueError) as error:
        raise GithubUnavailable(f"Could not read {resource}: {error}") from error
    if not isinstance(payload, list):
        raise GithubUnavailable(f"Unexpected {resource} response")
    return payload


def fetch_commit_ranking(repo: str) -> list[tuple[str, int]]:
    """Return GitHub's contributor counts, highest first, maintainers removed."""
    pages = _github_json([
        "gh", "api", f"repos/{repo}/contributors?per_page=100", "--paginate", "--slurp",
    ], "contributors")
    ranked = Counter()
    for page in pages:
        if not isinstance(page, list) or (not page and len(pages) > 1):
            raise GithubUnavailable("Unexpected contributors page")
        for entry in page:
            if not isinstance(entry, dict):
                raise GithubUnavailable("Invalid contributor entry")
            login = entry.get("login")
            count = entry.get("contributions")
            if not isinstance(login, str) or not login or type(count) is not int or count < 0:
                raise GithubUnavailable("Invalid contributor login or count")
            if login not in EXCLUDED_LOGINS:
                ranked[login] += count
    return [(login, count) for login, count in ranked.most_common(TOP_N)]


def fetch_pull_request_authors(repo: str) -> dict[int, str]:
    """Map merged pull-request number to its author login."""
    payload = _github_json([
        "gh", "pr", "list", "--repo", repo, "--state", "merged",
        "--limit", "3000", "--json", "number,author",
    ], "merged pull requests")
    authors: dict[int, str] = {}
    seen: set[int] = set()
    for entry in payload:
        if not isinstance(entry, dict) or "author" not in entry:
            raise GithubUnavailable("Invalid merged pull request entry")
        number = entry.get("number")
        if type(number) is not int or number < 1 or number in seen:
            raise GithubUnavailable("Invalid or duplicate merged pull request number")
        seen.add(number)
        author = entry["author"]
        if author is None:
            continue  # GitHub can return a null author for a deleted account.
        login = author.get("login") if isinstance(author, dict) else None
        if not isinstance(login, str) or not login:
            raise GithubUnavailable("Invalid merged pull request author")
        authors[number] = login
    return authors


def _read_skill_history(root: Path) -> tuple[set[str], str]:
    present = {
        path for path in _run(["git", "ls-tree", "-r", "--name-only", "HEAD", "skills/"], root).splitlines()
        if path.endswith("/SKILL.md")
    }
    log = _run(
        ["git", "log", "HEAD", "--diff-filter=A", "--format=@@%s", "--name-only",
         "--", "skills/*/SKILL.md"],
        root,
    )
    return present, log


def compute_skill_ranking(root: Path, pr_authors: dict[int, str]) -> list[tuple[str, int]]:
    """Count each current canonical skill once, credited to its PR author."""
    present, log = _read_skill_history(root)
    return _rank_added_skills(present, log, pr_authors)


def _rank_added_skills(present: set[str], log: str, pr_authors: dict[int, str]) -> list[tuple[str, int]]:
    seen: set[str] = set()
    counts: Counter = Counter()
    subject: str | None = None
    for line in log.splitlines():
        if line.startswith("@@"):
            subject = line[2:]
            continue
        if not line.endswith("/SKILL.md") or line not in present or line in seen:
            continue
        seen.add(line)
        match = PR_NUMBER_PATTERN.search(subject or "")
        if not match:
            continue
        login = pr_authors.get(int(match.group(1)))
        if login and login not in EXCLUDED_LOGINS:
            counts[login] += 1
    return counts.most_common(TOP_N)


def _avatar(login: str) -> str:
    return (
        f'<a href="https://github.com/{login}">'
        f'<img src="https://github.com/{login}.png?size=48" width="32" height="32" alt="" /></a> '
        f'[@{login}](https://github.com/{login})'
    )


def render_table(rows: list[tuple[str, int]], value_heading: str) -> str:
    lines = [
        "| # | Contributor | " + value_heading + " |",
        "|---:|---|---:|",
    ]
    for index, (login, value) in enumerate(rows, start=1):
        lines.append(f"| {index} | {_avatar(login)} | {value} |")
    return "\n".join(lines)


def render_section(commit_rows: list[tuple[str, int]], skill_rows: list[tuple[str, int]]) -> str:
    commit_rows = [row for row in commit_rows if row[0] not in EXCLUDED_LOGINS]
    skill_rows = [row for row in skill_rows if row[0] not in EXCLUDED_LOGINS]
    return f"""{TOP_CONTRIBUTORS_HEADING}

Thanks to everyone who has helped build this project\u2014especially the contributors below.

<table>
<tr>
<td valign="top" width="50%">

### Most Commits

Contributors ranked by the number of commits.

{render_table(commit_rows, "Commits")}

</td>
<td valign="top" width="50%">

### Most Skills Added

Contributors ranked by the number of skills they added.

{render_table(skill_rows, "Skills added")}

</td>
</tr>
</table>

"""


def update_top_contributors_section(
    content: str,
    commit_rows: list[tuple[str, int]],
    skill_rows: list[tuple[str, int]],
) -> str:
    if TOP_CONTRIBUTORS_HEADING not in content or NEXT_SECTION_HEADING not in content:
        raise ValueError("README.md does not contain the expected Top Contributors section structure.")
    start = content.index(TOP_CONTRIBUTORS_HEADING)
    end = content.index(NEXT_SECTION_HEADING, start)
    if end < start:
        raise ValueError("README.md Top Contributors section is out of order.")
    return f"{content[:start]}{render_section(commit_rows, skill_rows)}{content[end:]}"


def sync_top_contributors(base_dir: str | Path, dry_run: bool = False) -> bool:
    root = Path(base_dir)
    metadata = load_metadata(str(root))
    repo = metadata["repo"]
    with ThreadPoolExecutor(max_workers=3) as executor:
        commits = executor.submit(fetch_commit_ranking, repo)
        authors = executor.submit(fetch_pull_request_authors, repo)
        history = executor.submit(_read_skill_history, root)
        try:
            commit_rows = commits.result()
            pr_authors = authors.result()
        except GithubUnavailable as error:
            print(f"[top-contributors] skipped; GitHub API unavailable ({error})")
            return False
        present, log = history.result()

    skill_rows = _rank_added_skills(present, log, pr_authors)
    if not commit_rows or not skill_rows:
        print("[top-contributors] skipped; ranking came back empty")
        return False

    readme_path = root / "README.md"
    original = readme_path.read_text(encoding="utf-8")
    updated = update_top_contributors_section(original, commit_rows, skill_rows)
    if updated == original:
        return False
    if dry_run:
        print("[dry-run] Would update Top Contributors in README.md")
        return True
    readme_path.write_text(updated, encoding="utf-8", newline="\n")
    print("✅ Updated Top Contributors in README.md")
    return True


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Synchronize the README Top Contributors rankings.")
    parser.add_argument("--dry-run", action="store_true",
                        help="Preview ranking changes without writing files.")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    sync_top_contributors(find_repo_root(__file__), dry_run=args.dry_run)
    return 0


if __name__ == "__main__":
    configure_utf8_output()
    sys.exit(main())
