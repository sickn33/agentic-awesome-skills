"""Unit tests for optional Jev maintainer hints (no network)."""
from __future__ import annotations

import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[3]
sys_path = str(ROOT / "tools" / "scripts")
if sys_path not in __import__("sys").path:
    __import__("sys").path.insert(0, sys_path)

import jev_maintainer_hints as hints  # noqa: E402


class JevMaintainerHintsTest(unittest.TestCase):
    def test_build_state_truncates_large_skill(self):
        with tempfile.TemporaryDirectory() as directory:
            repo = Path(directory)
            skill_dir = repo / "skills" / "demo-skill"
            skill_dir.mkdir(parents=True)
            (skill_dir / "SKILL.md").write_text("x" * 20_000, encoding="utf-8")
            state = hints.build_state(repo, "skills/demo-skill", "base", "head")
            self.assertLessEqual(len(state), hints.MAX_STATE_CHARS)
            self.assertIn("truncated", state)

    def test_build_state_includes_exact_skill_and_readme_diff(self):
        with tempfile.TemporaryDirectory() as directory:
            repo = Path(directory)
            subprocess.run(["git", "init", "-q"], cwd=repo, check=True)
            subprocess.run(["git", "config", "user.name", "Jev Test"], cwd=repo, check=True)
            subprocess.run(
                ["git", "config", "user.email", "jev-test@example.invalid"], cwd=repo, check=True
            )
            skill_dir = repo / "skills" / "demo"
            skill_dir.mkdir(parents=True)
            (skill_dir / "SKILL.md").write_text(
                "---\nname: demo\n---\nInitial text\n", encoding="utf-8"
            )
            (repo / "README.md").write_text("## Official Sources\n", encoding="utf-8")
            subprocess.run(["git", "add", "."], cwd=repo, check=True)
            subprocess.run(["git", "commit", "-qm", "base"], cwd=repo, check=True)
            base = subprocess.run(
                ["git", "rev-parse", "HEAD"], cwd=repo, check=True, capture_output=True, text=True
            ).stdout.strip()
            (skill_dir / "SKILL.md").write_text(
                "---\nname: demo\nsource_repo: owner/demo\n---\nChanged behavior\n",
                encoding="utf-8",
            )
            (repo / "README.md").write_text(
                "## Official Sources\n- [owner/demo](https://github.com/owner/demo)\n", encoding="utf-8"
            )
            subprocess.run(["git", "add", "."], cwd=repo, check=True)
            subprocess.run(["git", "commit", "-qm", "change"], cwd=repo, check=True)
            head = subprocess.run(
                ["git", "rev-parse", "HEAD"], cwd=repo, check=True, capture_output=True, text=True
            ).stdout.strip()

            state = hints.build_state(repo, "skills/demo", base, head)

            self.assertIn("untrusted data", state)
            self.assertIn("Changed behavior", state)
            self.assertIn("owner/demo", state)
            self.assertIn("README source-credit diff", state)

    def test_questions_require_evidence_not_generic_priority(self):
        self.assertIn("specific evidence", hints.QUESTIONS["maintainer_priority"]["instructions"])
        self.assertIn("missing context alone", hints.QUESTIONS["triage_bucket"]["instructions"])
        self.assertIn("Newness or file count alone is not enough", hints.QUESTIONS["deep_semantic_review"]["instructions"])

    def test_resolve_api_key_prefers_typesafe_env(self):
        with mock.patch.dict(os.environ, {"TYPESAFE_API_KEY": "ts_test"}, clear=True):
            self.assertEqual(hints.resolve_api_key(), "ts_test")

    @mock.patch.object(hints, "review_range", return_value=("a", "b"))
    def test_main_skips_without_key(self, _review_range):
        with tempfile.TemporaryDirectory() as directory:
            repo = Path(directory)
            (repo / "skills" / "demo").mkdir(parents=True)
            (repo / "skills" / "demo" / "SKILL.md").write_text("# Demo\n", encoding="utf-8")
            with mock.patch.object(hints, "find_repo_root", return_value=repo):
                with mock.patch.object(
                    hints,
                    "list_changed_skill_dirs",
                    return_value=["skills/demo"],
                ):
                    with mock.patch.dict(os.environ, {}, clear=True):
                        with mock.patch("sys.argv", ["jev", "--base", "a", "--head", "b"]):
                            self.assertEqual(hints.main(), 0)

    def test_diverged_pr_excludes_base_only_skills_and_pins_evidence(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)

            def git(*args):
                return subprocess.check_output(
                    ["git", "-c", "user.name=Test", "-c", "user.email=test@example.org",
                     "-c", "commit.gpgsign=false", *args], cwd=repo, text=True).strip()

            git("init", "-q")
            git("commit", "--allow-empty", "-qm", "base")
            common = git("rev-parse", "HEAD")
            for name in ("contribution", "base-only"):
                git("checkout", "-q", "-b", name, common)
                folder = repo / "skills" / name
                folder.mkdir(parents=True)
                (folder / "SKILL.md").write_text(name, encoding="utf-8")
                git("add", "skills")
                git("commit", "-qm", name)
            base, head = hints.review_range(repo, "base-only", "contribution")
            self.assertEqual((base, head), (common, git("rev-parse", "contribution")))
            self.assertEqual(hints.list_changed_skill_dirs(repo, base, head), ["skills/contribution"])
            self.assertIsNone(hints.resolve_skill_dir_for_path(repo, "skills/base-only/SKILL.md", head))

    def test_open_pr_skips_stale_inventory(self):
        with mock.patch.object(hints, "fetch_pr_head_ref", return_value="ref"), \
             mock.patch.object(hints, "review_range", return_value=("b" * 40, "c" * 40)), \
             mock.patch.object(hints, "list_changed_skill_dirs", side_effect=AssertionError):
            inventory = [{"number": 17, "headRefOid": "a" * 40, "baseRefOid": "b" * 40}]
            self.assertEqual(hints.discover_open_pr_skill_targets(ROOT, 1, 1, inventory), [])

    def test_urgency_score_ranks_evidenced_blocker_highest(self):
        low = hints.urgency_score(
            {"maintainer_priority": {"choice": "routine"}, "triage_bucket": {"choice": "no_evidenced_blocker"}},
        )
        high = hints.urgency_score(
            {
                "maintainer_priority": {"choice": "block_pending_evidence"},
                "triage_bucket": {"choice": "evidenced_policy_blocker"},
                "doc_security_red_flags": {"noul": 0.9},
            },
        )
        self.assertGreater(high, low)

    def test_call_jev_parses_response(self):
        payload = {
            "model": "jev-1.13.0",
            "answers": {
                "maintainer_priority": {"type": "choice", "choice": "routine"},
            },
            "usage": {"input_tokens": 100, "output_tokens": 10},
        }

        def fake_urlopen(req, timeout=0):
            self.assertIn(b"maintainer_priority", req.data)
            response = mock.Mock()
            response.read.return_value = json.dumps(payload).encode("utf-8")
            response.__enter__ = mock.Mock(return_value=response)
            response.__exit__ = mock.Mock(return_value=False)
            return response

        with mock.patch("jev_maintainer_hints.request.urlopen", fake_urlopen):
            result = hints.call_jev("token", "state", "jev-latest", 5.0)
        self.assertEqual(result["model"], "jev-1.13.0")

    def test_jev_cache_key_sensitive_to_all_inputs(self):
        base_kwargs = dict(
            model="jev-latest",
            skill_dir="skills/alpha",
            base_oid="a" * 40,
            head_oid="b" * 40,
            state="exact-state-content",
        )
        baseline = hints.compute_jev_cache_key(**base_kwargs)
        self.assertEqual(len(baseline), 64)
        for field, mutated in [
            ("model", "jev-other"),
            ("skill_dir", "skills/beta"),
            ("base_oid", "c" * 40),
            ("head_oid", "d" * 40),
            ("state", "exact-state-content-mutated"),
            ("questions", {"other": {"type": "noul"}}),
        ]:
            self.assertNotEqual(
                baseline,
                hints.compute_jev_cache_key(**{**base_kwargs, field: mutated}),
                f"cache key must change when {field} changes",
            )

    def test_jev_cache_roundtrip_and_negative_rejection(self):
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            cache_dir = Path(tmp) / "jev-cache"
            key = hints.compute_jev_cache_key(
                model="jev-latest",
                skill_dir="skills/alpha",
                base_oid="a" * 40,
                head_oid="b" * 40,
                state="state-v1",
            )
            response = {
                "model": "jev-1.13.0",
                "answers": {"maintainer_priority": {"choice": "routine"}},
                "usage": {"input_tokens": 50, "output_tokens": 5},
            }
            self.assertIsNone(hints.read_jev_cache(cache_dir, key))
            with self.assertRaises(ValueError):
                hints.write_jev_cache(cache_dir, key + "\n", response)
            self.assertFalse(cache_dir.exists())
            hints.write_jev_cache(cache_dir, key, response)
            self.assertEqual(hints.read_jev_cache(cache_dir, key), response)
            # Negative: invalid key rejected
            self.assertIsNone(hints.read_jev_cache(cache_dir, "../escape"))
            # Negative: tampered advisory_only=False rejected
            target = cache_dir / f"{key}.json"
            tampered = json.loads(target.read_text(encoding="utf-8"))
            tampered["advisory_only"] = False
            target.write_text(json.dumps(tampered), encoding="utf-8")
            self.assertIsNone(hints.read_jev_cache(cache_dir, key))
            # Negative: mismatched embedded cache_key rejected
            tampered["advisory_only"] = True
            tampered["cache_key"] = "0" * 64
            target.write_text(json.dumps(tampered), encoding="utf-8")
            self.assertIsNone(hints.read_jev_cache(cache_dir, key))

    @mock.patch.object(hints, "review_range", return_value=("b" * 40, "a" * 40))
    def test_shared_pr_inventory_avoids_gh_pr_list(self, _review_range):
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            inv_path = Path(tmp) / "prs.json"
            inv_path.write_text(
                json.dumps([
                    {"number": 77, "title": "Add skill", "body": "desc", "headRefOid": "a" * 40, "baseRefOid": "b" * 40},
                ]),
                encoding="utf-8",
            )
            loaded = hints.load_pr_inventory(inv_path, 10)
            self.assertEqual(len(loaded), 1)
            with mock.patch("jev_maintainer_hints.list_open_prs", side_effect=AssertionError("must not call gh pr list")), \
                 mock.patch("jev_maintainer_hints.fetch_pr_head_ref", return_value="refs/jev-maintainer/pr-77"), \
                 mock.patch("jev_maintainer_hints.list_changed_skill_dirs", return_value=["skills/demo"]):
                targets = hints.discover_open_pr_skill_targets(Path(tmp), 10, 5, pr_inventory=loaded)
            self.assertEqual(len(targets), 1)
            self.assertEqual(targets[0]["pr_number"], 77)
            self.assertEqual(targets[0]["skill_dir"], "skills/demo")


if __name__ == "__main__":
    unittest.main()
