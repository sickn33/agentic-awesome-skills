import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPTS = Path(__file__).resolve().parents[1]
VALIDATOR = "validate_skills.py"
BUDGET = "check_validation_warning_budget.py"
ONE_WARNING = """---
name: example-skill
description: Example skill
risk: safe
source: community
---
# Example Skill
"""


class SinglePassValidationBudgetTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        for marker in ("package.json", "README.md"):
            (self.root / marker).touch()
        self.skill = self.root / "skills/example-skill/SKILL.md"
        self.skill.parent.mkdir(parents=True)
        self.budget = self.root / "tools/config/validation-budget.json"
        self.budget.parent.mkdir(parents=True)
        for script in (VALIDATOR, BUDGET):
            shutil.copyfile(SCRIPTS / script, self.root / script)

    def cli(self, *args):
        return subprocess.run(
            [sys.executable, *args], cwd=self.root, capture_output=True, encoding="utf-8",
            env={**os.environ, "PYTHONPATH": str(SCRIPTS), "PYTHONUTF8": "1"},
        )

    def test_budget_boundaries_and_errors_match_separate_commands(self):
        self.skill.write_text(ONE_WARNING, encoding="utf-8")
        for maximum, expected in [(2, 0), (1, 0), (0, 1), (-1, 1)]:
            with self.subTest(maximum=maximum):
                self.budget.write_text(json.dumps({"maxWarnings": maximum}), encoding="utf-8")
                validation = self.cli(VALIDATOR)
                self.assertEqual(validation.returncode, 0, validation.stderr)
                separate = self.cli(BUDGET)
                combined = self.cli(VALIDATOR, "--check-warning-budget")
                self.assertEqual(separate.returncode, expected, separate.stderr)
                self.assertEqual(combined.returncode, separate.returncode, combined.stderr)
                if maximum >= 0:
                    self.assertIn(f"1/{maximum}", separate.stdout)
                    self.assertIn(separate.stdout.strip(), combined.stdout)

    def test_critical_error_stops_before_missing_budget(self):
        self.skill.write_text("# Missing frontmatter", encoding="utf-8")
        separate = self.cli(VALIDATOR)
        combined = self.cli(VALIDATOR, "--check-warning-budget")
        self.assertEqual(separate.returncode, 1)
        self.assertIn("Critical Errors", separate.stdout)
        self.assertEqual(combined.returncode, separate.returncode)
        self.assertEqual(combined.stdout, separate.stdout)


if __name__ == "__main__":
    unittest.main()
