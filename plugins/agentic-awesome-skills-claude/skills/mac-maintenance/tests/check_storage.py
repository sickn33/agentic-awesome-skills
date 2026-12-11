"""Run on macOS with python3 tests/check_storage.py. Uses synthetic files only."""
from pathlib import Path
import json
import os
import subprocess
import tempfile
import unittest

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"


def call(script, *args):
    return subprocess.check_output(["python3", SCRIPTS / script, *map(str, args)], text=True)


class StorageChecks(unittest.TestCase):
    def test_report_and_delta(self):
        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp).resolve()
            root = work / "scan"
            root.mkdir()
            f = root / "<test>"
            f.write_bytes(os.urandom(65536))
            os.link(f, root / "linked")
            (root / "escape").symlink_to(work)
            snap, page = work / "baseline", work / "report.html"
            call("survey.py", root, "--snapshot", snap, "--html", page)
            report = json.loads(snap.read_text())
            self.assertEqual(sum(report["allocated_file_bytes"].values()), f.stat().st_blocks * 512)
            self.assertEqual(snap.stat().st_mode & 0o777, 0o600)
            self.assertIn("&lt;test&gt;", page.read_text())
            (root / "growth").write_bytes(os.urandom(32768))
            changes = json.loads(call("survey.py", root, "--compare", snap))["changes"]
            self.assertEqual(changes, [["growth", (root / "growth").stat().st_blocks * 512]])
            for args in [(root, "--snapshot", snap), (work, "--compare", snap)]:
                with self.assertRaises(subprocess.CalledProcessError):
                    call("survey.py", *args)

    def test_catalog(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            for folder in (".ssh", ".ollama/models", "Library/Caches/pip"):
                (root / folder).mkdir(parents=True)
                (root / folder / "example").write_bytes(os.urandom(16384))
            (root / ".aws").symlink_to(root / ".ssh")
            rows = {Path(row["path"]).relative_to(root).as_posix(): row for row in
                    json.loads(call("catalog.py", "--home", root))}
            for folder, tier in [(".ssh", "protected"), (".ollama/models", "review"),
                                 ("Library/Caches/pip", "regenerable")]:
                self.assertEqual(rows[folder]["kind"], tier)
                self.assertGreater(rows[folder]["allocated_bytes"], 0)
            self.assertEqual(rows[".aws"]["status"], "skipped_symlink")


if __name__ == "__main__":
    unittest.main()
