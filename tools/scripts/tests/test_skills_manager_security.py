import sys
import tempfile
import unittest
from pathlib import Path


TOOLS_SCRIPTS_DIR = Path(__file__).resolve().parents[1]
if str(TOOLS_SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_SCRIPTS_DIR))

import skills_manager


class SkillsManagerSecurityTests(unittest.TestCase):
    def test_rejects_path_traversal_skill_names(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            skills_manager.SKILLS_DIR = root / "skills"
            skills_manager.DISABLED_DIR = skills_manager.SKILLS_DIR / ".disabled"
            skills_manager.SKILLS_DIR.mkdir(parents=True)
            skills_manager.DISABLED_DIR.mkdir(parents=True)

            outside = root / "outside"
            outside.mkdir()
            escaped = skills_manager.DISABLED_DIR.parent / "escaped-skill"
            escaped.mkdir()

            self.assertFalse(skills_manager.enable_skill("../escaped-skill"))
            self.assertTrue(escaped.exists())

    def test_disable_rejects_existing_disabled_copy(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            skills_manager.SKILLS_DIR = root / "skills"
            skills_manager.DISABLED_DIR = skills_manager.SKILLS_DIR / ".disabled"
            active = skills_manager.SKILLS_DIR / "foo"
            disabled = skills_manager.DISABLED_DIR / "foo"
            active.mkdir(parents=True)
            disabled.mkdir(parents=True)
            (active / "SKILL.md").write_text("active")
            (disabled / "SKILL.md").write_text("existing disabled")

            self.assertFalse(skills_manager.disable_skill("foo"))
            self.assertTrue(active.exists())
            self.assertEqual((disabled / "SKILL.md").read_text(), "existing disabled")

    def test_disable_rejects_broken_symlink_placeholder(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            skills_manager.SKILLS_DIR = root / "skills"
            skills_manager.DISABLED_DIR = skills_manager.SKILLS_DIR / ".disabled"
            (skills_manager.SKILLS_DIR / "foo").mkdir(parents=True)
            skills_manager.DISABLED_DIR.mkdir(parents=True)
            (skills_manager.DISABLED_DIR / "foo").symlink_to(root / "missing")

            self.assertFalse(skills_manager.disable_skill("foo"))
            self.assertTrue((skills_manager.SKILLS_DIR / "foo").exists())
            self.assertTrue((skills_manager.DISABLED_DIR / "foo").is_symlink())

    def test_disable_rejects_symlink_before_resolution(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            skills_manager.SKILLS_DIR = root / "skills"
            skills_manager.DISABLED_DIR = skills_manager.SKILLS_DIR / ".disabled"
            skills_manager.SKILLS_DIR.mkdir(parents=True)
            skills_manager.DISABLED_DIR.mkdir(parents=True)
            real = root / "real-skill"
            real.mkdir()
            (real / "SKILL.md").write_text("real")
            (skills_manager.SKILLS_DIR / "foo").symlink_to(real)

            self.assertFalse(skills_manager.disable_skill("foo"))
            self.assertTrue((skills_manager.SKILLS_DIR / "foo").is_symlink())
            self.assertTrue((real / "SKILL.md").exists())
            self.assertFalse((skills_manager.DISABLED_DIR / "foo").exists())

    def test_enable_preserves_broken_active_symlink_placeholder(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            skills_manager.SKILLS_DIR = root / "skills"
            skills_manager.DISABLED_DIR = skills_manager.SKILLS_DIR / ".disabled"
            disabled = skills_manager.DISABLED_DIR / "foo"
            disabled.mkdir(parents=True)
            (disabled / "SKILL.md").write_text("disabled")
            (skills_manager.SKILLS_DIR / "foo").symlink_to(root / "missing")

            self.assertFalse(skills_manager.enable_skill("foo"))
            self.assertTrue((skills_manager.SKILLS_DIR / "foo").is_symlink())
            self.assertEqual((disabled / "SKILL.md").read_text(), "disabled")


    def test_disable_moves_active_skill(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            skills_manager.SKILLS_DIR = root / "skills"
            skills_manager.DISABLED_DIR = skills_manager.SKILLS_DIR / ".disabled"
            active = skills_manager.SKILLS_DIR / "foo"
            active.mkdir(parents=True)
            (active / "SKILL.md").write_text("active")

            self.assertTrue(skills_manager.disable_skill("foo"))
            self.assertFalse(active.exists())
            self.assertEqual(
                (skills_manager.DISABLED_DIR / "foo" / "SKILL.md").read_text(), "active"
            )

    def test_enable_rejects_symlinked_disabled_root(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            skills_manager.SKILLS_DIR = root / "skills"
            outside = root / "outside"
            skills_manager.SKILLS_DIR.mkdir(parents=True)
            outside.mkdir()
            disabled = outside / "foo"
            disabled.mkdir()
            (disabled / "SKILL.md").write_text("disabled")
            skills_manager.DISABLED_DIR = skills_manager.SKILLS_DIR / ".disabled"
            skills_manager.DISABLED_DIR.symlink_to(outside, target_is_directory=True)

            self.assertFalse(skills_manager.enable_skill("foo"))
            self.assertTrue(disabled.exists())
            self.assertFalse((skills_manager.SKILLS_DIR / "foo").exists())

    def test_disable_rejects_symlinked_disabled_root(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            skills_manager.SKILLS_DIR = root / "skills"
            outside = root / "outside"
            outside.mkdir()
            active = skills_manager.SKILLS_DIR / "foo"
            active.mkdir(parents=True)
            (active / "SKILL.md").write_text("active")
            skills_manager.DISABLED_DIR = skills_manager.SKILLS_DIR / ".disabled"
            skills_manager.DISABLED_DIR.symlink_to(outside, target_is_directory=True)

            self.assertFalse(skills_manager.disable_skill("foo"))
            self.assertTrue(active.exists())
            self.assertFalse((outside / "foo").exists())

    def test_rejects_symlinked_skills_root(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            real_skills = root / "real-skills"
            real_skills.mkdir()
            active = real_skills / "foo"
            active.mkdir()
            (active / "SKILL.md").write_text("active")
            skills_manager.SKILLS_DIR = root / "skills"
            skills_manager.SKILLS_DIR.symlink_to(real_skills, target_is_directory=True)
            skills_manager.DISABLED_DIR = skills_manager.SKILLS_DIR / ".disabled"

            self.assertFalse(skills_manager.disable_skill("foo"))
            self.assertTrue(active.exists())
            self.assertFalse((real_skills / ".disabled" / "foo").exists())

    def test_rejects_non_directory_sources(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            skills_manager.SKILLS_DIR = root / "skills"
            skills_manager.DISABLED_DIR = skills_manager.SKILLS_DIR / ".disabled"
            skills_manager.SKILLS_DIR.mkdir(parents=True)
            skills_manager.DISABLED_DIR.mkdir(parents=True)
            (skills_manager.DISABLED_DIR / "foo").write_text("not a directory")
            (skills_manager.SKILLS_DIR / "bar").write_text("not a directory")

            self.assertFalse(skills_manager.enable_skill("foo"))
            self.assertFalse(skills_manager.disable_skill("bar"))
            self.assertTrue((skills_manager.DISABLED_DIR / "foo").is_file())
            self.assertTrue((skills_manager.SKILLS_DIR / "bar").is_file())

    def test_rejects_nested_skill_names(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            skills_manager.SKILLS_DIR = root / "skills"
            skills_manager.DISABLED_DIR = skills_manager.SKILLS_DIR / ".disabled"
            (skills_manager.DISABLED_DIR / "nested" / "foo").mkdir(parents=True)
            (skills_manager.SKILLS_DIR / "nested" / "bar").mkdir(parents=True)

            self.assertFalse(skills_manager.enable_skill("nested/foo"))
            self.assertFalse(skills_manager.disable_skill("nested/bar"))
            self.assertTrue((skills_manager.DISABLED_DIR / "nested" / "foo").exists())
            self.assertTrue((skills_manager.SKILLS_DIR / "nested" / "bar").exists())


if __name__ == "__main__":
    unittest.main()
