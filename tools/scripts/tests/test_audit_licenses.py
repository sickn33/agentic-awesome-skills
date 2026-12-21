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
            self.assertEqual(result["skills"][0]["notices"], ["LICENSE"])
            self.assertEqual(result["skills"][1]["path"], "skills/example/child")

    def test_sharealike_attributions_retain_scope(self):
        rows = {r["path"]: r for r in audit(Path(__file__).resolve().parents[3])["skills"]}
        for sid in ("active-directory-attacks", "cloud-penetration-testing"):
            self.assertEqual(rows["skills/" + sid]["license"], "NOASSERTION")
            self.assertIn("MIT / CC-BY-SA", rows["skills/" + sid]["license_attribution"])
        for sid in ("sharp-edges", "constant-time-analysis", "devcontainer-setup"):
            row = rows["skills/" + sid]
            self.assertIn("CC-BY-SA-4.0", row["license_attribution"])
            self.assertIn("UPSTREAM-NOTICE.md", row["notices"])


if __name__ == "__main__":
    unittest.main()
