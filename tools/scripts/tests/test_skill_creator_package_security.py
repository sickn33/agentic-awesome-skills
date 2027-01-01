import importlib.util
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]
TOOLS_TESTS_DIR = REPO_ROOT / "tools" / "scripts" / "tests"
SKILL_CREATOR_SCRIPTS = REPO_ROOT / "skills" / "skill-creator" / "scripts"
for path in (TOOLS_TESTS_DIR, SKILL_CREATOR_SCRIPTS):
    if str(path) not in sys.path:
        sys.path.insert(0, str(path))

from symlink_test_utils import symlink_or_skip


def load_package_skill():
    module_path = SKILL_CREATOR_SCRIPTS / "package_skill.py"
    spec = importlib.util.spec_from_file_location("skill_creator_package_skill", module_path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


class SkillCreatorPackageSecurityTests(unittest.TestCase):
    def test_should_include_rejects_symlinks(self):
        module = load_package_skill()

        with tempfile.TemporaryDirectory() as temp_dir:
            temp_path = Path(temp_dir)
            skill_dir = temp_path / "skill"
            outside = temp_path / "outside.txt"
            skill_dir.mkdir()
            outside.write_text("secret", encoding="utf-8")
            symlink = skill_dir / "leak.txt"
            symlink_or_skip(self, outside, symlink)

            self.assertFalse(module.should_include(symlink, skill_dir))

    def test_only_regular_single_link_sources_are_included(self):
        module = load_package_skill()
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            for filename in (".ENV.local", ".npmrc", "id_ed25519", "dist/cache", "build/out"):
                path = root / filename
                path.parent.mkdir(exist_ok=True)
                path.write_bytes(b"fixture")
                self.assertFalse(module.should_include(path, root), filename)
            sample = root / "example.md"
            sample.write_bytes(b"example")
            self.assertTrue(module.should_include(sample, root))
            linked = root / "linked.md"
            try:
                linked.hardlink_to(sample)
            except OSError as error:
                self.skipTest(f"hard links unavailable: {error}")
            self.assertFalse(module.should_include(linked, root))

    def test_invalid_archive_destination_creates_no_directories(self):
        module = load_package_skill()
        with tempfile.TemporaryDirectory(dir=Path.cwd()) as temp_dir:
            skill = Path(temp_dir) / "example"
            skill.mkdir()
            (skill / "SKILL.md").write_text("---\nname: example\ndescription: Example\n---\n", encoding="utf-8")
            output = skill / "nested"
            with self.assertRaisesRegex(ValueError, "outside the skill"):
                module.package_skill(skill, output)
            self.assertFalse(output.exists())


if __name__ == "__main__":
    unittest.main()
