import importlib.util
import json
import sys
import tempfile
import unittest
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[3]
TOOLS_SCRIPTS_DIR = REPO_ROOT / "tools" / "scripts"
if str(TOOLS_SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_SCRIPTS_DIR))


def load_module(relative_path: str, module_name: str):
    module_path = REPO_ROOT / relative_path
    spec = importlib.util.spec_from_file_location(module_name, module_path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    sys.modules[module_name] = module
    spec.loader.exec_module(module)
    return module


warning_budget = load_module(
    "tools/scripts/check_validation_warning_budget.py",
    "check_validation_warning_budget_test",
)


class ValidationWarningBudgetTests(unittest.TestCase):
    def test_warning_budget_passes_when_actual_matches_budget(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            (root / "tools" / "config").mkdir(parents=True)
            (root / "skills" / "example-skill").mkdir(parents=True)
            (root / "tools" / "config" / "validation-budget.json").write_text(
                json.dumps({"maxWarnings": 1}),
                encoding="utf-8",
            )
            (root / "skills" / "example-skill" / "SKILL.md").write_text(
                """---
name: example-skill
description: Example skill
risk: safe
source: community
---

# Example Skill
""",
                encoding="utf-8",
            )

            summary = warning_budget.check_warning_budget(root)

            self.assertEqual(summary["actual"], 1)
            self.assertEqual(summary["max"], 1)
            self.assertTrue(summary["within_budget"])

    def test_warning_budget_fails_when_actual_exceeds_budget(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            (root / "tools" / "config").mkdir(parents=True)
            (root / "skills" / "example-skill").mkdir(parents=True)
            (root / "tools" / "config" / "validation-budget.json").write_text(
                json.dumps({"maxWarnings": 0}),
                encoding="utf-8",
            )
            (root / "skills" / "example-skill" / "SKILL.md").write_text(
                """---
name: example-skill
description: Example skill
risk: safe
source: community
---

# Example Skill
""",
                encoding="utf-8",
            )

            summary = warning_budget.check_warning_budget(root)

            self.assertEqual(summary["actual"], 1)
            self.assertEqual(summary["max"], 0)
            self.assertFalse(summary["within_budget"])

    def test_warning_budget_ignores_missing_date_added_advisories(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            (root / "tools" / "config").mkdir(parents=True)
            (root / "skills" / "example-skill").mkdir(parents=True)
            (root / "tools" / "config" / "validation-budget.json").write_text(
                json.dumps({"maxWarnings": 0}),
                encoding="utf-8",
            )
            (root / "skills" / "example-skill" / "SKILL.md").write_text(
                """---
name: example-skill
description: Example skill
risk: safe
source: community
---

# Example Skill

## When to Use
- Testing warning-budget behavior.
""",
                encoding="utf-8",
            )

            summary = warning_budget.check_warning_budget(root)

            self.assertEqual(summary["actual"], 0)
            self.assertEqual(summary["max"], 0)
            self.assertTrue(summary["within_budget"])

    def test_unified_validate_and_warning_budget_equivalence_and_fail_closed(self):
        import validate_skills as validator
        from unittest.mock import patch

        cases = [
            ("within_budget", 1, True, True, True),
            ("over_budget", 0, True, False, False),
            ("validation_error_within_budget", 5, False, True, False),
        ]
        for label, max_warnings, valid_skill, expected_budget_only, expected_unified in cases:
            with self.subTest(label=label), tempfile.TemporaryDirectory() as temp_dir:
                root = Path(temp_dir)
                (root / "tools" / "config").mkdir(parents=True)
                (root / "skills" / "example-skill").mkdir(parents=True)
                (root / "tools" / "config" / "validation-budget.json").write_text(
                    json.dumps({"maxWarnings": max_warnings}),
                    encoding="utf-8",
                )
                name_field = "example-skill" if valid_skill else "wrong-name"
                (root / "skills" / "example-skill" / "SKILL.md").write_text(
                    f"---\nname: {name_field}\ndescription: Example skill\nrisk: safe\nsource: community\n---\n\n# Example Skill\n",
                    encoding="utf-8",
                )

                separate_ok = validator.validate_skills(str(root / "skills"), strict_mode=False)
                budget_ok = warning_budget.check_warning_budget(root)["within_budget"]
                self.assertEqual(budget_ok, expected_budget_only)

                with patch.object(
                    validator,
                    "collect_validation_results",
                    wraps=validator.collect_validation_results,
                ) as spy:
                    unified_ok = validator.validate_skills(
                        str(root / "skills"),
                        strict_mode=False,
                        check_warning_budget=True,
                        base_dir=str(root),
                    )
                    self.assertEqual(spy.call_count, 1)

                self.assertEqual(unified_ok, expected_unified)
                self.assertEqual(unified_ok, separate_ok and budget_ok)

    def test_unified_validate_fails_closed_on_strict_or_missing_budget(self):
        import validate_skills as validator

        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            (root / "skills" / "example-skill").mkdir(parents=True)
            (root / "skills" / "example-skill" / "SKILL.md").write_text(
                "---\nname: example-skill\ndescription: Example skill\nrisk: safe\nsource: community\n---\n\n## When to Use\n- Test.\n",
                encoding="utf-8",
            )
            with self.assertRaises(ValueError):
                validator.validate_skills(str(root / "skills"), strict_mode=True, check_warning_budget=True, base_dir=str(root))
            with self.assertRaises(FileNotFoundError):
                validator.validate_skills(str(root / "skills"), strict_mode=False, check_warning_budget=True, base_dir=str(root))


if __name__ == "__main__":
    unittest.main()
