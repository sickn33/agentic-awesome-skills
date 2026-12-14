"""Exercise cleanup triage using only disposable Git worktrees and temporary files."""
from pathlib import Path
import os
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from cleanup_audit import ancestors, audit


class CleanupChecks(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()
        self.later = time.time() + 30 * 86400
        self.addCleanup(patch.stopall)
        patch("cleanup_audit.time.time", return_value=self.later).start()
        patch.dict(os.environ, {"GIT_CONFIG_GLOBAL": "/dev/null", "GIT_CONFIG_NOSYSTEM": "1"}).start()

    def git(self, repo, *args):
        return subprocess.check_output(
            ["/usr/bin/git", "-C", repo, "-c", "user.name=Fixture",
             "-c", "user.email=fixture@example.invalid", *args],
            text=True, stderr=subprocess.PIPE,
        ).strip()

    def test_temporary_age_ownership_and_activity_evidence(self):
        for name in ("aas-unused", "aas-in-use", "aas-recent", "git-repository", "marketplace-backup-id",
                     "aa-unknown", "tmp_pack_leftover", "aas-kept"):
            (self.root / name).mkdir()
        old = self.root / "aas-unused" / "data"
        old.write_bytes(b"fixture" * 2048)
        recent = self.root / "aas-recent" / "still-writing"
        recent.touch()
        os.utime(recent, (self.later, self.later))
        self.git(self.root / "git-repository", "init")
        (self.root / "tmp.alias").symlink_to(self.root / "aas-unused")
        live = self.root / "aas-in-use" / "working.file"
        live.touch()
        with patch("cleanup_audit.open_paths", return_value=ancestors([live])):
            report = audit("temporaries", self.root, 7, 30, [self.root / "aas-kept" / "project"])
        items = {Path(row["path"]).name: row for row in report["items"]}
        self.assertEqual(items["aas-unused"]["status"], "candidate")
        self.assertGreater(items["aas-unused"]["allocated_file_bytes"], 0)
        self.assertEqual(items["aa-unknown"]["status"], "review")
        for name, reason in {
            "aas-in-use": "open_or_in_use",
            "aas-recent": "recent_activity",
            "git-repository": "git_metadata",
            "marketplace-backup-id": "backup_or_recovery",
            "tmp_pack_leftover": "live_state_or_git_pack",
            "tmp.alias": "indirect_path",
            "aas-kept": "keep_path",
        }.items():
            self.assertEqual(items[name]["status"], "protected")
            self.assertIn(reason, items[name]["reasons"])
        self.assertTrue(old.is_file())

        with patch("cleanup_audit.open_paths", return_value=None):
            selected = audit("temporaries", self.root, 7, 30, [], [old.parent])["items"]
        self.assertEqual(len(selected), 1)
        self.assertEqual(selected[0]["status"], "review")
        self.assertIn("open_files_unconfirmed", selected[0]["reasons"])

    def test_worktree_unpublished_dirty_ignored_and_locked(self):
        repo = self.root / "repo"
        repo.mkdir()
        self.git(repo, "init", "-b", "main")
        (repo / ".gitignore").write_text("cache/\n")
        (repo / "tracked").touch()
        self.git(repo, "add", ".")
        self.git(repo, "commit", "-m", "fixture")
        self.git(repo, "update-ref", "refs/remotes/origin/main", "HEAD")

        names = ("can remove", "unpublished", "dirty", "ignored", "locked", "live", "missing")
        for name in names:
            self.git(repo, "worktree", "add", "--detach", str(self.root / name))
        self.git(self.root / "unpublished", "commit", "--allow-empty", "-m", "unpublished fixture")
        (self.root / "dirty" / "tracked").write_text("modified")
        (self.root / "dirty" / "untracked").touch()
        (self.root / "ignored" / "cache").mkdir()
        (self.root / "ignored" / "cache" / "private").touch()
        self.git(repo, "worktree", "lock", str(self.root / "locked"))
        (self.root / "missing").rename(self.root / "relocated")
        # Give the missing synthetic record an expired prunable timestamp.
        registration = repo / ".git" / "worktrees" / "missing" / "gitdir"
        os.utime(registration, (1000000000, 1000000000))

        with patch("cleanup_audit.open_paths", return_value=ancestors([self.root / "live"])):
            report = audit("worktrees", repo, 7, 30, [])
        items = {Path(row["path"]).name: row for row in report["items"]}
        self.assertEqual(items["can remove"]["status"], "candidate")
        self.assertEqual(items["can remove"]["remote_tracking_ref"], "refs/remotes/origin/main")
        self.assertTrue(items["can remove"]["detached"])
        self.assertEqual(items["dirty"]["tracked"], 1)
        self.assertEqual(items["dirty"]["untracked"], 1)
        self.assertEqual(items["ignored"]["status"], "review")
        self.assertIn("ignored_files", items["ignored"]["reasons"])
        for name, reason in {
            "repo": "primary_worktree",
            "dirty": "local_changes",
            "unpublished": "head_not_in_remote_tracking_refs",
            "locked": "locked",
            "live": "open_or_in_use",
            "missing": "prunable",
        }.items():
            self.assertEqual(items[name]["status"], "protected")
            self.assertIn(reason, items[name]["reasons"])
        self.assertTrue((self.root / "can remove" / ".git").is_file())


if __name__ == "__main__":
    unittest.main()
