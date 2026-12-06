import importlib.util
import io
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

SCRIPTS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS))
spec = importlib.util.spec_from_file_location("corpus_inventory_fixture", SCRIPTS / "_corpus_inventory.py")
inventory_module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(inventory_module)

import generate_index
import plugin_compatibility
import validate_skills


def write_skill(directory, body=None):
    directory.mkdir(parents=True, exist_ok=True)
    skill = directory / "SKILL.md"
    if body is None:
        body = (
            f"---\r\nname: {directory.name}\r\ndescription: A fixture skill.\r\n"
            "risk: safe\r\nsource: self\r\n---\r\n## When to Use\r\nFor testing.\r\n"
        ).encode()
    skill.write_bytes(body)
    return skill


class CorpusInventoryTests(unittest.TestCase):
    def test_reads_once_lazily_and_keeps_raw_bytes(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "skills"
            skill = write_skill(root / "alpha", b"first\r\nsecond\rthird\n")
            inventory = inventory_module.CorpusInventory(root)
            with patch.object(inventory_module, "open", wraps=open, create=True) as read:
                (entry,) = inventory.skill_files(str(root))
                read.assert_not_called()
                self.assertEqual(entry.read_text(), "first\nsecond\nthird\n")
                self.assertEqual(entry.read_bytes(), b"first\r\nsecond\rthird\n")
                self.assertEqual(entry.read_text(), "first\nsecond\nthird\n")
                read.assert_called_once()
            skill.write_bytes(b"fresh\n")
            self.assertEqual(entry.read_text(), "first\nsecond\nthird\n")
            (fresh_entry,) = inventory_module.CorpusInventory(root).skill_files(root)
            self.assertEqual(fresh_entry.read_text(), "fresh\n")
            with self.assertRaisesRegex(ValueError, "belongs to"):
                inventory.skill_files(root.parent)

    def test_consumers_share_one_scan_and_keep_hidden_nested_and_symlink_rules(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "skills"
            primary = write_skill(root / "group" / "alpha")
            write_skill(root / ".disabled" / "invisible")
            linked = root / "linked"
            linked.mkdir()
            try:
                (linked / "SKILL.md").symlink_to(primary)
                (root / "linked-directory").symlink_to(primary.parent, target_is_directory=True)
            except OSError as error:
                self.skipTest(f"Symlinks unavailable: {error}")
            inventory = inventory_module.CorpusInventory(root)
            messages = io.StringIO()
            with patch.object(inventory_module.os, "walk", wraps=inventory_module.os.walk) as walk, \
                 patch.object(inventory_module, "open", wraps=open, create=True) as read, \
                 redirect_stdout(messages):
                report = plugin_compatibility.build_report(root, inventory=inventory)
                index = generate_index.generate_index(
                    str(root), root.parent / "index.json", compatibility_report=report, inventory=inventory
                )
                results = validate_skills.collect_validation_results(root, inventory=inventory)
            walk.assert_called_once()
            self.assertEqual(read.call_count, 2)
            self.assertEqual([skill["id"] for skill in report["skills"]], ["group/alpha", "linked"])
            self.assertEqual([(skill["id"], skill["path"]) for skill in index], [("alpha", "skills/group/alpha")])
            self.assertEqual(results["skill_count"], 2)
            self.assertEqual(results["errors"], [])
            self.assertEqual(results["warnings"], [
                f"⚠️  {Path('linked', 'SKILL.md')}: Skipping symlinked SKILL.md",
            ])
            self.assertIn(f"Skipping symlinked SKILL.md: {linked / 'SKILL.md'}", messages.getvalue())

    def test_read_errors_and_distinct_yaml_parsers_are_preserved(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "skills"
            write_skill(
                root / "alpha",
                b"---\nname: alpha\ndescription: @package\nrisk: safe\nsource: self\n---\n## When to Use\n",
            )
            write_skill(root / "bad-encoding", b"\xff")
            inventory = inventory_module.CorpusInventory(root)
            with redirect_stdout(io.StringIO()) as output:
                index = generate_index.generate_index(
                    str(root), root.parent / "index.json", compatibility_report={"skills": []}, inventory=inventory
                )
            self.assertEqual([(skill["id"], skill["description"]) for skill in index], [("alpha", "@package")])
            self.assertIn("Error reading", output.getvalue())
            results = validate_skills.collect_validation_results(root, inventory=inventory)
            self.assertEqual(len(results["errors"]), 2)
            self.assertTrue(any("Missing or malformed YAML" in error for error in results["errors"]))
            self.assertTrue(any("Unreadable file" in error for error in results["errors"]))
            with self.assertRaises(UnicodeDecodeError):
                plugin_compatibility.build_report(root, inventory=inventory)


if __name__ == "__main__":
    unittest.main()
