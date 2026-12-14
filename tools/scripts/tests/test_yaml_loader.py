import sys
import unittest
from pathlib import Path
from unittest.mock import patch

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from _yaml_loader import safe_load


class SafeLoadTests(unittest.TestCase):
    def test_values_and_types(self):
        text = """
values: [null, true, off, 42, 3.14, '42', 2026-03-15, 2026-03-15T12:34:56+02:00]
unicode: 'caffè 東京 🚀'
duplicate: first
duplicate: last
"""
        expected = yaml.load(text, Loader=yaml.SafeLoader)
        with patch.object(yaml, "load", wraps=yaml.load) as load:
            actual = safe_load(text)
            load.assert_called_once_with(text, Loader=getattr(yaml, "CSafeLoader", yaml.SafeLoader))
        self.assertEqual(actual, expected)
        self.assertEqual(list(map(type, actual["values"])), list(map(type, expected["values"])))

    def test_errors_match_safe_loader(self):
        for text in ("key: [open", "key:\tvalue", "key: !unknown value", "a: 1\n---\nb: 2"):
            with self.subTest(text=text):
                with self.assertRaises(yaml.YAMLError) as expected:
                    yaml.load(text, Loader=yaml.SafeLoader)
                with self.assertRaises(type(expected.exception)) as actual:
                    safe_load(text)
                self.assertEqual(str(actual.exception), str(expected.exception))

    def test_without_libyaml(self):
        with patch.object(yaml, "CSafeLoader", create=True):
            del yaml.CSafeLoader
            self.assertEqual(safe_load("key: true"), {"key": True})
            with self.assertRaises(yaml.YAMLError):
                safe_load("key: [")


if __name__ == "__main__":
    unittest.main()
