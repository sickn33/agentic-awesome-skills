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


audit_consistency = load_module(
    "tools/scripts/audit_consistency.py",
    "audit_consistency_test",
)


class AuditConsistencyTests(unittest.TestCase):
    def manifest_entries(self, total_skills: int):
        return [
            {
                "id": f"demo-{index}",
                "path": f"skills/demo-{index}",
                "category": "testing",
                "name": f"demo-{index}",
                "description": "Demo skill.",
                "risk": "safe",
                "source": "test",
                "date_added": "2026-03-21",
            }
            for index in range(total_skills)
        ]

    def write_repo_state(self, root: Path, total_skills: int = 1304, count_label: str = "1,304+"):
        (root / "docs" / "users").mkdir(parents=True)
        (root / "docs" / "maintainers").mkdir(parents=True)
        (root / "docs" / "integrations" / "jetski-gemini-loader").mkdir(parents=True)
        (root / "data").mkdir(parents=True)
        (root / "apps" / "web-app" / "public").mkdir(parents=True)

        (root / "package.json").write_text(
            json.dumps(
                {
                    "name": "agentic-awesome-skills",
                    "version": "8.4.0",
                    "aasCore": {"includedFromMajor": 8, "status": "agent-first-preview"},
                    "description": f"AAS Core: complete local skill discovery, agent-owned selection, stack validation, and planning, backed by {count_label} agentic skills.",
                }
            ),
            encoding="utf-8",
        )
        manifest = json.dumps(self.manifest_entries(total_skills), indent=2)
        (root / "skills_index.json").write_text(manifest, encoding="utf-8")
        (root / "data" / "skills_index.json").write_text(manifest, encoding="utf-8")
        (root / "apps" / "web-app" / "public" / "skills.json.backup").write_text(manifest, encoding="utf-8")
        (root / "apps" / "web-app" / "public" / "skills.json").write_text(manifest, encoding="utf-8")
        (root / "README.md").write_text(
            f"""<!-- registry-sync: version=8.4.0; skills={total_skills}; stars=26132; updated_at=2026-03-21T00:00:00+00:00 -->
# Agentic Awesome Skills | AI Skills & AAS Core

> **Local, agent-owned skill stacks for coding agents—from complete catalog access to a reproducible, reviewable plan.**

[![GitHub stars](https://img.shields.io/badge/⭐%2026%2C000%2B%20Stars-gold?style=for-the-badge)](https://github.com/sickn33/agentic-awesome-skills/stargazers)

**Current release: V8.4.0.** This release includes AAS Core for complete local catalog search, agent-owned selection, manifest validation, planning, and diagnosis. Apply and recovery remain experimental and outside the supported preview path.

- **Broad coverage with real utility**: {count_label} skills across development, testing, security, infrastructure, product, and marketing.

**Start here:** [Install in 1 minute](#installation) · [Recommended plugins](#recommended-specialized-plugins) · [Choose your tool](#choose-your-tool) · [📚 Browse {count_label} Skills](#browse-{total_skills}-skills) · [Bundles & workflows](#bundles--workflows) · [Support the project](#support-the-project)
""",
            encoding="utf-8",
        )
        (root / "docs" / "users" / "getting-started.md").write_text(
            "# Getting Started with AAS Core\n",
            encoding="utf-8",
        )
        (root / "docs" / "users" / "claude-code-skills.md").write_text(
            f"- It includes {count_label} skills instead of a narrow single-domain starter pack.\n",
            encoding="utf-8",
        )
        (root / "docs" / "users" / "gemini-cli-skills.md").write_text(
            f"- It helps new users get started with bundles and workflows rather than forcing a cold start from {count_label} files.\n",
            encoding="utf-8",
        )
        (root / "docs" / "users" / "usage.md").write_text(
            f"✅ **Downloaded {count_label} skill files**\n- You installed a toolbox with {count_label} tools\nDon't try to use all {count_label} skills at once.\nNo. Even though you have {count_label} skills installed locally\n",
            encoding="utf-8",
        )
        (root / "docs" / "users" / "visual-guide.md").write_text(
            f"{count_label} skills live here\n{count_label} total\n{count_label} SKILLS\n",
            encoding="utf-8",
        )
        (root / "docs" / "users" / "bundles.md").write_text(
            f'### 🚀 The "Essentials" Pack\n_Last updated: June 2026 | Total Skills: {count_label} | Total Bundles: 1_\n',
            encoding="utf-8",
        )
        (root / "docs" / "users" / "kiro-integration.md").write_text(
            f"- **Domain expertise** across {count_label} specialized areas\n",
            encoding="utf-8",
        )
        (root / "docs" / "maintainers" / "repo-growth-seo.md").write_text(
            f"> Installable GitHub library of {count_label} agentic skills for Claude Code, Cursor, Codex CLI, Autohand Code, Gemini CLI, Antigravity, and other AI coding assistants.\n> Installable GitHub library of {count_label} agentic skills for Claude Code, Cursor, Codex CLI, Autohand Code, Gemini CLI, Antigravity, and more. Includes installer CLI, bundles, workflows, and official/community skill collections.\n- use a clean preview image that says `{count_label} Agentic Skills`;\n",
            encoding="utf-8",
        )
        (root / "docs" / "maintainers" / "skills-update-guide.md").write_text(
            f"- All {count_label} skills from the skills directory\n",
            encoding="utf-8",
        )
        (root / "docs" / "integrations" / "jetski-cortex.md").write_text(
            f"{count_label} skill\nWith {count_label} skills, this approach\n",
            encoding="utf-8",
        )
        (root / "docs" / "integrations" / "jetski-gemini-loader" / "README.md").write_text(
            f"This pattern avoids context overflow when you have {count_label} skills installed.\n",
            encoding="utf-8",
        )

    def test_local_consistency_passes_for_aligned_docs(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            self.write_repo_state(root)

            issues = audit_consistency.find_local_consistency_issues(root)

            self.assertEqual(issues, [])

    def test_audit_catches_stale_plugin_counts_from_the_audited_checkout(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            self.write_repo_state(root)
            (root / "data/specialized-plugin-candidates.json").write_text('{"candidates":[{"id":"sample"}]}')
            (root / "data/editorial-bundles.json").write_text(json.dumps({
                "bundles": [{"id": "sample", "name": "Sample", "audience": "Test", "skills": [{"id": "a"}]}]
            }))
            readme = root / "README.md"
            with readme.open("a") as out:
                out.write("\n<!-- specialized-plugins:start -->\n\n| Plugin | Skills | Best for |\n"
                          "| --- | ---: | --- |\n| Sample | 2 | Test |\n\n<!-- specialized-plugins:end -->\n")
            self.assertTrue(any("README.md" in issue for issue in audit_consistency.find_local_consistency_issues(root)))
            readme.write_text(readme.read_text().replace("| Sample | 2 |", "| Sample | 1 |"))
            self.assertEqual(audit_consistency.find_local_consistency_issues(root), [])

    def test_local_consistency_flags_stale_claims(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            self.write_repo_state(root, count_label="1,304+")
            (root / "docs" / "users" / "usage.md").write_text(
                "✅ **Downloaded 1,273+ skill files**\n",
                encoding="utf-8",
            )

            issues = audit_consistency.find_local_consistency_issues(root)

            self.assertTrue(any("docs/users/usage.md" in issue for issue in issues))

    def test_local_consistency_flags_manifest_mirror_drift(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            self.write_repo_state(root)
            (root / "data" / "skills_index.json").write_text(
                json.dumps(self.manifest_entries(1), indent=2),
                encoding="utf-8",
            )

            issues = audit_consistency.find_local_consistency_issues(root)

            self.assertTrue(any("data/skills_index.json" in issue for issue in issues))

    def test_local_consistency_flags_current_core_recommender_copy(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            self.write_repo_state(root)
            (root / "apps" / "web-app" / "scripts").mkdir(parents=True)
            (root / "apps" / "web-app" / "scripts" / "prerender-routes.js").write_text(
                "const copy = 'Discover. Recommend. Validate. Preview.';\n",
                encoding="utf-8",
            )

            issues = audit_consistency.find_local_consistency_issues(root)

            self.assertTrue(any("apps/web-app/scripts/prerender-routes.js" in issue for issue in issues))

    def test_local_consistency_flags_missing_manifest_fields(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            self.write_repo_state(root)
            broken_manifest = self.manifest_entries(1)
            del broken_manifest[0]["risk"]
            manifest_text = json.dumps(broken_manifest, indent=2)
            (root / "skills_index.json").write_text(manifest_text, encoding="utf-8")
            (root / "data" / "skills_index.json").write_text(manifest_text, encoding="utf-8")
            (root / "apps" / "web-app" / "public" / "skills.json.backup").write_text(
                manifest_text,
                encoding="utf-8",
            )
            (root / "apps" / "web-app" / "public" / "skills.json").write_text(
                manifest_text,
                encoding="utf-8",
            )

            issues = audit_consistency.find_local_consistency_issues(root)

            self.assertTrue(any("missing required fields: risk" in issue for issue in issues))


if __name__ == "__main__":
    unittest.main()
