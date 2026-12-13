import copy
import json
import os
import importlib.util
import errno
import pathlib
import sys
import tempfile
import threading
from unittest import mock
import unittest


REPO_ROOT = pathlib.Path(__file__).resolve().parents[3]
TOOLS_SCRIPTS = REPO_ROOT / "tools" / "scripts"


def load_module(module_path: pathlib.Path, module_name: str):
    sys.path.insert(0, str(module_path.parent))
    spec = importlib.util.spec_from_file_location(module_name, module_path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


editorial_bundles = load_module(
    TOOLS_SCRIPTS / "sync_editorial_bundles.py",
    "sync_editorial_bundles",
)
plugin_compatibility = load_module(
    TOOLS_SCRIPTS / "plugin_compatibility.py",
    "plugin_compatibility_json",
)
get_bundle_skills = load_module(
    TOOLS_SCRIPTS / "get-bundle-skills.py",
    "get_bundle_skills_json",
)


def relative_posix(path: pathlib.Path, root: pathlib.Path) -> str:
    return path.relative_to(root).as_posix()


class EditorialBundlesTests(unittest.TestCase):
    def setUp(self):
        self.manifest_bundles = editorial_bundles.load_editorial_bundles(REPO_ROOT)
        self.compatibility_report = plugin_compatibility.load_plugin_compatibility(REPO_ROOT)
        self.compatibility_by_id = plugin_compatibility.compatibility_by_skill_id(self.compatibility_report)

    def test_manifest_has_unique_ids_and_existing_skills(self):
        bundle_ids = [bundle["id"] for bundle in self.manifest_bundles]
        self.assertEqual(len(bundle_ids), len(set(bundle_ids)))

        for bundle in self.manifest_bundles:
            self.assertEqual(
                get_bundle_skills.get_bundle_skills([bundle["name"]]),
                sorted(skill["id"] for skill in bundle["skills"]),
            )
            self.assertTrue(bundle["skills"], f'bundle "{bundle["id"]}" should not be empty')
            for skill in bundle["skills"]:
                self.assertTrue((REPO_ROOT / "skills" / skill["id"]).exists())

    def test_migrations_preserve_skills_and_resolve_retired_names(self):
        payload = json.loads((REPO_ROOT / "data/editorial-bundles.json").read_text())
        by_id = {b["id"]: b for b in payload["bundles"]}
        for migration in payload["migrations"]:
            self.assertNotIn(migration["from"], by_id)
            expected = sorted(s["id"] for s in by_id[migration["to"]]["skills"])
            self.assertEqual(get_bundle_skills.get_bundle_skills([migration["from"]]), expected)
            self.assertEqual(get_bundle_skills.get_bundle_skills([migration["name"]]), expected)
            self.assertTrue(set(migration["preservedSkills"]) <= set(expected))

    def test_migration_rejects_loss_missing_target_live_duplicate_and_ambiguous_alias(self):
        bundles = [
            {"id": "new", "aliases": ["old"], "skills": [{"id": "keep"}]},
            {"id": "other", "skills": [{"id": "keep"}]},
        ]
        payload = {"migrations": [{"from": "old", "to": "new", "preservedSkills": ["keep"]}]}
        editorial_bundles._validate_bundle_migrations(payload, bundles)
        for field, value in [("preservedSkills", ["lost"]), ("to", "missing"), ("from", "new")]:
            bad = copy.deepcopy(payload)
            bad["migrations"][0][field] = value
            with self.assertRaises(ValueError):
                editorial_bundles._validate_bundle_migrations(bad, bundles)
        bad = copy.deepcopy(payload)
        bad["migrations"].append(copy.deepcopy(bad["migrations"][0]))
        with self.assertRaises(ValueError):
            editorial_bundles._validate_bundle_migrations(bad, bundles)
        for aliases in [["old"], ["new"]]:
            bad_bundles = copy.deepcopy(bundles)
            bad_bundles[1]["aliases"] = aliases
            with self.assertRaises(ValueError):
                editorial_bundles._validate_bundle_migrations(payload, bad_bundles)

    def test_bundles_doc_matches_renderer(self):
        metadata = editorial_bundles.load_metadata(str(REPO_ROOT))
        expected = editorial_bundles.render_bundles_doc(
            REPO_ROOT,
            metadata,
            self.manifest_bundles,
            self.compatibility_by_id,
        )
        actual = (REPO_ROOT / "docs" / "users" / "bundles.md").read_text(encoding="utf-8")
        self.assertEqual(actual, expected)

    def test_get_bundle_skills_reads_json_manifest_by_name_and_id(self):
        expected = [
            "concise-planning",
            "git-pushing",
            "lint-and-validate",
            "systematic-debugging",
            "test-driven-development",
        ]
        self.assertEqual(get_bundle_skills.get_bundle_skills(["Essentials"]), expected)
        self.assertEqual(get_bundle_skills.get_bundle_skills(["essentials"]), expected)
        web_wizard_skills = get_bundle_skills.get_bundle_skills(["web-wizard"])
        self.assertIn("form-cro", web_wizard_skills)
        self.assertIn("react-best-practices", web_wizard_skills)
        self.assertIn(
            "game-development/game-design",
            get_bundle_skills.get_bundle_skills(["indie-game-dev"]),
        )

    def test_oss_maintainer_bundle_contains_local_workflow_dependencies(self):
        skill_ids = {
            skill["id"]
            for skill in next(
                bundle for bundle in self.manifest_bundles if bundle["id"] == "oss-maintainer"
            )["skills"]
        }
        self.assertTrue(
            {"commit", "create-branch", "create-pr", "pr-writer"}.issubset(skill_ids)
        )

    def test_generated_bundle_plugin_contains_expected_skills(self):
        essentials_plugin = REPO_ROOT / "plugins" / "agentic-bundle-essentials" / "skills"
        expected_ids = {
            skill["id"]
            for skill in next(bundle for bundle in self.manifest_bundles if bundle["id"] == "essentials")["skills"]
        }
        actual_ids = {
            relative_posix(path, essentials_plugin)
            for path in essentials_plugin.rglob("SKILL.md")
        }
        self.assertEqual(actual_ids, {f"{skill_id}/SKILL.md" for skill_id in expected_ids})

        sample_skill_dir = essentials_plugin / "concise-planning"
        self.assertTrue((sample_skill_dir / "SKILL.md").is_file())

    def test_agent_plugin_manifest_is_closed_and_schema_pinned(self):
        metadata = editorial_bundles.load_metadata(str(REPO_ROOT))
        essentials = next(
            bundle for bundle in self.manifest_bundles if bundle["id"] == "essentials"
        )
        manifest = editorial_bundles._bundle_agent_plugin_manifest(metadata, essentials)

        self.assertEqual(manifest["$schema"], editorial_bundles.AGENT_PLUGIN_SCHEMA_URL)
        self.assertEqual(manifest["name"], "agentic-bundle-essentials")
        self.assertNotIn("skills", manifest)
        self.assertNotIn("interface", manifest)

        with self.assertRaisesRegex(ValueError, "unsupported field: skills"):
            editorial_bundles._validate_agent_plugin_manifest(
                {**manifest, "skills": "./skills/"}
            )

        with self.assertRaisesRegex(ValueError, "Invalid Agent Plugins manifest name"):
            editorial_bundles._validate_agent_plugin_manifest(
                {**manifest, "name": "invalid--name"}
            )

    def test_flagship_codex_manifest_has_public_listing_metadata_and_assets(self):
        metadata = editorial_bundles.load_metadata(str(REPO_ROOT))
        flagship = next(
            bundle
            for bundle in self.manifest_bundles
            if bundle["id"] == editorial_bundles.FLAGSHIP_BUNDLE_ID
        )
        manifest = editorial_bundles._bundle_codex_plugin_manifest(metadata, flagship)
        interface = manifest["interface"]

        self.assertEqual(interface["websiteURL"], editorial_bundles.CATALOG_URL)
        self.assertEqual(
            interface["privacyPolicyURL"],
            editorial_bundles.PRIVACY_POLICY_URL,
        )
        self.assertEqual(
            interface["termsOfServiceURL"],
            editorial_bundles.TERMS_OF_SERVICE_URL,
        )
        self.assertEqual(interface["logo"], "./assets/logo.png")
        self.assertEqual(interface["composerIcon"], "./assets/composer-icon.png")

        plugin_root = REPO_ROOT / "plugins" / "agentic-bundle-aas-agent-mcp-builder"
        for relative_path, source_path in editorial_bundles._bundle_asset_sources(
            REPO_ROOT,
            flagship,
        ).items():
            self.assertEqual(
                (plugin_root / relative_path).read_bytes(),
                source_path.read_bytes(),
            )

    def test_flagship_asset_sources_reject_symlinks(self):
        with (
            tempfile.TemporaryDirectory() as temp_dir,
            tempfile.TemporaryDirectory() as external_dir,
        ):
            root = pathlib.Path(temp_dir)
            source_path = root / next(iter(editorial_bundles.FLAGSHIP_ASSET_SOURCES.values()))
            source_path.parent.mkdir(parents=True)
            external_asset = pathlib.Path(external_dir) / "build-host-secret.png"
            external_asset.write_bytes(b"sensitive build-host content")
            source_path.symlink_to(external_asset)

            with self.assertRaisesRegex(ValueError, "must not contain a symlink"):
                editorial_bundles._bundle_asset_sources(
                    root,
                    {"id": editorial_bundles.FLAGSHIP_BUNDLE_ID},
                )

    def test_flagship_asset_sources_reject_symlinked_parent(self):
        with (
            tempfile.TemporaryDirectory() as temp_dir,
            tempfile.TemporaryDirectory() as external_dir,
        ):
            root = pathlib.Path(temp_dir)
            configured_source = next(iter(editorial_bundles.FLAGSHIP_ASSET_SOURCES.values()))
            external_root = pathlib.Path(external_dir)
            external_asset = external_root.joinpath(*configured_source.parts[1:])
            external_asset.parent.mkdir(parents=True)
            external_asset.write_bytes(b"sensitive build-host content")
            (root / configured_source.parts[0]).symlink_to(
                external_root,
                target_is_directory=True,
            )

            with self.assertRaisesRegex(ValueError, "must not contain a symlink"):
                editorial_bundles._bundle_asset_sources(
                    root,
                    {"id": editorial_bundles.FLAGSHIP_BUNDLE_ID},
                )

    def test_portable_skill_export_preserves_body_and_moves_aas_metadata(self):
        source = """---
name: sample-skill
description: Use this skill for a sample task.
risk: safe
source: community
tags: [sample, portable]
---

# Sample Skill

Keep this body byte-for-byte.
"""
        exported = editorial_bundles._portable_skill_markdown(source)
        frontmatter = editorial_bundles.parse_frontmatter(exported)

        self.assertEqual(
            set(frontmatter),
            {"name", "description", "metadata"},
        )
        self.assertEqual(frontmatter["metadata"]["aas-risk"], "safe")
        self.assertEqual(frontmatter["metadata"]["aas-source"], "community")
        self.assertEqual(
            frontmatter["metadata"]["aas-tags"],
            '["sample","portable"]',
        )
        self.assertTrue(
            exported.endswith("# Sample Skill\n\nKeep this body byte-for-byte.\n")
        )

    def test_generated_agent_plugin_skills_use_standard_frontmatter(self):
        allowed_fields = editorial_bundles.AGENT_SKILL_ALLOWED_FIELDS
        for plugin_root in sorted((REPO_ROOT / "plugins").glob("agentic-bundle-*")):
            for skill_root in sorted((plugin_root / "skills").iterdir()):
                if not skill_root.is_dir():
                    continue
                frontmatter = editorial_bundles.parse_frontmatter(
                    (skill_root / "SKILL.md").read_text(encoding="utf-8")
                )
                self.assertFalse(
                    set(frontmatter) - allowed_fields,
                    f"non-standard frontmatter in {skill_root}",
                )
                self.assertEqual(frontmatter["name"], skill_root.name)
                self.assertLessEqual(len(frontmatter["name"]), 64)
                self.assertTrue(frontmatter["description"])
                self.assertLessEqual(len(frontmatter["description"]), 1024)
                self.assertTrue(
                    all(
                        isinstance(key, str) and isinstance(value, str)
                        for key, value in frontmatter.get("metadata", {}).items()
                    ),
                    f"metadata must contain only string pairs in {skill_root}",
                )

    def test_agent_plugin_eligibility_flattens_unambiguous_qualified_skills(self):
        essentials = next(
            bundle for bundle in self.manifest_bundles if bundle["id"] == "essentials"
        )
        essentials_status = editorial_bundles._bundle_target_status(
            essentials,
            self.compatibility_by_id,
        )
        self.assertTrue(essentials_status["agent_plugins"])

        indie_game = next(
            bundle for bundle in self.manifest_bundles if bundle["id"] == "indie-game-dev"
        )
        indie_game_status = editorial_bundles._bundle_target_status(
            indie_game,
            self.compatibility_by_id,
        )
        self.assertTrue(indie_game_status["codex"])
        self.assertTrue(indie_game_status["claude"])
        self.assertTrue(indie_game_status["agent_plugins"])
        self.assertTrue(editorial_bundles._bundle_has_flat_skill_layout(indie_game))

        ambiguous_bundle = {
            "skills": [
                {"id": "first/game-design"},
                {"id": "second/game-design"},
            ]
        }
        self.assertFalse(
            editorial_bundles._bundle_has_flat_skill_layout(ambiguous_bundle)
        )

        ambiguous_compatibility = {
            "first/game-design": {
                "targets": {"codex": "supported", "claude": "supported"},
                "setup": {"type": "none"},
            },
            "second/game-design": {
                "targets": {"codex": "supported", "claude": "supported"},
                "setup": {"type": "none"},
            },
        }
        ambiguous_status = editorial_bundles._bundle_target_status(
            ambiguous_bundle,
            ambiguous_compatibility,
        )
        self.assertTrue(ambiguous_status["codex"])
        self.assertTrue(ambiguous_status["claude"])
        self.assertFalse(ambiguous_status["agent_plugins"])

    def test_agent_plugin_pilot_manifests_are_generated(self):
        for bundle_id in ("essentials", "skill-author", "aas-agent-mcp-builder"):
            manifest_path = (
                REPO_ROOT
                / "plugins"
                / f"agentic-bundle-{bundle_id}"
                / "plugin.json"
            )
            self.assertTrue(manifest_path.is_file(), f"missing {manifest_path}")

    def test_generated_plugins_cover_manifest_during_source_only_prs(self):
        generated_plugins = {
            path.name
            for path in (REPO_ROOT / "plugins").iterdir()
            if path.is_dir() and path.name.startswith("agentic-bundle-")
        }
        expected_plugins = {
            f'agentic-bundle-{bundle["id"]}'
            for bundle in self.manifest_bundles
            if any(
                all(
                    self.compatibility_by_id[skill["id"]]["targets"][target] == "supported"
                    for skill in bundle["skills"]
                )
                for target in ("codex", "claude")
            )
        }
        self.assertFalse(
            expected_plugins - generated_plugins,
            f"generated bundle plugins are missing: {sorted(expected_plugins - generated_plugins)}",
        )

    def test_plugin_sync_prunes_stale_bundle_directories(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = pathlib.Path(temp_dir)
            stale_plugins = [
                root / "plugins" / name
                for name in ("agentic-bundle-retired", "aasb-retired")
            ]
            for plugin in stale_plugins:
                plugin.mkdir(parents=True)
                (plugin / "marker.txt").write_text("stale", encoding="utf-8")

            editorial_bundles.sync_editorial_bundle_plugins(root, {}, [], {})

            for plugin in stale_plugins:
                self.assertFalse(plugin.exists())

    def test_codex_bundle_plugin_names_keep_qualified_skill_names_valid(self):
        max_name_length = 64

        for bundle in self.manifest_bundles:
            support = all(
                self.compatibility_by_id[skill["id"]]["targets"]["codex"] == "supported"
                for skill in bundle["skills"]
            )
            if not support:
                continue

            plugin_name = editorial_bundles._bundle_codex_plugin_name(bundle["id"])
            manifest = editorial_bundles._bundle_codex_plugin_manifest(
                editorial_bundles.load_metadata(str(REPO_ROOT)),
                bundle,
            )
            self.assertEqual(manifest["name"], plugin_name)
            if bundle.get("defaultPrompts"):
                self.assertEqual(manifest["interface"]["defaultPrompt"], bundle["defaultPrompts"])
            else:
                self.assertEqual(len(manifest["interface"]["defaultPrompt"]), 2)
                self.assertTrue(
                    all(
                        len(prompt) <= 128
                        for prompt in manifest["interface"]["defaultPrompt"]
                    )
                )
            if bundle.get("positioning"):
                self.assertEqual(manifest["interface"]["shortDescription"], bundle["positioning"])
            self.assertLessEqual(
                len(plugin_name),
                max_name_length,
                f'Codex plugin name too long for bundle "{bundle["id"]}"',
            )
            for skill in bundle["skills"]:
                qualified_name = f'{plugin_name}:{skill["id"]}'
                self.assertLessEqual(
                    len(qualified_name),
                    max_name_length,
                    f'Codex qualified skill name too long: {qualified_name}',
                )

    def test_manifest_rejects_bundle_ids_with_path_traversal(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            temp_root = pathlib.Path(temp_dir)
            skill_dir = temp_root / "skills" / "safe-skill"
            skill_dir.mkdir(parents=True, exist_ok=True)

            payload = {
                "bundles": [
                    {
                        "id": "../../outside",
                        "name": "Safe Bundle",
                        "group": "Security",
                        "emoji": "🛡️",
                        "tagline": "Test bundle",
                        "audience": "Testers",
                        "description": "Testers",
                        "skills": [{"id": "safe-skill", "summary": "ok"}],
                    }
                ]
            }

            with self.assertRaisesRegex(ValueError, "Invalid editorial bundle id"):
                editorial_bundles._validate_editorial_bundles(temp_root, payload)

    def test_sample_bundle_copy_matches_source_file_inventory(self):
        sample_bundle = next(bundle for bundle in self.manifest_bundles if bundle["id"] == "aas-documents-presentations")
        plugin_skills_root = REPO_ROOT / "plugins" / "agentic-bundle-aas-documents-presentations" / "skills"

        for skill in sample_bundle["skills"]:
            source_dir = REPO_ROOT / "skills" / skill["id"]
            copied_dir = plugin_skills_root / skill["id"]
            self.assertTrue(copied_dir.is_dir(), f'copied skill dir missing for {skill["id"]}')

            source_files = sorted(
                relative_posix(path, source_dir)
                for path in source_dir.rglob("*")
                if path.is_file()
            )
            copied_files = sorted(
                relative_posix(path, copied_dir)
                for path in copied_dir.rglob("*")
                if path.is_file()
            )
            self.assertEqual(copied_files, source_files, f'copied bundle skill should match source inventory for {skill["id"]}')

    def test_root_plugins_only_include_supported_skills_for_target(self):
        codex_root = REPO_ROOT / "plugins" / "agentic-awesome-skills" / "skills"
        claude_root = REPO_ROOT / "plugins" / "agentic-awesome-skills-claude" / "skills"

        for skill_id, compatibility in self.compatibility_by_id.items():
            codex_path = codex_root / skill_id
            claude_path = claude_root / skill_id
            self.assertEqual(
                codex_path.exists(),
                compatibility["targets"]["codex"] == "supported",
                f"Codex root plugin inclusion mismatch for {skill_id}",
            )
            self.assertEqual(
                claude_path.exists(),
                compatibility["targets"]["claude"] == "supported",
                f"Claude root plugin inclusion mismatch for {skill_id}",
            )

    def test_plugin_inventory_repairs_content_modes_and_stale_paths(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = pathlib.Path(temp_dir)
            canonical = root / "skills" / "sample"
            canonical.mkdir(parents=True)
            primary = canonical / "SKILL.md"
            primary.write_text("canonical\n", encoding="utf-8")
            executable = canonical / "helper.sh"
            executable.write_text("# inert\n", encoding="utf-8")
            executable.chmod(0o755)
            destination = root / "plugin"

            def build():
                inventory = {}
                editorial_bundles.SkillInventory(root).add_skills(inventory, ["sample"])
                editorial_bundles._add_generated_file(inventory, ".codex-plugin/plugin.json", b"{}\n")
                return inventory

            inventory = build()
            editorial_bundles._sync_plugin_inventory(destination, inventory)
            mirror = destination / "skills" / "sample"
            self.assertEqual((mirror / "helper.sh").stat().st_mode & 0o777, 0o755)
            with mock.patch.object(editorial_bundles, "_replace_directory_atomically") as replace:
                editorial_bundles._sync_plugin_inventory(destination, inventory)
                replace.assert_not_called()

            mirrored_primary = mirror / "SKILL.md"
            before = mirrored_primary.stat()
            mirrored_primary.write_text("Canonical\n", encoding="utf-8")
            os.utime(mirrored_primary, ns=(before.st_atime_ns, before.st_mtime_ns))
            self.assertEqual(
                editorial_bundles._inventory_drift(destination, inventory),
                "stale mirrored file: skills/sample/SKILL.md",
            )
            editorial_bundles._sync_plugin_inventory(destination, inventory)
            self.assertEqual(mirrored_primary.read_bytes(), primary.read_bytes())

            (mirror / "helper.sh").chmod(0o644)
            self.assertEqual(
                editorial_bundles._inventory_drift(destination, inventory),
                "incorrect mirrored file mode: skills/sample/helper.sh",
            )
            editorial_bundles._sync_plugin_inventory(destination, inventory)
            self.assertEqual((mirror / "helper.sh").stat().st_mode & 0o777, 0o755)

            (destination / "README.md").write_text("extra", encoding="utf-8")
            self.assertEqual(
                editorial_bundles._inventory_drift(destination, inventory),
                "unexpected mirrored file: README.md",
            )
            executable.rename(canonical / "renamed.sh")
            inventory = build()
            editorial_bundles._sync_plugin_inventory(destination, inventory)
            self.assertFalse((destination / "README.md").exists())
            self.assertFalse((mirror / "helper.sh").exists())
            self.assertTrue((mirror / "renamed.sh").is_file())
            self.assertIsNone(editorial_bundles._inventory_drift(destination, inventory))

            mirrored_primary.unlink()
            mirrored_primary.symlink_to(primary)
            with self.assertRaisesRegex(ValueError, "unexpected symlink: skills/sample/SKILL.md"):
                editorial_bundles._sync_plugin_inventory(destination, inventory)
            self.assertEqual(primary.read_text(encoding="utf-8"), "canonical\n")

            link = root / "linked-plugin"
            link.symlink_to(destination, target_is_directory=True)
            with self.assertRaisesRegex(ValueError, "must not be a symlink"):
                editorial_bundles._sync_plugin_inventory(link, inventory)

    def test_shared_source_snapshot_is_reused_only_within_one_run(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = pathlib.Path(temp_dir)
            parent = root / "skills" / "sample"
            nested = parent / "nested"
            nested.mkdir(parents=True)
            (parent / "SKILL.md").write_bytes(b"parent")
            primary = nested / "SKILL.md"
            primary.write_bytes(b"first")
            (parent / "alias").symlink_to(primary)
            sources = editorial_bundles.SkillInventory(root)
            first, second = {}, {}
            sources.add_skills(first, ["sample"])
            primary.write_bytes(b"other")
            sources.add_skills(second, ["sample/nested"])
            key = "skills/sample/nested/SKILL.md"
            self.assertIs(first["skills/sample/alias"], second[key])
            self.assertEqual(second[key].content, b"first")
            fresh = {}
            editorial_bundles.SkillInventory(root).add_skills(fresh, ["sample/nested"])
            self.assertEqual(fresh[key].content, b"other")

    def test_staging_preserves_empty_dirs_and_independent_files(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = pathlib.Path(temp_dir)
            entry = editorial_bundles.MirroredFile(b"data", 0o640)
            inventory = {"a/b/file": entry, "a/b": None, "a/empty": None, "a": None}
            for name in ("one", "two"):
                editorial_bundles._sync_plugin_inventory(root / name, inventory)
                self.assertIsNone(editorial_bundles._inventory_drift(root / name, inventory))
            first = root / "one/a/b/file"
            first.write_bytes(b"changed")
            self.assertEqual((root / "two/a/b/file").read_bytes(), b"data")
            self.assertEqual(editorial_bundles._inventory_drift(root / "one", inventory),
                             "stale mirrored file: a/b/file")
            (root / "one/z").symlink_to(first)
            with self.assertRaisesRegex(ValueError, "unexpected symlink"):
                editorial_bundles._sync_plugin_inventory(root / "one", inventory)
            self.assertEqual(first.read_bytes(), b"changed")

    def test_parallel_plugins_check_and_stage_independent_snapshots(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = pathlib.Path(temp_dir)
            inventory = {"file": editorial_bundles.MirroredFile(b"data", 0o751)}
            jobs = [("one", inventory), ("two", inventory)]
            original = editorial_bundles._inventory_drift
            barrier = threading.Barrier(2, timeout=10)

            def inspect(path, expected):
                barrier.wait()
                return original(path, expected)

            with mock.patch.object(editorial_bundles, "_inventory_drift", inspect):
                editorial_bundles._process_plugins(root, iter(jobs))
                editorial_bundles._process_plugins(root, iter(jobs), check=True)
            (root / "one/file").write_bytes(b"edit")
            self.assertEqual((root / "two/file").read_bytes(), b"data")
            with self.assertRaisesRegex(ValueError, "Bundle plugin one: stale mirrored file"):
                editorial_bundles._process_plugins(root, iter(jobs), check=True)
            with self.assertRaisesRegex(ValueError, "Duplicate plugin destination"):
                editorial_bundles._process_plugins(root, iter(jobs + [("ONE", inventory)]))

    def test_parallel_plugins_reject_symlinks_even_after_drift(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = pathlib.Path(temp_dir)
            for name in ("one", "two"):
                (root / name).mkdir()
            (root / "two/a").write_bytes(b"stale")
            (root / "two/z").symlink_to(root / "one", target_is_directory=True)
            for check in (True, False):
                with self.assertRaisesRegex(ValueError, "unexpected symlink"):
                    editorial_bundles._process_plugins(root, iter([("one", {}), ("two", {})]), check=check)
                self.assertTrue((root / "two/z").is_symlink())

    def test_parallel_failed_install_rolls_back_and_joins_sibling(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = pathlib.Path(temp_dir)
            jobs = [(name, {"new": editorial_bundles.MirroredFile(b"new")}) for name in ("one", "two")]
            for name, _ in jobs:
                (root / name).mkdir()
                (root / name / "old").write_bytes(b"old")
            replace = os.replace
            barrier = threading.Barrier(2, timeout=10)

            def install(source, destination):
                if ".staging-" in source.name:
                    barrier.wait()
                    if destination == root / "one":
                        raise OSError("install failed")
                replace(source, destination)

            with mock.patch.object(os, "replace", install):
                with self.assertRaisesRegex(OSError, "install failed"):
                    editorial_bundles._process_plugins(root, iter(jobs))
            self.assertEqual((root / "one/old").read_bytes(), b"old")
            self.assertEqual((root / "two/new").read_bytes(), b"new")
            self.assertEqual(sorted(p.name for p in root.iterdir()), ["one", "two"])

    def test_failed_staging_leaves_original_and_no_temporary_paths(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = pathlib.Path(temp_dir)
            destination = root / "plugin"
            destination.mkdir()
            (destination / "old").write_bytes(b"original")
            inventory = {"new": editorial_bundles.MirroredFile(b"updated")}
            with mock.patch("builtins.open", side_effect=OSError("write failed")):
                with self.assertRaisesRegex(OSError, "write failed"):
                    editorial_bundles._sync_plugin_inventory(destination, inventory)
            self.assertEqual(list(root.iterdir()), [destination])
            self.assertEqual((destination / "old").read_bytes(), b"original")

    def test_portable_markdown_is_transformed_once_per_unique_skill(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = pathlib.Path(temp_dir)
            canonical = root / "skills" / "nested" / "sample"
            canonical.mkdir(parents=True)
            (canonical / "SKILL.md").write_bytes(b"---\r\nname: sample\r\ndescription: Sample skill\r\n---\r\nBody\r\n")
            sources = editorial_bundles.SkillInventory(root)
            raw, first, second = {}, {}, {}
            with mock.patch.object(
                editorial_bundles, "_portable_skill_markdown", wraps=editorial_bundles._portable_skill_markdown
            ) as transform:
                sources.add_skills(raw, ["nested/sample"])
                sources.add_skills(first, ["nested/sample"], portable=True)
                sources.add_skills(second, ["nested/sample"], portable=True)
                transform.assert_called_once()
            self.assertEqual(first, second)
            self.assertIn(b"\r\n", raw["skills/nested/sample/SKILL.md"].content)
            markdown = next(entry.content for name, entry in first.items() if name.endswith("/SKILL.md"))
            self.assertNotIn(b"\r", markdown)

    def test_json_check_requires_canonical_serialization_and_regular_file(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = pathlib.Path(temp_dir)
            manifest = root / "plugin.json"
            manifest.write_text('{"name":"sample"}\n', encoding="utf-8")

            with self.assertRaisesRegex(ValueError, "is out of sync"):
                editorial_bundles._assert_json_matches(
                    manifest,
                    {"name": "sample"},
                    "sample manifest",
                    root,
                )

            manifest.write_bytes(b'{\r\n  "name": "sample"\r\n}\r\n')
            with self.assertRaisesRegex(ValueError, "is out of sync"):
                editorial_bundles._assert_json_matches(
                    manifest,
                    {"name": "sample"},
                    "sample manifest",
                    root,
                )

            external = root / "external"
            external.mkdir()
            (external / "plugin.json").write_text('{\n  "name": "sample"\n}\n', encoding="utf-8")
            linked_parent = root / "linked"
            linked_parent.symlink_to(external, target_is_directory=True)
            with self.assertRaisesRegex(ValueError, "path must not contain a symlink"):
                editorial_bundles._assert_json_matches(
                    linked_parent / "plugin.json",
                    {"name": "sample"},
                    "sample manifest",
                    root,
                )

    def test_remove_tree_retries_on_enotempty(self):
        target = REPO_ROOT / "plugins" / "agentic-awesome-skills" / "skills"
        calls = {"count": 0}

        def flaky_rmtree(path):
            calls["count"] += 1
            if calls["count"] == 1:
                raise OSError(errno.ENOTEMPTY, "Directory not empty")

        with mock.patch.object(editorial_bundles.shutil, "rmtree", side_effect=flaky_rmtree):
            with mock.patch.object(editorial_bundles.time, "sleep") as sleep_mock:
                editorial_bundles._remove_tree(target)

        self.assertEqual(calls["count"], 2)
        sleep_mock.assert_called_once()

    def test_replace_directory_atomically_swaps_only_after_staging_is_ready(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            temp_root = pathlib.Path(temp_dir)
            destination = temp_root / "plugin"
            old_file = destination / "skills" / "old.txt"
            old_file.parent.mkdir(parents=True, exist_ok=True)
            old_file.write_text("old", encoding="utf-8")

            observed = {}

            def populate(staging_root):
                new_file = staging_root / "skills" / "new.txt"
                new_file.parent.mkdir(parents=True, exist_ok=True)
                new_file.write_text("new", encoding="utf-8")

                observed["old_visible_during_populate"] = old_file.is_file()
                observed["new_hidden_during_populate"] = not (destination / "skills" / "new.txt").exists()

            editorial_bundles._replace_directory_atomically(destination, populate)

            self.assertTrue(observed["old_visible_during_populate"])
            self.assertTrue(observed["new_hidden_during_populate"])
            self.assertFalse(old_file.exists())
            self.assertTrue((destination / "skills" / "new.txt").is_file())


    def test_failed_install_restores_the_original_plugin_tree(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = pathlib.Path(temp_dir)
            destination = root / "plugin"
            destination.mkdir()
            (destination / "old.txt").write_bytes(b"old")
            replace = os.replace

            def fail_install(source, target):
                if ".staging-" in source.name:
                    raise OSError("injected install failure")
                replace(source, target)

            inventory = {"new.txt": editorial_bundles.MirroredFile(b"new")}
            with mock.patch.object(editorial_bundles.os, "replace", side_effect=fail_install):
                with self.assertRaisesRegex(OSError, "injected install failure"):
                    editorial_bundles._sync_plugin_inventory(destination, inventory)

            self.assertEqual(list(root.iterdir()), [destination])
            self.assertEqual((destination / "old.txt").read_bytes(), b"old")
            self.assertFalse((destination / "new.txt").exists())


if __name__ == "__main__":
    unittest.main()
