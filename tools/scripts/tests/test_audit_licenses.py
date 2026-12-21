import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from audit_licenses import audit


class LicenseInventoryTests(unittest.TestCase):
    def test_import_metadata_and_notices_never_grant_a_license(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "data").mkdir()
            (root / "data/source-credits.json").write_text(json.dumps({"imports": {
                "example": {"license": "MIT"}, "example/child": {"license": "MIT"},
            }}))
            skill = root / "skills/example"
            (skill / "child").mkdir(parents=True)
            (skill / "SKILL.md").write_text("---\nname: example\nsource: self\n---\n")
            (skill / "LICENSE").write_text("Review the full terms.")
            (skill / "child/SKILL.md").write_text("---\nname: child\nlicense: Apache-2.0\n---\n")
            result = audit(root)
            self.assertEqual(result["counts"], {"unresolved": 1, "discrepancy": 1})
            self.assertEqual(result["skills"][0]["license"], "NOASSERTION")
            self.assertFalse(result["skills"][0]["license_in_frontmatter"])
            self.assertEqual(result["skills"][0]["notices"], ["LICENSE"])
            self.assertEqual(result["skills"][1]["path"], "skills/example/child")

    def test_explicit_holds_do_not_become_declarations(self):
        rows = {r["path"]: r for r in audit(Path(__file__).resolve().parents[3])["skills"]}
        for sid in ("product-manager", "loki-mode", "fix-review"):
            row = rows["skills/" + sid]
            self.assertTrue(row["license_in_frontmatter"])
            self.assertEqual(row["license"], "NOASSERTION")
            self.assertEqual(row["status"], "unresolved")
            self.assertTrue(row["license_source"].startswith("https://"))
        self.assertIn("CC-BY-NC-SA-4.0", rows["skills/product-manager"]["license_attribution"])
        self.assertIn("GPL", rows["skills/loki-mode"]["license_attribution"])
        self.assertIn("CC-BY-SA-4.0", rows["skills/fix-review"]["license_attribution"])

        workflow = rows["skills/libreoffice/calc"]
        self.assertTrue(workflow["license_in_frontmatter"])
        self.assertEqual(workflow["license"], "MIT")
        self.assertIn("munir-abbasi", workflow["license_attribution"])
        self.assertIn("LICENSE", workflow["notices"])
        self.assertEqual(rows["skills/game-development/engine-selection"]["license"], "CC-BY-4.0")

    def test_contributions_and_preserved_sources_keep_distinct_terms(self):
        root = Path(__file__).resolve().parents[3]
        rows = {r["path"]: r for r in audit(root)["skills"]}
        for sid, terms, credit in (
            ("007", "MIT", "renat"),
            ("agent-squad", "CC-BY-4.0", "Prince-1652"),
            ("planning-with-files", "MIT", "Ahmad Adi"),
            ("makepad-deployment", "MIT", "Project Robius"),
            ("chat-widget", "MIT", "Josh Pigford"),
            ("git-pushing", "Apache-2.0", "mhattingpete"),
            ("kaizen", "GPL-3.0-only", "NeoLabHQ"),
        ):
            with self.subTest(sid=sid):
                row = rows["skills/" + sid]
                self.assertEqual(row["license"], terms)
                self.assertIn(credit, row["license_attribution"])
                self.assertRegex(row["license_source"], r"/blob/[0-9a-f]{40}/LICENSE(?:-CONTENT)?$")
                if terms != "CC-BY-4.0":
                    self.assertIn("LICENSE", row["notices"])
        self.assertIn("UPSTREAM-NOTICE.md", rows["skills/kaizen"]["notices"])
        self.assertIn("ProgramadorBrasil", rows["skills/007"]["license_attribution"])
        self.assertIn("Project Robius", (root / "skills/makepad-deployment/LICENSE").read_text())

    def test_later_notice_does_not_clear_an_earlier_import(self):
        rows = {r["path"]: r for r in audit(Path(__file__).resolve().parents[3])["skills"]}
        original = rows["skills/last30days"]
        self.assertEqual(original["license"], "NOASSERTION")
        self.assertIn("LICENSE", original["notices"])
        self.assertIn("predates", original["license_attribution"])
        for sid in ("remotion-create", "claude-d3js-skill", "doc-coauthoring"):
            row = rows["skills/" + sid]
            self.assertEqual(row["status"], "unresolved")
            self.assertIn("issue #", row["license_attribution"])

    def test_sharealike_attributions_retain_scope(self):
        rows = {r["path"]: r for r in audit(Path(__file__).resolve().parents[3])["skills"]}
        for sid in ("active-directory-attacks", "cloud-penetration-testing"):
            self.assertEqual(rows["skills/" + sid]["license"], "NOASSERTION")
            self.assertIn("MIT / CC-BY-SA", rows["skills/" + sid]["license_attribution"])
        for sid in ("sharp-edges", "constant-time-analysis", "devcontainer-setup"):
            row = rows["skills/" + sid]
            self.assertEqual(row["license"], "CC-BY-SA-4.0")
            self.assertIn("/trailofbits/skills/blob/", row["license_source"])
            self.assertIn("LICENSE", row["notices"])
            self.assertIn("CC-BY-SA-4.0", row["license_attribution"])
            self.assertIn("UPSTREAM-NOTICE.md", row["notices"])

        translated = rows["skills/vscode-extension-guide-en"]
        self.assertEqual(translated["license"], "CC-BY-NC-SA-4.0")
        self.assertIn("LICENSE", translated["notices"])
        self.assertIn("aktsmm", translated["license_attribution"])

    def test_declared_terms_follow_the_guide_and_its_revision(self):
        rows = {r["path"]: r for r in audit(Path(__file__).resolve().parents[3])["skills"]}
        automation = rows["skills/activecampaign-automation"]
        self.assertEqual(automation["license"], "Apache-2.0")
        self.assertIn("activecampaign-automation/SKILL.md", automation["license_attribution"])
        self.assertIn("LICENSE", automation["notices"])
        original = rows["skills/odoo-accounting-setup"]
        self.assertEqual(original["license"], "MIT")
        self.assertTrue(original["license_source"].endswith("/LICENSE"))
        self.assertIn("LICENSE", original["notices"])
        service_guide = rows["skills/cloro-mcp"]
        self.assertEqual(service_guide["license"], "CC-BY-4.0")
        self.assertTrue(service_guide["license_source"].endswith("/LICENSE-CONTENT"))
        self.assertIn("PR #2293", service_guide["license_attribution"])

    def test_replacements_preserve_earlier_notices_and_current_source(self):
        rows = {r["path"]: r for r in audit(Path(__file__).resolve().parents[3])["skills"]}
        creator = rows["skills/skill-creator"]
        self.assertEqual(creator["license"], "MIT")
        self.assertTrue({"LICENSE", "LICENSE.txt"}.issubset(creator["notices"]))
        self.assertIn("Apache-2.0", creator["license_attribution"])
        for sid, source in (("prompt-engineer", "ericgandrade/agentic-sdlc"),
                            ("stripe-integration", "rmyndharis/antigravity-skills")):
            row = rows["skills/" + sid]
            self.assertEqual(row["import_source"], source)
            self.assertEqual(row["license"], "MIT")
            self.assertIn(source, row["license_source"])


if __name__ == "__main__":
    unittest.main()
