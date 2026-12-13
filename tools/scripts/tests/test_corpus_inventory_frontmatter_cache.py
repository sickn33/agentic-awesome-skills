import io
import sys
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import generate_index
import plugin_compatibility
from _corpus_inventory import CorpusInventory
from _yaml_loader import safe_load


class FrontmatterCacheTests(unittest.TestCase):
    def setUp(self):
        self.inventory = CorpusInventory("skills")

    def test_consumers_share_one_parse(self):
        content = "---\nname: example\n---\n"
        loader = Mock(wraps=safe_load)
        with patch.object(plugin_compatibility, "safe_load", loader), patch.object(generate_index, "safe_load", loader):
            for module in (plugin_compatibility, generate_index):
                self.assertEqual(module.parse_frontmatter(content, inventory=self.inventory), {"name": "example"})
        loader.assert_called_once_with("name: example")

    def test_nested_mutation_and_parser_isolation(self):
        text = "items: [one]"
        load = self.inventory.load_frontmatter
        load(text, safe_load)["items"].append("two")
        self.assertEqual(load(text, safe_load), {"items": ["one"]})
        self.assertEqual(load(text, str), text)

    def test_sanitized_input_is_distinct(self):
        content = "---\nname: user@example.org # comment\n---\n"
        self.assertEqual(plugin_compatibility.parse_frontmatter(content, inventory=self.inventory)["name"],
                         "user@example.org")
        self.assertEqual(generate_index.parse_frontmatter(content, inventory=self.inventory)["name"],
                         "user@example.org # comment")

    def test_malformed_yaml_and_delimiter_parity(self):
        for content in ("---\nname: [\n---\n", "---\nname: x\n---suffix\n", "---\nname: x---\n"):
            for module in (plugin_compatibility, generate_index):
                with self.subTest(content=content, module=module.__name__):
                    with redirect_stdout(io.StringIO()) as baseline:
                        expected = module.parse_frontmatter(content)
                    with redirect_stdout(io.StringIO()) as cached:
                        actual = module.parse_frontmatter(content, inventory=self.inventory)
                    self.assertEqual((actual, cached.getvalue()), (expected, baseline.getvalue()))
