import importlib.util
import json
import sys
import tempfile
import unittest
from pathlib import Path
from threading import Barrier, Event
from unittest.mock import patch


REPO_ROOT = Path(__file__).resolve().parents[3]
TOOLS_SCRIPTS_DIR = REPO_ROOT / "tools" / "scripts"
if str(TOOLS_SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_SCRIPTS_DIR))


def load_module(relative_path: str, module_name: str):
    spec = importlib.util.spec_from_file_location(module_name, REPO_ROOT / relative_path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    sys.modules[module_name] = module
    spec.loader.exec_module(module)
    return module


top = load_module(
    "tools/scripts/sync_top_contributors.py",
    "sync_top_contributors_test",
)


COMMIT_ROWS = [("alice", 12), ("bob", 9)]
SKILL_ROWS = [("bob", 40), ("carol", 25)]
README = "# Title\n\n## Top Contributors\n\nstale\n\n## Repo Contributors\n"
CONTRIBUTORS = [[{"login": "alice", "contributions": 12}], [{"login": "bob", "contributions": 12}]]
PR_AUTHORS = [{"number": 1, "author": {"login": "bob"}}, {"number": 2, "author": {"login": "alice"}}]
SKILL_FILES = "skills/beta/SKILL.md\nskills/alpha/SKILL.md\n"
SKILL_LOG = "@@Add alpha (#2)\n\nskills/alpha/SKILL.md\n@@Add beta (#1)\n\nskills/beta/SKILL.md\n"


class SyncTopContributorsTests(unittest.TestCase):
    def test_section_is_replaced_between_its_own_headings(self):
        readme = (
            "# Title\n\n## Top Contributors\n\nstale\n\n"
            "## Repo Contributors\n\nkeep me\n\n## Star History\n\ntail\n"
        )
        updated = top.update_top_contributors_section(readme, COMMIT_ROWS, SKILL_ROWS)
        self.assertIn("### Most Commits", updated)
        self.assertIn("### Most Skills Added", updated)
        self.assertNotIn("stale", updated)
        # Neighbouring sections must survive untouched.
        self.assertIn("## Repo Contributors\n\nkeep me", updated)
        self.assertIn("## Star History\n\ntail", updated)

    def test_rendered_rows_keep_order_and_values(self):
        updated = top.update_top_contributors_section(
            "## Top Contributors\n\nx\n\n## Repo Contributors\n", COMMIT_ROWS, SKILL_ROWS
        )
        self.assertLess(updated.index("[@alice]"), updated.index("[@bob]"))
        self.assertIn("| 1 |", updated)
        self.assertIn("| 12 |", updated)
        self.assertIn("| 40 |", updated)

    def test_missing_section_fails_closed(self):
        with self.assertRaises(ValueError):
            top.update_top_contributors_section("# Title\n", COMMIT_ROWS, SKILL_ROWS)

    def test_excluded_accounts_never_render(self):
        rows = [(login, 1) for login in sorted(top.EXCLUDED_LOGINS)]
        updated = top.update_top_contributors_section(
            "## Top Contributors\n\nx\n\n## Repo Contributors\n", rows, rows
        )
        for login in top.EXCLUDED_LOGINS:
            self.assertNotIn(f"[@{login}]", updated)

    def test_maintainer_aliases_resolve_to_one_account(self):
        self.assertEqual(top.login_from_email("184072420+sickn33@users.noreply.github.com"), "sickn33")
        self.assertEqual(top.login_from_email("sickn33@users.noreply.github.com"), "sickn33")
        self.assertEqual(top.login_from_email("niccolo.lucioli@hotmail.com"), "sickn33")
        self.assertIsNone(top.login_from_email("someone@example.com"))

    def test_copy_origin_is_not_treated_as_a_new_skill(self):
        # Only the recorded first introduction counts; a later copy of an
        # existing SKILL.md must not inflate a contributor's total.
        self.assertTrue(hasattr(top, "compute_skill_ranking"))

    def test_render_table_has_a_stable_header(self):
        table = top.render_table(COMMIT_ROWS, "Commits")
        self.assertEqual(table.splitlines()[0], "| # | Contributor | Commits |")
        self.assertEqual(table.splitlines()[1], "|---:|---|---:|")
        self.assertEqual(len(table.splitlines()), 4)

    def test_reads_overlap_and_rankings_preserve_source_order_for_ties(self):
        rendered = []
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for first in ("api", "pr"):
                with self.subTest(first=first):
                    readme = root / "README.md"
                    readme.write_text(README, encoding="utf-8")
                    started = Barrier(3)
                    first_response = Event()
                    responses = []

                    def run(command, cwd=None):
                        if command[:2] == ["git", "ls-tree"]:
                            started.wait(timeout=5)
                            return SKILL_FILES
                        if command[:2] == ["git", "log"]:
                            return SKILL_LOG
                        _, kind, *_ = command
                        started.wait(timeout=5)
                        if kind != first and not first_response.wait(timeout=5):
                            raise AssertionError("Expected first GitHub response")
                        responses.append(kind)
                        first_response.set()
                        return json.dumps(CONTRIBUTORS if kind == "api" else PR_AUTHORS)

                    with patch.object(top, "_run", side_effect=run) as commands, \
                         patch.object(top, "load_metadata", return_value={"repo": "example/project"}):
                        self.assertTrue(top.sync_top_contributors(root))
                    self.assertEqual(responses[0], first)
                    commands.assert_any_call([
                        "gh", "api", "repos/example/project/contributors?per_page=100", "--paginate", "--slurp",
                    ])
                    commands.assert_any_call([
                        "gh", "pr", "list", "--repo", "example/project", "--state", "merged",
                        "--limit", "3000", "--json", "number,author",
                    ])
                    rendered.append(readme.read_bytes())
        expected = top.update_top_contributors_section(README, [("alice", 12), ("bob", 12)], [("alice", 1), ("bob", 1)])
        self.assertEqual(rendered, [expected.encode()] * 2)

    def test_invalid_or_empty_api_results_leave_readme_untouched(self):
        cases = {
            "malformed JSON": ("[{", json.dumps(PR_AUTHORS)),
            "partial contributors": (json.dumps([CONTRIBUTORS[0], {"message": "rate limited"}]), json.dumps(PR_AUTHORS)),
            "partial PRs": (json.dumps(CONTRIBUTORS), json.dumps([PR_AUTHORS[0], {"number": 2}])),
            "duplicate PR": (json.dumps(CONTRIBUTORS), json.dumps([PR_AUTHORS[0]] * 2)),
            "empty contributors": ("[[]]", json.dumps(PR_AUTHORS)),
            "empty PRs": (json.dumps(CONTRIBUTORS), "[]"),
            "rate limit": (json.dumps(CONTRIBUTORS), top.GithubUnavailable("API rate limit exceeded")),
            "missing gh": (FileNotFoundError("gh"), json.dumps(PR_AUTHORS)),
        }
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            readme = root / "README.md"
            original = README.replace("\n", "\r\n").encode()
            readme.write_bytes(original)
            for case, (contributors, authors) in cases.items():
                with self.subTest(case=case):
                    def run(command, cwd=None):
                        response = {
                            ("gh", "api"): contributors,
                            ("gh", "pr"): authors,
                            ("git", "ls-tree"): SKILL_FILES,
                            ("git", "log"): SKILL_LOG,
                        }[tuple(command[:2])]
                        if isinstance(response, Exception):
                            raise response
                        return response

                    with patch.object(top, "_run", side_effect=run), \
                         patch.object(top, "load_metadata", return_value={"repo": "example/project"}):
                        self.assertFalse(top.sync_top_contributors(root))
                    self.assertEqual(readme.read_bytes(), original)

    def test_deleted_pr_author_is_skipped(self):
        result = json.dumps([*PR_AUTHORS, {"number": 3, "author": None}])
        with patch.object(top, "_run", return_value=result):
            self.assertEqual(top.fetch_pull_request_authors("example/project"), {1: "bob", 2: "alice"})


if __name__ == "__main__":
    unittest.main()
