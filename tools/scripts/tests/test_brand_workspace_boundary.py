import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPTS = pathlib.Path(__file__).resolve().parents[3] / "skills/boring-marketing-start-here/scripts"


class BrandWorkspaceBoundaryTests(unittest.TestCase):
    def run_context(self, root, *args):
        return subprocess.run(
            [sys.executable, "-B", str(SCRIPTS / "brand_context.py"), "--root", str(root), *args],
            capture_output=True, text=True, timeout=5,
        )

    def test_explicit_and_active_slugs_stay_within_workspace(self):
        with tempfile.TemporaryDirectory() as folder:
            root = pathlib.Path(folder) / "workspace"
            brands = root / "brands"
            (brands / "demo").mkdir(parents=True)
            active = brands / "active"
            active.write_text("demo\n")
            self.assertEqual(self.run_context(root, "--dir").stdout.strip(), str(brands / "demo"))
            for slug in ("../outside", str(root.parent / "outside")):
                with self.subTest(slug=slug):
                    self.assertEqual(self.run_context(root, "--dir", "--brand", slug).returncode, 2)
                    active.write_text(slug)
                    self.assertEqual(self.run_context(root, "--dir").returncode, 2)

    def test_linked_context_and_unapproved_read_token_are_skipped(self):
        with tempfile.TemporaryDirectory() as folder:
            root = pathlib.Path(folder)
            brand = root / "brand"
            brand.mkdir()
            outside = root / "private.md"
            outside.write_text("PRIVATE-CANARY")
            (brand / "preferences.md").symlink_to(outside)
            (brand / "positioning.md").write_text("approved context")
            skill = root / "SKILL.md"
            skill.write_text("---\nreads: [../private, positioning]\n---\n")
            result = self.run_context(root, "--skill-file", str(skill))
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertNotIn("PRIVATE-CANARY", result.stdout)
            self.assertIn("approved context", result.stdout)


if __name__ == "__main__":
    unittest.main()
