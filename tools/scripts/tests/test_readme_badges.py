import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools/scripts"))
import readme_badges as badges


class BadgeTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        (self.root / "assets").mkdir()
        self.readme = self.root / "README.md"
        shutil.copy(ROOT / "README.md", self.readme)
        mixed = json.loads((ROOT / "tools/config/generated-files.json").read_text())["mixedFiles"]
        for name in ("community", "topic", "research"):
            for theme in ("light", "dark"):
                path = f"assets/{name}-{theme}.svg"
                shutil.copy(ROOT / path, self.root / path)
                if name != "research":
                    self.assertIn(path, mixed)

    def snapshot(self):
        return {p: p.read_bytes() for p in self.root.rglob("*") if p.is_file()}

    def refresh(self, count, result, dry_run=False):
        with patch.object(badges, "fetch_json", side_effect=[
            {"contributors": {"contributorCount": count}}, result
        ]):
            badges.refresh_badges(self.root, dry_run)

    def test_rounding_rank_alt_text_and_idempotence(self):
        before = self.snapshot()
        result = {"incomplete_results": False, "items": [
            {"full_name": "other/repo"}, {"full_name": badges.GITHUB_REPO}
        ]}
        self.refresh(709, result, dry_run=True)
        self.assertEqual(before, self.snapshot())
        self.refresh(709, result)
        after = self.snapshot()
        for name, label in (("topic", "Skill Library #2"), ("community", "700+ Contributors")):
            self.assertIn(label, self.readme.read_text())
            for theme in ("dark", "light"):
                self.assertEqual((self.root / f"assets/{name}-{theme}.svg").read_text().count(label), 2)
        for path in after:
            if "research" in path.name:
                self.assertEqual(after[path], before[path])
        self.assertIn('alt="Academic Research"', self.readme.read_text())
        self.refresh(700, result)
        self.assertEqual(after, self.snapshot())

    def test_unavailable_or_invalid_data_preserves_values(self):
        before = self.snapshot()
        self.refresh(0, TimeoutError())
        self.refresh("bad", {"incomplete_results": True})
        self.assertEqual(before, self.snapshot())

    def test_rank_removal_and_independent_refresh(self):
        self.refresh(692, {"incomplete_results": False, "items": [{"full_name": "a/b"}], "total_count": 1})
        self.assertIn('Skill Library" src=', self.readme.read_text())
        self.refresh(820, TimeoutError())
        self.assertIn("820+ Contributors", self.readme.read_text())

    def test_invalid_template_does_not_partially_update(self):
        (self.root / "assets/community-dark.svg").write_text("<svg/>")
        before = self.snapshot()
        with self.assertRaises(ValueError):
            self.refresh(999, {})
        self.assertEqual(before, self.snapshot())
