import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from sync_source_credits import (load_ledger, render_sections, update_readme,
                                 import_metadata, refresh_imports, import_text, validate_imports)
from check_readme_credits import extract_credit_repos
class SourceCreditTest(unittest.TestCase):
    def setUp(self):
        self.ledger={"schemaVersion":1,"sections":{"official":"- [Legacy](https://github.com/Owner/Legacy): Original detail.","community":"- [Old](https://github.com/Owner/Old): Original detail."}}
    def test_preserves_legacy_and_adds_reviewed_metadata(self):
        metadata={"source_repo":"New/Source","source_type":"official"}
        sections=render_sections(self.ledger,[("example",metadata),("second",metadata)])
        self.assertIn(self.ledger["sections"]["official"],sections["official"])
        self.assertEqual(sections["official"].count("https://github.com/new/source"),1)
        self.assertIn("`example`, `second`",sections["official"])
        self.assertEqual(render_sections(self.ledger,[("second",metadata),("example",metadata)]),sections)
    def test_self_not_credited_as_external(self):
        self.assertEqual(render_sections(self.ledger,[("self",{"source":"self","source_repo":"owner/self"})]),self.ledger["sections"])
    def test_invalid_metadata_fails_closed(self):
        for metadata in [{"source_repo":"javascript:evil"},{"source_repo":"owner/repo","source_type":"invalid"}]:
            with self.assertRaises(ValueError):render_sections(self.ledger,[("example",metadata)])
        with self.assertRaises(ValueError):render_sections(self.ledger,[("bad`",{"source_repo":"owner/repo"})])
        with self.assertRaises(ValueError):load_ledger('{"schemaVersion":2}')
    def test_idempotent_sections_only(self):
        text="Before\n### Official Sources\n\nold\n</details>\nMiddle\n### Community Contributors\n\nold\n</details>\nAfter"
        generated=update_readme(text,self.ledger["sections"])
        self.assertEqual(update_readme(generated,self.ledger["sections"]),generated)
        self.assertTrue(generated.startswith("Before\n"));self.assertTrue(generated.endswith("After"));self.assertIn("Middle",generated)
        with self.assertRaises(ValueError):update_readme("no heading",self.ledger["sections"])
    def test_migration_preserves_baseline_attributions(self):
        root=Path(__file__).resolve().parents[3]
        ledger=load_ledger((root/"data/source-credits.json").read_text())
        for bucket,section in ledger["sections"].items():self.assertGreater(len(section),1000)
        text="\n".join("### "+("Official Sources" if k=="official" else "Community Contributors")+"\n"+v for k,v in ledger["sections"].items())
        sets=extract_credit_repos(text)
        self.assertGreater(len(sets["official"]),50);self.assertGreater(len(sets["community"]),150)
    def test_readme_has_no_separate_link_directory(self):
        root = Path(__file__).resolve().parents[3]
        readme = (root / "README.md").read_text(encoding="utf-8")
        self.assertNotIn("### Additional Sources", readme)
        self.assertIn("### Inspirations", readme)
        self.assertIn("### Community Contributors", readme)

    def test_import_sources_and_unknowns(self):
        for meta in ({"source": "community"}, {"source_type": "self", "source_repo": "me/mine"}):
            self.assertIsNone(import_metadata(meta))
        meta = {"source": "https://github.com/Org/Repo/tree/main/skills/task",
                "license_source": "https://github.com/Org/Repo/blob/" + "a"*40 + "/LICENSE"}
        row = import_metadata(meta)
        self.assertEqual(row["source"], "org/repo")
        self.assertIsNone(row["upstreamCommit"])
        self.assertIsNone(row["license"])
        meta["source"] = meta["source"].replace("main", "b"*40)
        self.assertEqual(import_metadata(meta)["upstreamCommit"], "b"*40)
        with self.assertRaises(ValueError):
            import_metadata(dict(meta, upstream_commit="a"*40))

    def test_import_history_and_review_survive_sync(self):
        skills = [("nested/task", {"source_repo": "org/repo"})]
        records = refresh_imports({}, skills, {})
        row = records["nested/task"]
        self.assertIsNone(row["lastVerified"])
        row.update(changes="Local rename", lastVerified="2026-01-02", upstreamCommit="b"*40)
        history = {"nested/task": ("2026-01-01", "a"*40)}
        result = refresh_imports(records, skills, history)
        self.assertEqual(result["nested/task"]["aasCommit"], "a"*40)
        self.assertEqual(result["nested/task"]["upstreamCommit"], "b"*40)
        self.assertEqual(result["nested/task"]["changes"], "Local rename")
        self.assertEqual(refresh_imports(result, [], {}), result)
        output = import_text(self.ledger, result)
        self.assertEqual(import_text(json.loads(output), refresh_imports(result, skills, history)), output)
        self.assertEqual(load_ledger(output)["sections"], self.ledger["sections"])
        for drift in ({"source_repo":"other/repo"}, {"license":"MIT"}, {"upstream_commit":"c"*40}):
            with self.assertRaises(ValueError):
                refresh_imports(result, [("nested/task", dict(skills[0][1], **drift))], history)

    def test_invalid_import_fields(self):
        record = refresh_imports({}, [("task", {"source_repo":"org/repo"})], {})["task"]
        for invalid in ({"lastVerified":"2026-02-30"}, {"upstreamCommit":"main"},
                        {"source":""}, {"changes":42}, {"unexpected":None}):
            with self.assertRaises(ValueError):
                validate_imports({"task": dict(record, **invalid)})

if __name__=="__main__":unittest.main()
