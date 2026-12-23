import importlib.util
import json
import pathlib
import sys
import tempfile
import unittest
from unittest.mock import patch


REPO_ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO_ROOT / "tools" / "scripts"))


def load_module(module_path: str, module_name: str):
    spec = importlib.util.spec_from_file_location(module_name, REPO_ROOT / module_path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


generate_index = load_module("tools/scripts/generate_index.py", "generate_index_categories")
SAMPLE_GROUP = {"name": "Build", "categories": [
    {"id": "testing", "label": "Testing", "scope": "Software tests."}
]}


class GenerateIndexCategoryTests(unittest.TestCase):
    def test_normalize_category_preserves_specialized_labels(self):
        self.assertEqual(generate_index.normalize_category(" Front-End "), "front-end")
        self.assertEqual(generate_index.normalize_category("Ai-Agents"), "ai-agents")
        self.assertEqual(generate_index.normalize_category("Document-Processing"), "document-processing")

    def test_infer_category_returns_none_for_weak_signal(self):
        inferred = generate_index.infer_category(
            "mystery-skill",
            "Mystery Skill",
            "General-purpose guidance for assorted tasks.",
        )
        self.assertIsNone(inferred)

    def test_infer_category_detects_security_skill(self):
        inferred = generate_index.infer_category(
            "web-security-testing",
            "Web Security Testing",
            "Identify vulnerabilities, auth flaws, and threat scenarios for web applications.",
        )
        self.assertEqual(inferred, "security")

    def test_infer_category_uses_family_prefix_when_high_confidence(self):
        inferred = generate_index.infer_category(
            "apify-market-research",
            "Apify Market Research",
            "Research markets using Apify actors.",
        )
        self.assertEqual(inferred, "web-scraping")

    def test_infer_category_maps_workflow_family_prefixes(self):
        inferred = generate_index.infer_category(
            "github-actions-templates",
            "GitHub Actions Templates",
            "Production-ready workflow patterns for GitHub automation.",
        )
        self.assertEqual(inferred, "devops")

    def test_infer_category_maps_development_family_prefixes(self):
        inferred = generate_index.infer_category(
            "javascript-mastery",
            "JavaScript Mastery",
            "Essential JavaScript concepts for developers.",
        )
        self.assertEqual(inferred, "programming-languages")

    def test_generate_index_applies_reviewed_category_overrides(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            base = pathlib.Path(temp_dir)
            skills_dir = base / "skills"
            output_file = base / "skills_index.json"
            skill_dir = skills_dir / "override-demo"
            skill_dir.mkdir(parents=True)
            (skill_dir / "SKILL.md").write_text(
                "---\nname: override-demo\ncategory: old\ndescription: Example\n---\nbody\n",
                encoding="utf-8",
            )
            data = base / "data"
            data.mkdir()
            (data / "skill-categories.json").write_text(json.dumps({
                "schemaVersion": 1,
                "groups": [SAMPLE_GROUP],
                "technologies": {"java": "Java", "junit": "JUnit"},
            }), encoding="utf-8")
            (data / "category-overrides.json").write_text(json.dumps({
                "schemaVersion": 1,
                "overrides": {"override-demo": "testing"},
                "technologies": {"override-demo": ["java", "junit"]},
                "retiredFilters": {"test-suites": ["override-demo"]},
            }), encoding="utf-8")
            with patch.object(generate_index, "find_repo_root", return_value=base):
                skills = generate_index.generate_index(str(skills_dir), str(output_file))
            self.assertEqual(skills[0]["category"], "testing")
            self.assertEqual(skills[0]["technologies"], ["java", "junit"])
            self.assertEqual(skills[0]["former_category"], "test-suites")

    def test_duplicate_and_unknown_facets_are_rejected(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            base = pathlib.Path(temp_dir)
            data = base / "data"
            data.mkdir()
            definitions = {"schemaVersion": 1, "groups": [SAMPLE_GROUP],
                           "technologies": {"java": "Java"}}
            (data / "skill-categories.json").write_text(json.dumps(definitions), encoding="utf-8")
            with patch.object(generate_index, "find_repo_root", return_value=base):
                for invalid in (
                    '{"overrides":{"a":"testing","a":"testing"}}',
                    '{"overrides":{"a":"unknown"}}',
                    '{"overrides":{"a":"testing"," a":"testing"}}',
                    '{"overrides":{"a":"testing"},"technologies":{"b":["java"]}}',
                    '{"overrides":{"a":"testing"},"technologies":{"a":["java","java"]}}',
                    '{"overrides":{"a":"testing"},"technologies":{"a":["fake"]}}',
                    '{"overrides":{"a":"testing"},"retiredFilters":{"testing":["a"]}}',
                    '{"overrides":{"a":"testing"},"retiredFilters":{"old":["a","a"]}}',
                    '{"overrides":{"a":"testing"},"retiredFilters":{"old":["b"]}}',
                ):
                    with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                        (data / "category-overrides.json").write_text(
                            '{"schemaVersion":1,' + invalid[1:], encoding="utf-8")
                        generate_index.load_category_assignments()

    def test_reviewed_facets_and_inference_rules_use_the_published_vocabulary(self):
        primary, technologies, former = generate_index.load_category_assignments()
        self.assertFalse(set(former.values()) & set(primary.values()))
        definitions = json.loads((REPO_ROOT / "data" / "skill-categories.json").read_text(encoding="utf-8"))
        allowed = {item["id"] for group in definitions["groups"] for item in group["categories"]}
        self.assertEqual(set(primary.values()), allowed)
        self.assertLessEqual({rule["name"] for rule in generate_index.CATEGORY_RULES}, allowed)
        self.assertLessEqual({category for _, category in generate_index.FAMILY_CATEGORY_RULES}, allowed)
        self.assertEqual(set(definitions.get("technologies", {})), {t for ids in technologies.values() for t in ids})

    def test_definitions_have_distinct_labels_and_filterable_ids(self):
        payload = {"schemaVersion": 1, "overrides": {"demo": "testing"}}
        definitions = {"schemaVersion": 1, "groups": [SAMPLE_GROUP]}
        for invalid in (
            {"groups": [SAMPLE_GROUP, SAMPLE_GROUP]},
            {"groups": [{"name": "Test", "categories": [{"id": "testing"}]}]},
            {"groups": [{"name": "", "categories": SAMPLE_GROUP["categories"]}]},
            {"technologies": {"java": "Java", "jvm": "JAVA"}},
            {"technologies": {"test-kit": "testing"}},
            {"technologies": {"a" * 60: "Too long"}},
        ):
            with self.subTest(invalid=invalid), patch.object(
                generate_index, "_taxonomy_file", side_effect=[{**definitions, **invalid}, payload]
            ), self.assertRaises(ValueError):
                generate_index.load_category_assignments()

    def test_generate_index_prefers_frontmatter_then_parent_then_inference(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            base = pathlib.Path(temp_dir)
            skills_dir = base / "skills"
            output_file = base / "skills_index.json"

            explicit_dir = skills_dir / "explicit-skill"
            explicit_dir.mkdir(parents=True)
            (explicit_dir / "SKILL.md").write_text(
                "---\nname: explicit-skill\ncategory: custom\n---\nbody\n",
                encoding="utf-8",
            )

            nested_dir = skills_dir / "bundles" / "nested-skill"
            nested_dir.mkdir(parents=True)
            (nested_dir / "SKILL.md").write_text(
                "---\nname: nested-skill\ndescription: Example\n---\nbody\n",
                encoding="utf-8",
            )

            inferred_dir = skills_dir / "playwright-skill"
            inferred_dir.mkdir(parents=True)
            (inferred_dir / "SKILL.md").write_text(
                "---\nname: playwright-skill\ndescription: End-to-end test automation with Playwright and browser workflows.\n---\nbody\n",
                encoding="utf-8",
            )

            skills = generate_index.generate_index(str(skills_dir), str(output_file))
            categories = {skill["id"]: skill["category"] for skill in skills}

            self.assertEqual(categories["explicit-skill"], "custom")
            self.assertEqual(categories["nested-skill"], "bundles")
            self.assertEqual(categories["playwright-skill"], "test-automation")

    def test_generate_index_preserves_top_level_and_nested_tags(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            base = pathlib.Path(temp_dir)
            skills_dir = base / "skills"
            output_file = base / "skills_index.json"

            top_level = skills_dir / "top-level"
            top_level.mkdir(parents=True)
            (top_level / "SKILL.md").write_text(
                "---\nname: top-level\ndescription: Top level tags\ntags: [api, typescript, api]\n---\nbody\n",
                encoding="utf-8",
            )

            nested_tags = skills_dir / "nested-tags"
            nested_tags.mkdir(parents=True)
            (nested_tags / "SKILL.md").write_text(
                "---\nname: nested-tags\ndescription: Nested tags\nmetadata:\n  tags: data, python\n---\nbody\n",
                encoding="utf-8",
            )

            skills = generate_index.generate_index(str(skills_dir), str(output_file))
            by_id = {skill["id"]: skill for skill in skills}

            self.assertEqual(by_id["top-level"]["tags"], ["api", "typescript"])
            self.assertEqual(by_id["nested-tags"]["tags"], ["data", "python"])

    def test_tag_coercion_is_deterministic_for_yaml_sets(self):
        self.assertEqual(
            generate_index.coerce_metadata_list({"typescript", "api"}),
            ["api", "typescript"],
        )

    def test_generate_index_rejects_duplicate_route_ids(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            base = pathlib.Path(temp_dir)
            skills_dir = base / "skills"
            output_file = base / "skills_index.json"

            top_level = skills_dir / "base"
            top_level.mkdir(parents=True)
            (top_level / "SKILL.md").write_text(
                "---\nname: base\ndescription: Top level\n---\nbody\n",
                encoding="utf-8",
            )

            nested = skills_dir / "libreoffice" / "base"
            nested.mkdir(parents=True)
            (nested / "SKILL.md").write_text(
                "---\nname: libreoffice-base\ndescription: Nested\n---\nbody\n",
                encoding="utf-8",
            )

            with self.assertRaisesRegex(ValueError, "Duplicate skill ids"):
                generate_index.generate_index(str(skills_dir), str(output_file))

    def test_canonical_index_mirror_writes_exact_data_copy(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            base = pathlib.Path(temp_dir)
            output_file = base / "skills_index.json"
            output_file.write_text('[{"id": "demo"}]\n', encoding="utf-8")
            original_find_repo_root = generate_index.find_repo_root
            try:
                generate_index.find_repo_root = lambda _path: base
                mirrored_path = generate_index.mirror_canonical_index(output_file)
            finally:
                generate_index.find_repo_root = original_find_repo_root

            self.assertEqual(mirrored_path, base / "data" / "skills_index.json")
            self.assertEqual(mirrored_path.read_text(encoding="utf-8"), output_file.read_text(encoding="utf-8"))

    def test_schema_required_fields_match_generated_manifest_entries(self):
        schema_path = REPO_ROOT / "schemas" / "skills-index.v1.schema.json"
        schema = json.loads(schema_path.read_text(encoding="utf-8"))
        required_fields = set(schema["items"]["required"])
        expected_fields = {
            "id",
            "path",
            "category",
            "name",
            "description",
            "risk",
            "source",
            "date_added",
        }

        self.assertEqual(required_fields, expected_fields)

    def test_generate_index_preserves_explicit_specialized_category(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            base = pathlib.Path(temp_dir)
            skills_dir = base / "skills"
            output_file = base / "skills_index.json"

            legacy_dir = skills_dir / "legacy-skill"
            legacy_dir.mkdir(parents=True)
            (legacy_dir / "SKILL.md").write_text(
                "---\nname: legacy-skill\ncategory: front-end\ndescription: Example\n---\nbody\n",
                encoding="utf-8",
            )

            skills = generate_index.generate_index(str(skills_dir), str(output_file))
            self.assertEqual(skills[0]["category"], "front-end")

    def test_generate_index_applies_curated_override(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            base = pathlib.Path(temp_dir)
            skills_dir = base / "skills"
            output_file = base / "skills_index.json"

            override_dir = skills_dir / "playwright-skill"
            override_dir.mkdir(parents=True)
            (override_dir / "SKILL.md").write_text(
                "---\nname: playwright-skill\ncategory: custom\ndescription: Browser automation\n---\nbody\n",
                encoding="utf-8",
            )

            skills = generate_index.generate_index(str(skills_dir), str(output_file))
            self.assertEqual(skills[0]["category"], "test-automation")

    def test_generate_index_applies_specialist_override(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            base = pathlib.Path(temp_dir)
            skills_dir = base / "skills"
            output_file = base / "skills_index.json"

            override_dir = skills_dir / "design-spells"
            override_dir.mkdir(parents=True)
            (override_dir / "SKILL.md").write_text(
                "---\nname: design-spells\ndescription: Curated micro-interactions and design details.\n---\nbody\n",
                encoding="utf-8",
            )

            skills = generate_index.generate_index(str(skills_dir), str(output_file))
            self.assertEqual(skills[0]["category"], "design")

    def test_generate_index_applies_curated_domain_overrides(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            base = pathlib.Path(temp_dir)
            skills_dir = base / "skills"
            output_file = base / "skills_index.json"

            fixtures = {
                "commit": "version-control",
                "activecampaign-automation": "marketing",
                "datadog-automation": "reliability",
                "business-analyst": "analytics",
                "zod-validation-expert": "programming-languages",
                "architect-review": "architecture",
                "family-health-analyzer": "health",
                "astropy": "science",
            }

            for skill_id in fixtures:
                override_dir = skills_dir / skill_id
                override_dir.mkdir(parents=True)
                (override_dir / "SKILL.md").write_text(
                    f"---\nname: {skill_id}\ncategory: custom\ndescription: Example\n---\nbody\n",
                    encoding="utf-8",
                )

            skills = generate_index.generate_index(str(skills_dir), str(output_file))
            categories = {skill["id"]: skill["category"] for skill in skills}

            for skill_id, category in fixtures.items():
                self.assertEqual(categories[skill_id], category)


if __name__ == "__main__":
    unittest.main()
