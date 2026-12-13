"""Static checks for bundled examples. Never import or run a skill."""
import ast
import csv
from datetime import datetime, timezone
import io
import json
from pathlib import Path
import re
import sys
import unittest


sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from _yaml_loader import safe_load

SKILLS = Path(__file__).resolve().parents[3] / "skills"


def source(name):
    return (SKILLS / name).read_text(encoding="utf-8")


def example(name, language, marker):
    text = source(name)
    blocks = re.findall(r"^`{3,}" + language + r"[ \t]*\n(.*?)^`{3,}[ \t]*$", text, re.S | re.M)
    return next(block for block in blocks if marker in block)


class BundledExamples(unittest.TestCase):
    def test_tables(self):
        cases = [
            ("access-matrix/SKILL.md", "Invoices & Billing", {}),
            ("gbp-local-seo-intent/SKILL.md", "Business description",
             {"Review Rating": "", "Review Date": ""}),
            ("accounting-software-selection/references/build-artifacts.md",
             "EVAL-EXAMPLE-001", {"Selection ID": ""}),
            ("code-of-conduct/SKILL.md", "EMP-EXAMPLE-001", {"Understood": "true"}),
        ]
        for name, marker, expected in cases:
            with self.subTest(name=name):
                data = example(name, "csv", marker)
                header, *rows = csv.reader(io.StringIO(data), strict=True)
                row = next(row for row in rows if marker in row)
                self.assertEqual(len(row), len(header))
                for field, value in expected.items():
                    self.assertEqual(row[header.index(field)], value)

    def test_module_headers(self):
        def header(name):
            block = example(name + "/SKILL.md", "csv", "Employee Name" if name in ("csv-manual-export", "spreadsheet-manual-build") else "")
            return next(csv.reader(io.StringIO(block), strict=True))

        for helper, owner in [("csv-manual-export", "expense-management"),
                              ("spreadsheet-manual-build", "leave-management")]:
            with self.subTest(helper=helper):
                self.assertEqual(header(helper), header(owner))
            for key in ("culture-retention", "health-wellness", "budget-cash-flow"):
                with self.subTest(helper=helper, module=key):
                    line = next(s for s in source(helper + "/SKILL.md").splitlines()
                                if "skills/" + key + "/SKILL.md" in s and " fields)" in s)
                    self.assertEqual(int(re.search(r"(\d+) fields", line)[1]), len(header(key)))

    def test_budget_table(self):
        text = source("budget-cash-flow/SKILL.md").split("## Field Reference", 1)[1]
        table = text.strip().split("\n\n", 1)[0]
        names = [s.split("|")[2].strip() for s in table.splitlines() if re.match(r"^\| \d+ ", s)]
        header = next(csv.reader(io.StringIO(example("budget-cash-flow/SKILL.md", "csv", ""))))
        self.assertCountEqual(names, header)

    def test_templates(self):
        for name, prefix in [("app-builder", "templates/"), ("app-builder/templates", "")]:
            with self.subTest(name=name):
                base = SKILLS / name
                links = re.findall(r"\]\(([^)]+/TEMPLATE\.md)\)", source(name + "/SKILL.md"))
                files = (base / prefix).glob("*/TEMPLATE.md")
                self.assertEqual(set(links), {p.relative_to(base).as_posix() for p in files})

    def test_reference_chains(self):
        for name in ("notion-manual-import", "sales-accounting",
                     "seo-directory-backlinks", "social-media-setup"):
            for p in (SKILLS / name / "references").glob("*.md"):
                for target in re.findall(r"\]\(([^):#]+\.md)\)", p.read_text(encoding="utf-8")):
                    with self.subTest(path=p, target=target):
                        self.assertTrue((p.parent / target).is_file())

    def test_module_index(self):
        path = "json-schema-manual/references/input-modules.md"
        for target in re.findall(r"`(references/[^\s`]+\.md)`", source(path)):
            self.assertTrue((SKILLS / "json-schema-manual" / target).is_file())

    def test_json_inputs(self):
        for name in ("seo-aeo-internal-linking", "seo-aeo-meta-description-generator"):
            with self.subTest(name=name):
                data = example(name + "/SKILL.md", "json", '"page_type"')
                self.assertIsInstance(json.loads(data), dict)

    def test_openapi_strings(self):
        doc = safe_load(example("c4-container/SKILL.md", "yaml", "openapi: 3.1.0"))
        operation = doc["paths"]["/api/resource"]["get"]
        for field in [doc["info"]["title"], doc["info"]["description"], operation["summary"],
                      operation["description"], operation["responses"]["200"]["description"]]:
            self.assertIsInstance(field, str)

    def test_workflow(self):
        block = example("pytest-skill/reference/playbook.md", "yaml", "test-results-")
        jobs = safe_load(block)["jobs"]
        steps = [step for job in jobs.values() for step in job["steps"]]
        self.assertTrue(any(step.get("with", {}).get("path") == "results.xml" for step in steps))

    def test_evidence_pack(self):
        block = example("boring-marketing-audience-research/SKILL.md", "yaml", "segment_signal:")
        self.assertIsInstance(safe_load(block)[0]["context"], str)

    def test_event_timestamps(self):
        block = example("videodb/reference/capture-reference.md", "jsonl", '"unix_ts"')
        for line in block.strip().splitlines():
            item = json.loads(line)
            utc = datetime.fromtimestamp(item["unix_ts"], timezone.utc)
            self.assertEqual(utc, datetime.fromisoformat(item["ts"].replace("Z", "+00:00")))

    def test_pdf_options(self):
        root = "2slides-ppt-generator/"
        tree = ast.parse(source(root + "scripts/create_pdf_slides.py"))
        calls = [node for node in ast.walk(tree) if isinstance(node, ast.Call)
                 and getattr(node.func, "attr", "") == "add_argument"]
        flags = {arg.value for node in calls for arg in node.args if isinstance(arg, ast.Constant)}
        default = next(kw.value.value for node in calls if node.args[0].value == "--content-detail"
                       for kw in node.keywords if kw.arg == "default")
        doc = source(root + "references/detailed-guide.md")
        row = next(line for line in doc.splitlines() if line.startswith("| `create_pdf_slides.py`"))
        documented = set(re.findall(r"--[a-z-]+", row.split("|")[2]))
        self.assertIn("--content", documented)
        self.assertFalse(documented - flags)
        block = example(root + "references/detailed-guide.md", "bash", "--design-style \"text\"")
        self.assertIn("default: " + default, next(x for x in block.splitlines() if x.startswith("--content-detail")))


if __name__ == "__main__":
    unittest.main()
