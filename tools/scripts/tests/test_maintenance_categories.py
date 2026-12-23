"""Category decisions stay separate from frontmatter, release snapshots and Core permissions."""
import contextlib
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools/scripts"))
import auto_categorize_skills as categories
import generate_index


class MaintenanceCategoryTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.data = self.root / "data"
        self.data.mkdir()
        self.definitions = {
            "schemaVersion": 1,
            "groups": [{"name": "Build", "categories": [
                {"id": key, "label": key.title(), "scope": "A test scope."}
                for key in ["animation", "design", "3d-modeling", "testing", "programming-languages"]
            ]}],
            "technologies": {"blender": "Blender", "cpp": "C++", "csharp": "C#",
                             "kubernetes": "Kubernetes", "nodejs": "Node.js"},
            "technologyAliases": {"k8s": "kubernetes"},
        }
        self.assignments = {"schemaVersion": 1, "overrides": {"existing": "testing"},
                            "retiredFilters": {"old": ["existing"]},
                            "technologies": {"existing": list(self.definitions["technologies"])}}
        self.guide("existing", "category: design\ntechnologies: [IgnoreThis]")
        for name, value in (("skill-categories", self.definitions), ("category-overrides", self.assignments)):
            (self.data / (name + ".json")).write_text(json.dumps(value), encoding="utf-8")

    def guide(self, name, extra, description="A dedicated task."):
        p = self.root / "skills" / name / "SKILL.md"
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(f"---\nname: {p.parent.name}\ndescription: \"{description}\"\n{extra}\n---\nbody\n",
                     encoding="utf-8")
        return p

    def cli(self, *args):
        with patch.object(categories, "find_repo_root", return_value=self.root), \
                patch.object(subprocess, "check_output", return_value=b"topic\n"), \
                contextlib.redirect_stdout(io.StringIO()) as output, contextlib.redirect_stderr(io.StringIO()):
            code = categories.main(args)
        return code, json.loads(output.getvalue())

    def test_read_only_default_checks_exact_coverage_then_writes_idempotently(self):
        p = self.guide("group/blender-timing", "category: animation\ntechnologies: [Blender]",
                       "Animate a character in Blender.")
        original = p.read_bytes()
        before = (self.data / "category-overrides.json").read_bytes()
        code, report = self.cli()
        self.assertEqual(code, 0)
        self.assertEqual(report["count"], 2)
        self.assertEqual(report["new"]["blender-timing"]["technologies"], ["blender"])
        self.assertEqual(self.cli("--check")[0], 1)
        self.assertEqual((self.data / "category-overrides.json").read_bytes(), before)
        self.assertEqual(self.cli("--write")[0], 0)
        self.assertEqual(self.cli("--check")[0], 0)
        with patch.object(categories.os, "replace", side_effect=AssertionError("Unnecessary rewrite")):
            self.cli("--write")
        self.assertEqual(p.read_bytes(), original)
        _, saved = generate_index.load_category_files(self.data)
        self.assertEqual(saved["overrides"], {"existing": "testing", "blender-timing": "animation"})
        self.assertEqual(saved["retiredFilters"], {"old": ["existing"]})
        self.assertEqual(saved["technologies"]["existing"], self.assignments["technologies"]["existing"])
        self.assertEqual(set(x.name for x in self.data.iterdir()), {"skill-categories.json", "category-overrides.json"})

    def test_aliases_and_languages_resolve_without_collapsing_distinct_languages(self):
        self.guide("new", 'category: testing\nmetadata:\n  technologies: ["C#", "C++", Node JS, k8s, Kubernetes]')
        self.assertEqual(self.cli()[1]["new"]["new"]["technologies"],
                         ["cpp", "csharp", "kubernetes", "nodejs"])
        self.cli("--write")

    def test_weak_signal_stays_pending_and_prevents_partial_writes(self):
        self.guide("mystery", "")
        self.guide("explicit", "category: testing")
        self.guide("go-in-depth", "", "Go in depth on a research question.")
        _, plan = self.cli()
        self.assertTrue(plan["new"]["go-in-depth"]["review"])
        self.assertEqual(plan["new"]["go-in-depth"]["technologies"], [])
        self.assertIsNone(plan["new"]["mystery"]["category"])
        with self.assertRaisesRegex(ValueError, "mystery"):
            self.cli("--write")
        self.assertEqual(self.cli()[1], plan)

    def test_draft_is_editable_and_empty_or_conflicting_lists_require_review(self):
        self.guide("old-label", "category: design")
        self.guide("blender-render", "category: 3d-modeling\ntechnologies: []", "Render in Blender.")
        self.guide("untitled", "category: testing\ntechnologies: []\ntags: [k8s]")
        self.guide("neutral", "category: testing\ntechnologies: []")
        report = self.cli()[1]
        self.assertTrue(report["new"]["old-label"]["review"])
        self.assertTrue(report["new"]["blender-render"]["review"])
        self.assertEqual(report["new"]["untitled"]["unconfirmedTechnologies"], ["kubernetes"])
        self.assertEqual(report["new"]["neutral"]["review"], [])
        with self.assertRaisesRegex(ValueError, "blender-render"):
            self.cli("--write")
        code, draft = self.cli("--template")
        self.assertEqual(code, 0)
        self.assertEqual(draft["skills"]["blender-render"],
                         {"category": "3d-modeling", "technologies": ["blender"]})
        draft["skills"]["untitled"]["technologies"] = ["kubernetes"]
        draft["skills"]["old-label"]["category"] = "animation"
        file = self.root / "private.json"
        file.write_text(json.dumps(draft), encoding="utf-8")
        self.cli("--write", "--decisions", str(file))
        self.assertEqual(self.cli("--check")[0], 0)
        _, saved = generate_index.load_category_files(self.data)
        self.assertEqual(saved["overrides"]["old-label"], "animation")
        self.assertEqual(saved["technologies"]["untitled"], ["kubernetes"])
        self.assertNotIn("neutral", saved["technologies"])

    def test_draft_cannot_be_applied_after_a_rebase_changes_a_guide(self):
        guide = self.guide("new", "category: testing\ntechnologies: []")
        draft = self.cli("--template")[1]
        self.assertRegex(draft["guideHashes"]["new"], r"^[0-9a-f]{64}$")
        file = self.root / "private.json"
        file.write_text(json.dumps(draft), encoding="utf-8")
        before = {p: p.read_bytes() for p in self.data.iterdir()}
        guide.write_text(guide.read_text() + "\n## New examples\n", encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "guides have changed"):
            self.cli("--write", "--decisions", str(file))
        self.assertEqual(before, {p: p.read_bytes() for p in self.data.iterdir()})
        file.write_text(json.dumps(self.cli("--template")[1]), encoding="utf-8")
        self.cli("--write", "--decisions", str(file))
        self.assertEqual(self.cli("--check")[0], 0)

    def test_check_detects_an_unused_technology_even_after_direct_edits(self):
        self.definitions["technologies"]["orphan"] = "Orphan"
        (self.data / "skill-categories.json").write_text(json.dumps(self.definitions), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "unused technologies.*orphan"):
            self.cli("--check")

    def test_a_consistent_family_requires_independent_evidence_and_excludes_the_current_id(self):
        self.assignments["overrides"].update({f"blender-art-{n}": "3d-modeling" for n in range(6)})
        self.assignments["technologies"].update({f"blender-art-{n}": ["blender"] for n in range(6)})
        vocabulary = categories.CategoryVocabulary(self.definitions, self.assignments)
        meta = {"description": "Render a 3D model in Blender."}
        self.assertFalse(vocabulary.suggest("blender-art-5", "skills", meta, generate_index.infer_category)["review"])
        self.assertTrue(vocabulary.suggest("blender-art-new", "skills",
                                          {"description": "A general reference."},
                                          generate_index.infer_category)["review"])
        self.assignments["technologies"]["blender-art-1"] = ["blender", "cpp"]
        vocabulary = categories.CategoryVocabulary(self.definitions, self.assignments)
        self.assertTrue(vocabulary.suggest("blender-art-new", "skills", meta, generate_index.infer_category)["review"])
        self.assertFalse(vocabulary.suggest("blender-art-1", "skills", meta, generate_index.infer_category)["review"])

    def test_a_relevant_title_or_lowercase_cli_can_identify_a_new_product(self):
        p = self.guide("packshot", "category: design", "Render a 3D model file.")
        p.write_text(p.read_text() + "\n# Packshot\n", encoding="utf-8")
        self.guide("amber-build", "category: testing", "Use the amber CLI to run tests.")
        new = self.cli()[1]["new"]
        self.assertIn("Packshot", new["packshot"]["possibleTechnologies"])
        self.assertIn("amber", new["amber-build"]["possibleTechnologies"])

    def test_outcome_scope_shortlist_never_approves_a_weak_match(self):
        self.definitions["groups"][0]["categories"][0]["scope"] = "Keyframes and storyboards"
        vocabulary = categories.CategoryVocabulary(self.definitions, self.assignments)
        proposal = vocabulary.suggest("storyboards", "skills", {
            "category": "design", "description": "Adjust animation keyframes."
        }, lambda *args: None)
        self.assertEqual(proposal["category"], "animation")
        self.assertIn("design", proposal["alternatives"])
        self.assertTrue(proposal["review"])

    def test_one_new_product_and_its_alias_need_an_explicit_decision(self):
        self.guide("new", "category: testing\ntechnologies: [Amber Studio]")
        report = self.cli()[1]
        self.assertEqual(report["new"]["new"]["possibleTechnologies"], ["Amber Studio"])
        with self.assertRaisesRegex(ValueError, "Review uncertain"):
            self.cli("--write")
        choices = {"skills": {"new": {"category": "testing", "technologies": ["amber-studio"]}},
                   "technologies": {"amber-studio": "Amber Studio"}, "aliases": {"amberapp": "amber-studio"}}
        decisions = self.root / "local.json"
        decisions.write_text(json.dumps(choices), encoding="utf-8")
        self.cli("--write", "--decisions", str(decisions))
        self.guide("newer", "category: testing\ntechnologies: [Amber-App]")
        self.assertEqual(self.cli()[1]["new"]["newer"]["technologies"], ["amber-studio"])
        with self.assertRaisesRegex(ValueError, "new skills only"):
            self.cli("--write", "--decisions", str(decisions))

    def test_known_ids_and_display_names_cannot_be_shadowed(self):
        self.guide("new", "category: testing")
        report = self.cli()[1]
        for override in [
            {"skills": {"existing": {"category": "design", "technologies": []}}},
            {"skills": {"new": {"category": "made-up", "technologies": []}}},
            {"skills": {"new": {"category": ["testing"], "technologies": []}}},
            {"skills": {"new": {"category": "testing", "technologies": ["bogus"]}}},
            {"aliases": {"node-js": "blender"}}, {"aliases": {"oops": "missing"}},
            {"technologies": {"cpp": "New C"}}, {"technologies": {"xyz": "Node JS"}},
            {"technologies": {"node-js": "Node v2"}}, {"technologies": {"k8s": "Unknown"}},
            {"technologies": {"xyz": "Unused"}}, {"technologies": {"xyz": "<img>"}},
            {"technologies": {"new": "3D Modeling"}}, {"technologies": {"x" * 60: "X"}},
            {"typo": {}},
        ]:
            with self.subTest(override=override), self.assertRaises(ValueError):
                categories.updated_files(self.definitions, self.assignments, report, override)
        self.assertEqual(self.cli()[1], report)

    def test_review_flags_conflicting_outcome_and_new_formats(self):
        self.guide("renders", "category: design",
                   "Render a 3D model file (.3mf, .stl) into a product photo without Blender.")
        entry = self.cli()[1]["new"]["renders"]
        self.assertIn("3d-modeling", str(entry["review"]))
        self.assertEqual(entry["possibleTechnologies"], [".3mf", ".stl"])
        self.assertEqual(entry["technologies"], [])

    def test_explicit_retirement_cleans_up_only_unreferenced_technology_and_aliases(self):
        (self.root / "skills/existing/SKILL.md").unlink()
        self.guide("other", "category: testing\ntechnologies: [Node.js]")
        report = self.cli()[1]
        self.assertEqual(report["removed"], ["existing"])
        with self.assertRaisesRegex(ValueError, "retire"):
            self.cli("--write")
        vocabulary, data = categories.updated_files(self.definitions, self.assignments, report,
                                                     {"retire": ["existing"]})
        self.assertEqual(set(vocabulary["technologies"]), {"nodejs"})
        self.assertEqual(vocabulary["technologyAliases"], {})
        self.assertEqual(data["retiredFilters"], {})
        self.assertEqual(data["technologies"], {"other": ["nodejs"]})

    def test_intake_reads_exact_git_blob_without_following_symlinks(self):
        sha, blob = "a" * 40, "b" * 40
        entry = f"100644 blob {blob} 82\tskills/new/SKILL.md\0".encode()
        with patch.object(subprocess, "check_output", side_effect=[
            entry, b"---\nname: new\ndescription: Check builds\ncategory: testing\n---\n",
        ]) as commands:
            report = categories.plan(self.root, self.definitions, self.assignments, sha)
            self.assertEqual(report["new"]["new"]["category"], "testing")
            self.assertIn(sha, commands.call_args_list[0].args[0])
            self.assertEqual(commands.call_args_list[1].args[0], ["git", "cat-file", "blob", blob])
        for bad in (entry.replace(b"100644", b"120000"), entry.replace(b"82", b"9999999"), b""):
            with patch.object(subprocess, "check_output", return_value=bad), self.assertRaises(ValueError):
                categories.plan(self.root, self.definitions, self.assignments, sha)

    def test_intake_ignores_missing_or_extra_files_outside_the_pr_diff(self):
        sha, base, blob = "a" * 40, "b" * 40, "c" * 40
        tree = b"".join(f"100644 blob {blob} 82\tskills/{key}/SKILL.md\0".encode()
                        for key in ["unrelated", "new"])
        changed = b"skills/new/SKILL.md\0data/skill-categories.json\0"
        with patch.object(subprocess, "check_output", side_effect=[
                changed, tree, b"---\nname: new\ndescription: Check builds\ncategory: testing\n---\n",
        ]) as commands:
            report = categories.plan(self.root, self.definitions, self.assignments, sha, base)
            self.assertIn(base + "..." + sha, commands.call_args_list[0].args[0])
            self.assertEqual(list(report["new"]), ["new"])
            self.assertEqual(report["removed"], [])
            self.assertEqual(report["editorialChanges"], ["data/skill-categories.json"])
        with patch.object(subprocess, "check_output", side_effect=[b"skills/existing/SKILL.md\0", tree]):
            self.assertEqual(categories.plan(self.root, self.definitions, self.assignments, sha, base)
                             ["removed"], ["existing"])
        with self.assertRaisesRegex(ValueError, "full base"):
            categories.plan(self.root, self.definitions, self.assignments, sha, "main")

    def test_retirement_keeps_primary_category_scope_deliberate(self):
        (self.root / "skills/existing/SKILL.md").unlink()
        self.guide("other", "category: design\ntechnologies: []")
        with self.assertRaisesRegex(ValueError, "emptied primary"):
            categories.updated_files(self.definitions, self.assignments, self.cli()[1],
                                     {"retire": ["existing"]})

    def test_missing_data_or_duplicate_canonical_ids_do_not_write(self):
        self.guide("group/existing", "category: testing")
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            self.cli("--write")
        with self.assertRaisesRegex(ValueError, "full commit"):
            categories.plan(self.root, self.definitions, self.assignments, "HEAD")

    def test_no_writes_to_main_or_through_taxonomy_symlinks(self):
        with patch.object(categories, "find_repo_root", return_value=self.root), \
                patch.object(subprocess, "check_output", return_value=b"main\n"), \
                self.assertRaisesRegex(ValueError, "topic"):
            categories.main(["--write"])
        target = self.data / "category-overrides.json"
        backup = target.rename(self.root / "original.json")
        try:
            target.symlink_to(backup)
        except OSError:
            self.skipTest("Symlinks unavailable")
        with self.assertRaisesRegex(ValueError, "regular taxonomy"):
            self.cli("--write")
        self.assertEqual(json.loads(backup.read_text()), self.assignments)


if __name__ == "__main__":
    unittest.main()
