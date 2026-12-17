import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SOURCE_SCRIPT = Path(__file__).resolve().parents[1] / "skills_manager.py"


class SkillsManagerCliLayoutTests(unittest.TestCase):
    def setUp(self):
        self._temp_dir = tempfile.TemporaryDirectory()
        self.root = Path(self._temp_dir.name)
        self.addCleanup(self._temp_dir.cleanup)
        tools_scripts = self.root / "tools" / "scripts"
        tools_scripts.mkdir(parents=True)
        self.script = tools_scripts / "skills_manager.py"
        shutil.copy2(SOURCE_SCRIPT, self.script)
        self.skills_dir = self.root / "skills"
        self.disabled_dir = self.skills_dir / ".disabled"
        self.skills_dir.mkdir()
        self.disabled_dir.mkdir()

    def run_cli(self, *args):
        return subprocess.run(
            [sys.executable, str(self.script), *args],
            cwd=self.root,
            capture_output=True,
            text=True,
        )

    def make_skill(self, base, name, content):
        skill_dir = base / name
        skill_dir.mkdir(parents=True, exist_ok=True)
        (skill_dir / "SKILL.md").write_text(content)
        return skill_dir

    def test_cli_uses_repository_skills_directory(self):
        self.make_skill(self.skills_dir, "listed-skill", "active")

        result = self.run_cli("list")

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("listed-skill", result.stdout)
        self.assertIn("Total: 1 skills", result.stdout)

    def test_cli_disable_and_enable_round_trip_in_fixture_layout(self):
        active = self.make_skill(self.skills_dir, "foo", "active")

        disabled_result = self.run_cli("disable", "foo")
        self.assertEqual(disabled_result.returncode, 0, disabled_result.stderr)
        self.assertFalse(active.exists())
        self.assertEqual(
            (self.disabled_dir / "foo" / "SKILL.md").read_text(), "active"
        )

        enabled_result = self.run_cli("enable", "foo")
        self.assertEqual(enabled_result.returncode, 0, enabled_result.stderr)
        self.assertFalse((self.disabled_dir / "foo").exists())
        self.assertEqual(
            (self.skills_dir / "foo" / "SKILL.md").read_text(), "active"
        )

    def test_cli_disable_preserves_existing_disabled_copy(self):
        active = self.make_skill(self.skills_dir, "foo", "active")
        disabled = self.make_skill(self.disabled_dir, "foo", "existing disabled")

        result = self.run_cli("disable", "foo")

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("already disabled", result.stdout)
        self.assertEqual((active / "SKILL.md").read_text(), "active")
        self.assertEqual((disabled / "SKILL.md").read_text(), "existing disabled")


if __name__ == "__main__":
    unittest.main()
