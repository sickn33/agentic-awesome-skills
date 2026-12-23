import json
import pathlib
import shutil
import sys
import tempfile
import unittest
from unittest.mock import patch
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import preview_registry as registry


def _snapshot_tree(root: pathlib.Path) -> dict[str, bytes]:
    return {
        str(path.relative_to(root)).replace("\\", "/"): path.read_bytes()
        for path in sorted(root.rglob("*"))
        if path.is_file()
    }


def _create_fixture_repo(root: pathlib.Path) -> None:
    repo_root = pathlib.Path(__file__).resolve().parents[3]
    root.mkdir(parents=True, exist_ok=True)
    (root / "tools" / "templates").mkdir(parents=True, exist_ok=True)
    shutil.copyfile(
        repo_root / "tools" / "templates" / "editorial-bundles.md.tmpl",
        root / "tools" / "templates" / "editorial-bundles.md.tmpl",
    )
    (root / "package.json").write_text(
        json.dumps(
            {
                "name": "agentic-awesome-skills",
                "version": "15.0.0",
                "aasCore": {
                    "includedFromMajor": 15,
                    "status": "agent-first-preview",
                },
                "description": "Fixture repo",
                "license": "MIT",
                "repository": {"type": "git", "url": "https://github.com/example/repo.git"},
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    (root / "README.md").write_text("# Fixture Repo\n", encoding="utf-8")
    (root / "data").mkdir(parents=True, exist_ok=True)
    (root / "data/skill-categories.json").write_text(json.dumps({
        "schemaVersion": 1,
        "groups": [{"name": "Build", "categories": [
            {"id": "testing", "label": "Testing", "scope": "Test applications."},
            {"id": "development", "label": "Development", "scope": "Develop software."},
        ]}],
        "technologies": {"vitest": "Vitest"},
    }), encoding="utf-8")
    (root / "data/category-overrides.json").write_text(json.dumps({
        "schemaVersion": 1,
        "overrides": {"alpha-skill": "testing"},
        "technologies": {"alpha-skill": ["vitest"]},
    }), encoding="utf-8")
    (root / "data" / "editorial-bundles.json").write_text(
        json.dumps(
            {
                "bundles": [
                    {
                        "id": "starter-pack",
                        "name": "Starter Pack",
                        "group": "Essentials & Core",
                        "emoji": "🚀",
                        "tagline": "Fixture Starter Pack",
                        "audience": "Fixture users.",
                        "description": "Fixture starter pack description",
                        "skills": [
                            {
                                "id": "alpha-skill",
                                "summary": "Alpha fixture skill.",
                            }
                        ],
                        "notFor": ["Other domains."],
                        "defaultPrompts": ["Use starter pack."],
                    }
                ]
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    (root / "skills" / "alpha-skill").mkdir(parents=True, exist_ok=True)
    (root / "skills" / "alpha-skill" / "SKILL.md").write_text(
        "---\n"
        "name: alpha-skill\n"
        "description: Alpha fixture skill.\n"
        "category: development\n"
        "risk: safe\n"
        "source: community\n"
        "date_added: \"2026-01-01\"\n"
        "---\n\n"
        "# Alpha Skill\n\n"
        "## When to Use\n"
        "- Use for fixture testing.\n",
        encoding="utf-8",
    )
    (root / "skills" / "beta-skill").mkdir(parents=True, exist_ok=True)
    (root / "skills" / "beta-skill" / "SKILL.md").write_text(
        "---\n"
        "name: beta-skill\n"
        "description: Beta fixture skill with claude home path.\n"
        "category: development\n"
        "risk: safe\n"
        "source: community\n"
        "date_added: \"2026-01-02\"\n"
        "---\n\n"
        "# Beta Skill\n\n"
        "## When to Use\n"
        "- Inspect ~/.claude/settings.json.\n",
        encoding="utf-8",
    )


class PreviewTests(unittest.TestCase):
    def test_one_fresh_report_shared_only_within_ordered_invocation(self):
        report = {"skills": [], "summary": {}}
        events = []
        inventories = []

        def analyze(root, *, inventory):
            events.append('analyze')
            inventories.append(inventory)
            return report

        def index(*args, compatibility_report, inventory):
            events.append(('index', compatibility_report is report))
            self.assertIs(inventory, inventories[-1])

        with patch.object(registry, 'sync_plugin_compatibility', side_effect=analyze), \
             patch.object(registry, 'generate_index', side_effect=index), \
             patch.object(registry, 'mirror_canonical_index', side_effect=lambda p: events.append('mirror')), \
             patch.object(registry, 'sync_editorial_bundles', side_effect=lambda *a, **kw: events.append(('bundles', kw['compatibility_report'] is report))):
            registry.preview(pathlib.Path('/fixture'))
            registry.preview(pathlib.Path('/fixture'))
        self.assertEqual(events, ['analyze', ('index', True), 'mirror', ('bundles', True)] * 2)
        self.assertIsNot(inventories[0], inventories[1])

    def test_no_bundles_mode_skips_bundle_sync(self):
        report = {"skills": [], "summary": {}}
        events = []
        with patch.object(registry, 'sync_plugin_compatibility', side_effect=lambda r, **kw: events.append('analyze') or report), \
             patch.object(registry, 'generate_index', side_effect=lambda *a, **kw: events.append(('index', kw['compatibility_report'] is report))), \
             patch.object(registry, 'mirror_canonical_index', side_effect=lambda p: events.append('mirror')), \
             patch.object(registry, 'sync_editorial_bundles', side_effect=lambda *a, **kw: events.append('bundles')):
            registry.preview(pathlib.Path('/fixture'), include_bundles=False)
        self.assertEqual(events, ['analyze', ('index', True), 'mirror'])

    def test_failure_prevents_dependent_outputs(self):
        with patch.object(registry, 'sync_plugin_compatibility', side_effect=ValueError('bad input')), \
             patch.object(registry, 'generate_index') as index, patch.object(registry, 'sync_editorial_bundles') as bundles:
            with self.assertRaises(ValueError):
                registry.preview(pathlib.Path('/fixture'))
            index.assert_not_called()
            bundles.assert_not_called()

    def test_preview_matches_standalone_chain_byte_for_byte(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = pathlib.Path(tmp)
            standalone_root = base / "standalone"
            unified_root = base / "unified"
            _create_fixture_repo(standalone_root)
            shutil.copytree(standalone_root, unified_root)

            # Standalone sequence: plugin-compat:sync -> index -> bundles:sync
            registry.sync_plugin_compatibility(standalone_root)
            with patch("generate_index.find_repo_root", return_value=standalone_root):
                registry.generate_index(str(standalone_root / "skills"), str(standalone_root / "skills_index.json"))
                registry.mirror_canonical_index(standalone_root / "skills_index.json")
            registry.sync_editorial_bundles(standalone_root)

            # Unified sequence: single compatibility report in preview_registry.preview
            with patch("generate_index.find_repo_root", return_value=unified_root):
                registry.preview(unified_root)

            self.assertEqual(_snapshot_tree(unified_root), _snapshot_tree(standalone_root))
            by_id = {row["id"]: row for row in json.loads((unified_root / "skills_index.json").read_text())}
            self.assertEqual(by_id["alpha-skill"]["category"], "testing")
            self.assertEqual(by_id["alpha-skill"]["technologies"], ["vitest"])
            self.assertEqual(by_id["beta-skill"]["category"], "development")


if __name__ == '__main__':
    unittest.main()
