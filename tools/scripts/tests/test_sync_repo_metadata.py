import importlib.util
import json
import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


REPO_ROOT = Path(__file__).resolve().parents[3]
TOOLS_SCRIPTS_DIR = REPO_ROOT / "tools" / "scripts"
if str(TOOLS_SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_SCRIPTS_DIR))

from symlink_test_utils import symlink_or_skip


def load_module(relative_path: str, module_name: str):
    module_path = REPO_ROOT / relative_path
    spec = importlib.util.spec_from_file_location(module_name, module_path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    sys.modules[module_name] = module
    spec.loader.exec_module(module)
    return module


sync_repo_metadata = load_module(
    "tools/scripts/sync_repo_metadata.py",
    "sync_repo_metadata_test",
)
update_readme = sys.modules["update_readme"]

AGENT_SETUP_GUIDES = (
    ("aas-core.md", "codex"),
    ("codex-cli-skills.md", "codex"),
    ("claude-code-skills.md", "claude"),
)
AGENT_SETUP_VERSION_RE = re.compile(r"--host ([a-z-]+) --scope user --version ([0-9A-Za-z.+-]+)")
AGENT_SETUP_EXAMPLE_RELEASE_RE = re.compile(r"(These examples use release `v)[0-9A-Za-z.+-]+(`)")
AGENT_SETUP_PROSE_GUIDES = ("codex-cli-skills.md", "claude-code-skills.md")
# The fixture rewrites every copied guide to this fixed previous release and then
# asks the sync to move it to a target release. Neither value may come from
# package.json: the tests must pass both before a release bump and against the
# already-synced release candidate used by `release:rehearse`.
AGENT_SETUP_PREVIOUS_VERSION = "20.0.0"
AGENT_SETUP_TARGET_VERSION = "99.9.9"


def normalize_agent_setup_versions(content: str) -> str:
    normalized = AGENT_SETUP_VERSION_RE.sub(
        r"--host \1 --scope user --version <version>",
        content,
    )
    normalized = re.sub(r"(/SKILL\.md@v|--scope project --pin v)\d+\.\d+\.\d+", r"\1<version>", normalized)
    return AGENT_SETUP_EXAMPLE_RELEASE_RE.sub(r"\1<version>\2", normalized)


class SyncRepoMetadataTests(unittest.TestCase):
    def test_vercel_refreshes_only_web_inputs_from_the_new_index_without_remote_writes(self):
        command = json.loads((REPO_ROOT / "vercel.json").read_text())["buildCommand"]
        self.assertIn("npm run index && npm run sync:metadata -- --web-only && npm run app:build", command)
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            files = {
                "README.md": "Agentic Awesome Skills is a library of 1,000+ skills",
                "package.json": '{"version":"23.1.0","description":"keep","aasCore":{"includedFromMajor":15}}',
                "skills_index.json": '[{"id":"a"},{"id":"b"}]',
                "apps/web-app/index.html": "backed by 1,000+ skills",
                "apps/web-app/public/llms.txt": "- Current release: V22.0.0.\n- Skill count: 1,000+.\n",
                "docs/users/usage.md": "all 1,000+ skills",
                "docs/maintainers/repo-growth-seo.md": "1,000+ agentic skills",
            }
            for name, value in files.items():
                (root / name).parent.mkdir(parents=True, exist_ok=True)
                (root / name).write_text(value, encoding="utf-8")
            with patch.object(sync_repo_metadata, "find_repo_root", return_value=temp_dir), \
                    patch.object(sync_repo_metadata, "sync_github_about", side_effect=AssertionError), \
                    patch.object(sync_repo_metadata, "update_readme", side_effect=AssertionError), \
                    patch.object(sys, "argv", ["sync_repo_metadata.py", "--web-only"]):
                self.assertEqual(sync_repo_metadata.main(), 0)
                self.assertEqual(sync_repo_metadata.main(), 0)
            files["apps/web-app/index.html"] = "backed by 2+ skills"
            files["apps/web-app/public/llms.txt"] = "- Current release: V23.1.0.\n- Skill count: 2+.\n"
            files["docs/users/usage.md"] = "all 2+ skills"
            for name, value in files.items():
                self.assertEqual((root / name).read_text(encoding="utf-8"), value)
        for flag in ("--apply-github-about", "--refresh-volatile"):
            with patch.object(sys, "argv", ["sync_repo_metadata.py", "--web-only", flag]):
                with self.assertRaises(SystemExit):
                    sync_repo_metadata.parse_args()

    def test_localized_install_commands_follow_release_and_preserve_unrelated_versions(self):
        sync = sync_repo_metadata.sync_localized_install_pins
        target = {"version": "99.1.2-rc.3"}
        other = "v14.2.0 gh skill install other/repo foo --pin v14.2.0"
        self.assertEqual(sync(other, target), other)
        guides = set(sync_repo_metadata.localized_install_guides())
        for path in (REPO_ROOT / "docs_zh-CN").rglob("*.md"):
            content = path.read_text(encoding="utf-8")
            updated = sync(content, target)
            if updated != content:
                self.assertIn(path.relative_to(REPO_ROOT).as_posix(), guides)
                self.assertEqual(sync(updated, target), updated)
        readme = (REPO_ROOT / "docs_zh-CN/README.md").read_text(encoding="utf-8")
        self.assertIn("--tag v99.1.2-rc.3", sync(readme, target))
        self.assertIn("--pin v99.1.2-rc.3", sync(readme, target))

    def test_sync_curated_docs_updates_counts_and_versions(self):
        metadata = {
            "version": "8.4.0",
            "core_included": True,
            "core_included_from_major": 8,
            "total_skills": 1304,
            "total_skills_label": "1,304+",
        }

        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            (root / "README.md").write_text(
                """# 🌌 Agentic Awesome Skills: 1,304+ Agentic Skills for Claude Code, Gemini CLI, Cursor, Autohand Code, Copilot & More

> **Installable GitHub library of 1,273+ agentic skills for Claude Code, Cursor, Codex CLI, Autohand Code, Gemini CLI, Antigravity, and other AI coding assistants.**

**Current release: V8.3.0.** Trusted by 25k+ GitHub stargazers, this repository combines official and community skill collections with bundles, workflows, installation paths, and docs that help you go from first install to daily use quickly.

Codex or Claude inspects your project, enumerates its primary capabilities, searches and compares candidates across the complete local AAS catalog, and chooses the exact skills. Core imposes no semantic policy that favors a small stack; the manifest format has an explicit technical maximum of 128 skills. All 1,273 skills in the current catalog remain individually searchable, readable, and selectable. AAS Core does not rank or recommend skills. Its read-only `compose_stack` tool validates and returns the agent-owned manifest in memory; a client or the `aas` CLI persists the reviewed stack and its optional selection-evidence sidecar.

The 1,273+ reusable `SKILL.md` playbooks, specialized plugins, bundles, workflows, and direct installers remain important. They are the content, curation, distribution, and compatibility layers around AAS Core—not competing primary products.

- **Broad coverage with real utility**: 1,273+ skills across development, testing, security, infrastructure, product, and marketing.

- **Require capability coverage.** MCP session instructions require the agent to evaluate the full project surface—from architecture, domain behavior, data and integrations through testing, security, UX, deployment, and maintenance—then search each applicable capability, compare multiple candidates, cover it with a non-redundant skill or report a catalog gap, and avoid stopping at a minimal shortlist.

**Start here:** [Install in 1 minute](#installation) · [Recommended plugins](#recommended-specialized-plugins) · [Choose your tool](#choose-your-tool) · [📚 Browse 1,273+ Skills](#browse-1273-skills) · [Bundles & workflows](#bundles--workflows) · [Support the project](#support-the-project)

- [Browse 1,273+ Skills](#browse-1273-skills)

**Agentic Awesome Skills** (Release 8.3.0) is a large, installable skill library for AI coding assistants. It packages 1,273+ reusable `SKILL.md` playbooks, specialized plugins, bundles, workflows, generated catalogs, and a CLI installer so Claude Code, Codex CLI, Autohand Code, Cursor, Gemini CLI, Antigravity, and similar tools can reuse proven operating instructions instead of one-off prompts.
""",
                encoding="utf-8",
            )
            (root / "docs" / "users").mkdir(parents=True)
            (root / "docs" / "maintainers").mkdir(parents=True)
            (root / "docs" / "integrations" / "jetski-gemini-loader").mkdir(parents=True)
            (root / "apps" / "web-app" / "public").mkdir(parents=True)

            (root / "apps" / "web-app" / "index.html").write_text(
                '<meta name="description" content="AAS Core preview backed by 1,273+ cataloged skills">\n'
                '<title>AAS Core Preview | Agent-first stacks backed by 1,273+ skills</title>\n',
                encoding="utf-8",
            )
            (root / "apps" / "web-app" / "public" / "llms.txt").write_text(
                "> Installable GitHub library of 1,273+ agentic SKILL.md playbooks.\n"
                "- Current release: V8.3.0.\n"
                "- Release boundary: the published V8.3.0 package predates AAS Core.\n"
                "- Skill count: 1,273+.\n"
                "AAS Core preview is backed by the 1,273+ skill catalog.\n",
                encoding="utf-8",
            )

            (root / "docs" / "users" / "getting-started.md").write_text(
                "# Getting Started with Agentic Awesome Skills (V8.3.0)\n\n"
                "In release 8.3.0, the release-pinned flow.\n"
                "The 8.3.0 installer requires Git.\n"
                "git clone --branch v8.3.0 repo ./aas-review-v8.3.0\n"
                "gh skill preview sickn33/agentic-awesome-skills skills/brainstorming/SKILL.md@v8.3.0\n"
                "--pin v8.3.0\n"
                "For this published release, the commit is `1111111111111111111111111111111111111111`. Inspect the selected trees before activation; use the direct installer for its destination and update checks.\n",
                encoding="utf-8",
            )
            (root / "docs" / "users" / "aas-core.md").write_text(
                "Every current catalog skill is searchable, readable, selectable, and usable.\n",
                encoding="utf-8",
            )
            (root / "docs" / "users" / "claude-code-skills.md").write_text(
                "- It includes 1,273+ skills instead of a narrow single-domain starter pack.\n",
                encoding="utf-8",
            )
            (root / "docs" / "users" / "gemini-cli-skills.md").write_text(
                "- It helps new users get started with bundles and workflows rather than forcing a cold start from 1,273+ files.\n",
                encoding="utf-8",
            )
            (root / "docs" / "users" / "usage.md").write_text(
                "✅ **Downloaded 1,254+ skill files**\n- You installed a toolbox with 1,254+ tools\nDon't try to use all 1,254+ skills at once.\nNo. Even though you have 1,254+ skills installed locally\n",
                encoding="utf-8",
            )
            (root / "docs" / "users" / "visual-guide.md").write_text(
                "1,254+ skills live here\n1,254+ total\n1,254+ SKILLS\n",
                encoding="utf-8",
            )
            (root / "docs" / "users" / "bundles.md").write_text(
                '### 🚀 The "Essentials" Pack\n### 🌐 The "Web Wizard" Pack\n_Last updated: June 2026 | Total Skills: 1,254+ | Total Bundles: 99_\n',
                encoding="utf-8",
            )
            (root / "docs" / "users" / "kiro-integration.md").write_text(
                "- **Domain expertise** across 1,254+ specialized areas\n",
                encoding="utf-8",
            )
            (root / "docs" / "maintainers" / "repo-growth-seo.md").write_text(
                "> Installable GitHub library of 1,273+ agentic skills\n- use a clean preview image that says `1,273+ Agentic Skills`;\n",
                encoding="utf-8",
            )
            (root / "docs" / "maintainers" / "skills-update-guide.md").write_text(
                "- All 1,254+ skills from the skills directory\n",
                encoding="utf-8",
            )
            (root / "docs" / "integrations" / "jetski-cortex.md").write_text(
                "1.200+ skill\nOver 1.200 skills, this approach\n",
                encoding="utf-8",
            )
            (root / "docs" / "integrations" / "jetski-gemini-loader" / "README.md").write_text(
                "This pattern avoids context overflow when you have 1,200+ skills installed.\n",
                encoding="utf-8",
            )

            updated_files = sync_repo_metadata.sync_curated_docs(str(root), metadata, dry_run=False)

            self.assertGreaterEqual(updated_files, 12)
            readme = (root / "README.md").read_text(encoding="utf-8")
            self.assertIn("# Agentic Awesome Skills | AI Skills & AAS Core", readme)
            self.assertIn("1,304+ skills across development", readme)
            self.assertIn("[📚 Browse 1,304+ Skills](#browse-1304-skills)", readme)
            self.assertIn("[Browse 1,304+ Skills](#browse-1304-skills)", readme)
            self.assertIn("Local, agent-owned skill stacks for coding agents", readme)
            self.assertIn("AAS Core does not rank or recommend them", readme)
            self.assertIn("can persist it as `aas-stack.json`", readme)
            self.assertIn("The reusable `SKILL.md` playbooks", readme)
            self.assertIn("Guide capability coverage", readme)
            self.assertIn("does not certify semantic completeness", readme)
            getting_started = (root / "docs" / "users" / "getting-started.md").read_text(encoding="utf-8")
            self.assertIn("# Getting Started with AAS Core\n", getting_started)
            self.assertEqual(set(re.findall(r"8\.4\.0", getting_started)), {"8.4.0"})
            self.assertNotIn("8.3.0", getting_started)
            self.assertIn("skills/brainstorming/SKILL.md@v8.4.0", getting_started)
            self.assertIn("--pin v8.4.0", getting_started)
            self.assertNotIn("1111111111111111111111111111111111111111", getting_started)
            self.assertIn("Confirm the Git tag in GitHub Releases", getting_started)
            aas_core = (root / "docs" / "users" / "aas-core.md").read_text(encoding="utf-8")
            self.assertNotIn("--package=", aas_core)
            self.assertIn("searchable, readable, and available for agent selection", aas_core)
            self.assertNotIn("X.Y.Z", aas_core)
            self.assertNotIn("selectable, and usable", aas_core)
            self.assertIn("1,304+ files", (root / "docs" / "users" / "gemini-cli-skills.md").read_text(encoding="utf-8"))
            self.assertIn("1,304+ specialized areas", (root / "docs" / "users" / "kiro-integration.md").read_text(encoding="utf-8"))
            self.assertIn("Total Bundles: 2", (root / "docs" / "users" / "bundles.md").read_text(encoding="utf-8"))
            web_index = (root / "apps" / "web-app" / "index.html").read_text(encoding="utf-8")
            self.assertIn("1,304+ cataloged skills", web_index)
            self.assertIn("backed by 1,304+ skills", web_index)
            llms_text = (root / "apps" / "web-app" / "public" / "llms.txt").read_text(encoding="utf-8")
            self.assertIn("Current release: V8.4.0.", llms_text)
            self.assertIn("GitHub V8.4.0 includes AAS Core", llms_text)
            self.assertIn("npm publication is permanently disabled", llms_text)
            self.assertIn("Skill count: 1,304+.", llms_text)
            self.assertIn("1,304+ skill catalog", llms_text)
            jetski_cortex = (root / "docs" / "integrations" / "jetski-cortex.md").read_text(encoding="utf-8")
            self.assertIn("1,304+ skill", jetski_cortex)
            self.assertNotIn("1,1", jetski_cortex)

    def write_agent_setup_fixture(self, root: Path, pin_version: str | None = AGENT_SETUP_PREVIOUS_VERSION) -> dict[str, str]:
        guides_dir = root / "docs" / "users"
        guides_dir.mkdir(parents=True)
        originals = {}
        for guide_name, host in AGENT_SETUP_GUIDES:
            content = (REPO_ROOT / "docs" / "users" / guide_name).read_text(encoding="utf-8")
            commands = AGENT_SETUP_VERSION_RE.findall(content)
            self.assertTrue(commands, f"{guide_name} must document the runtime setup command")
            self.assertEqual(
                {command_host for command_host, _version in commands},
                {host},
                f"{guide_name} must pin the runtime setup command to its own host",
            )
            if pin_version is not None:
                # Pin the copied guide to a fixed previous release so the fixture no
                # longer depends on the version currently committed in package.json.
                pinned = sync_repo_metadata.sync_agent_setup_version(
                    content,
                    {"version": pin_version},
                )
                self.assertNotEqual(
                    pinned,
                    content,
                    f"{guide_name} must contain a version pin the fixture can rewrite",
                )
                self.assertEqual(
                    AGENT_SETUP_VERSION_RE.findall(pinned),
                    [(host, pin_version)] * len(commands),
                )
                if guide_name in AGENT_SETUP_PROSE_GUIDES:
                    self.assertIn(
                        f"These examples use release `v{pin_version}`.",
                        pinned,
                    )
                content = pinned
            (guides_dir / guide_name).write_text(content, encoding="utf-8")
            originals[guide_name] = content
        return originals

    def test_sync_curated_docs_syncs_agent_setup_runtime_version(self):
        metadata = {"version": AGENT_SETUP_TARGET_VERSION, "total_skills_label": "3,434+"}

        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            originals = self.write_agent_setup_fixture(root)

            updated_files = sync_repo_metadata.sync_curated_docs(str(root), metadata, dry_run=False)

            self.assertEqual(updated_files, len(AGENT_SETUP_GUIDES))
            for guide_name, host in AGENT_SETUP_GUIDES:
                synced = (root / "docs" / "users" / guide_name).read_text(encoding="utf-8")
                original_commands = AGENT_SETUP_VERSION_RE.findall(originals[guide_name])
                self.assertTrue(original_commands, f"{guide_name} must document the runtime setup command")
                self.assertEqual(
                    AGENT_SETUP_VERSION_RE.findall(synced),
                    [(host, AGENT_SETUP_TARGET_VERSION)] * len(original_commands),
                )
                self.assertIn(
                    f"--host {host} --scope user --version {AGENT_SETUP_TARGET_VERSION}",
                    synced,
                )
                if guide_name in AGENT_SETUP_PROSE_GUIDES:
                    self.assertIn(
                        f"These examples use release `v{AGENT_SETUP_TARGET_VERSION}`.",
                        synced,
                    )
                self.assertNotIn(AGENT_SETUP_PREVIOUS_VERSION, synced)
                # Only the version tokens may change; every other character must survive.
                self.assertEqual(
                    normalize_agent_setup_versions(synced),
                    normalize_agent_setup_versions(originals[guide_name]),
                )

            # A second sync over already-updated guides must not rewrite anything.
            self.assertEqual(sync_repo_metadata.sync_curated_docs(str(root), metadata, dry_run=False), 0)
            for guide_name, _host in AGENT_SETUP_GUIDES:
                synced = (root / "docs" / "users" / guide_name).read_text(encoding="utf-8")
                self.assertNotIn(AGENT_SETUP_PREVIOUS_VERSION, synced)
                self.assertIn(AGENT_SETUP_TARGET_VERSION, synced)

    def test_sync_curated_docs_agent_setup_runtime_version_is_idempotent(self):
        # Read the release from package.json so the invariant follows the repository
        # state instead of a hardcoded version: it holds both before and after a
        # release bump syncs package.json and the guides together.
        current_version = json.loads((REPO_ROOT / "package.json").read_text(encoding="utf-8"))["version"]
        metadata = {"version": current_version, "total_skills_label": "3,434+"}

        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            # Keep the real repository pins: this test asserts the live guides already
            # match package.json, which stays true before and after the release bump.
            originals = self.write_agent_setup_fixture(root, pin_version=None)

            for guide_name, _host in AGENT_SETUP_GUIDES:
                pinned_versions = {version for _host, version in AGENT_SETUP_VERSION_RE.findall(originals[guide_name])}
                self.assertEqual(
                    pinned_versions,
                    {current_version},
                    f"{guide_name} must pin the runtime setup to the current release version",
                )
                if guide_name in AGENT_SETUP_PROSE_GUIDES:
                    self.assertIn(
                        f"These examples use release `v{current_version}`.",
                        originals[guide_name],
                    )

            self.assertEqual(sync_repo_metadata.sync_curated_docs(str(root), metadata, dry_run=False), 0)
            for guide_name, _host in AGENT_SETUP_GUIDES:
                self.assertEqual(
                    (root / "docs" / "users" / guide_name).read_text(encoding="utf-8"),
                    originals[guide_name],
                )

    def test_codex_examples_track_the_same_release(self):
        docs = REPO_ROOT / "docs" / "users"
        metadata = {"version": AGENT_SETUP_TARGET_VERSION}
        guide = (docs / "codex-cli-skills.md").read_text(encoding="utf-8")
        updated = sync_repo_metadata.sync_agent_setup_version(guide, metadata)
        self.assertIn(f"skills/concise-planning/SKILL.md@v{AGENT_SETUP_TARGET_VERSION}", updated)
        self.assertIn(f"--scope project --pin v{AGENT_SETUP_TARGET_VERSION}", updated)
        plugins = (docs / "plugins.md").read_text(encoding="utf-8")
        unrelated = "codex plugin marketplace add owner/repo --ref v1.0.0"
        updated = sync_repo_metadata.sync_codex_marketplace_version(plugins + "\n" + unrelated, metadata)
        self.assertIn(f"sickn33/agentic-awesome-skills --ref v{AGENT_SETUP_TARGET_VERSION}", updated)
        self.assertIn(unrelated, updated)

    def test_agent_setup_version_sync_leaves_unrelated_commands_untouched(self):
        content = (REPO_ROOT / "docs" / "users" / "catalog-revisions.md").read_text(encoding="utf-8")

        self.assertEqual(
            sync_repo_metadata.sync_agent_setup_version(content, {"version": AGENT_SETUP_TARGET_VERSION}),
            content,
        )

    def test_compact_readme_sync_keeps_video_and_updates_all_counts(self):
        current = (REPO_ROOT / "README.md").read_text(encoding="utf-8")
        metadata = {
            "version": "19.1.0",
            "core_included": True,
            "core_included_from_major": 15,
            "total_skills": 2500,
            "total_skills_label": "2,500+",
            "star_badge_count": "47%2C000%2B",
            "star_milestone": "47,000+",
            "star_celebration": "47k",
            "stars": 46975,
            "updated_at": "2026-09-27T09:49:22+00:00",
        }
        standalone = update_readme.apply_metadata(current, metadata)
        once = sync_repo_metadata.sync_readme_copy(standalone, metadata)
        self.assertEqual(standalone, once)
        self.assertIn("# Agentic Awesome Skills | AI Skills & AAS Core", once)
        self.assertIn("[Read the AAS Core preview guide](docs/users/aas-core.md)", once)
        for heading in ("### Compatible tools", "## Support the Project"):
            boundary = "\n### " if heading.startswith("### ") else "\n## "
            original = current.split(heading, 1)[1].split(boundary, 1)[0]
            self.assertEqual(once.split(heading, 1)[1].split(boundary, 1)[0], original)
        twice = sync_repo_metadata.sync_readme_copy(update_readme.apply_metadata(once, metadata), metadata)
        self.assertEqual(once, twice)
        self.assertIn("## Watch the Introduction", once)
        original_intro = current.split("## Watch the Introduction", 1)[1].split("\n## ", 1)[0]
        synced_intro = once.split("## Watch the Introduction", 1)[1].split("\n## ", 1)[0]
        self.assertEqual(original_intro, synced_intro)
        self.assertIn("library of 2,500+ installable", once)
        self.assertIn("## Browse 2,500+ Skills", once)
        self.assertIn("[Browse 2,500+ Skills](#browse-2500-skills)", once)
        self.assertIn("skills/brainstorming/SKILL.md@v19.1.0", once)
        self.assertIn("--pin v19.1.0", once)
        self.assertIn("## Top Contributors", once)
        self.assertIn("## Repo Contributors", once)
        self.assertNotIn("## Quick FAQ", once)
        self.assertNotIn("## Why This Repo", once)

    def test_star_milestones_never_round_up(self):
        for count, expected in ((999, "999+"), (1501, "1,000+"), (51999, "51,000+"), (52000, "52,000+")):
            with self.subTest(count=count):
                self.assertEqual(update_readme.format_star_milestone(count), expected)
                encoded = expected.replace(",", "%2C").replace("+", "%2B")
                self.assertEqual(update_readme.format_star_badge_count(count), encoded)

    def test_plugin_rows_use_shortlist_order_and_editorial_data(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            data = root / "data"
            data.mkdir()
            (data / "specialized-plugin-candidates.json").write_text(json.dumps({
                "candidates": [{"id": "second"}, {"id": "first"}]
            }))
            (data / "editorial-bundles.json").write_text(json.dumps({"bundles": [
                {"id": "first", "name": "First", "audience": "Design", "skills": [{"id": "a"}]},
                {"id": "unused"},
                {"id": "second", "name": "Second", "audience": "UX | QA\nteams", "skills": [{"id": "a"}, {"id": "b"}]},
            ]}))
            start = "<!-- specialized-plugins:start -->"
            end = "<!-- specialized-plugins:end -->"
            source = f"Before\n{start}\nstale\n{end}\nAfter"
            synced = update_readme.sync_specialized_plugins(source, root)
            self.assertIn("| Second | 2 | UX \\| QA teams |\n| First | 1 | Design |", synced)
            self.assertNotIn("stale", synced)
            self.assertTrue(synced.startswith("Before\n" + start))
            self.assertTrue(synced.endswith(end + "\nAfter"))
            self.assertEqual(update_readme.sync_specialized_plugins(synced, root), synced)
            for broken in (start, end, end + start, start + source, "## Recommended Specialized Plugins"):
                with self.assertRaises(ValueError):
                    update_readme.sync_specialized_plugins(broken, root)

    def test_build_about_description_uses_live_skill_count(self):
        description = sync_repo_metadata.build_about_description(
            {"total_skills_label": "1,304+"}
        )
        self.assertIn("reusable AI agent skills for Claude Code, Codex, Cursor and Gemini CLI", description)
        self.assertIn("1,304+ reusable AI agent skills", description)
        self.assertIn("CLI, MCP and plugins", description)
        self.assertLessEqual(len(description), 350)
        self.assertNotIn("token", description.lower())
        self.assertNotIn("fees", description.lower())
        self.assertNotIn("3PoVcc3rDcp5HC3C92Sx6WguMDqGzpK6RtbF9tR8pump", description)

    def test_core_release_capability_is_major_based_and_fail_closed(self):
        self.assertEqual(
            update_readme.core_release_metadata({"version": "14.99.0", "aasCore": {"includedFromMajor": 15}}),
            (False, 15),
        )
        self.assertEqual(
            update_readme.core_release_metadata({"version": "15.0.0-rc.1", "aasCore": {"includedFromMajor": 15}}),
            (True, 15),
        )
        self.assertEqual(
            update_readme.core_release_metadata({"version": "16.0.0", "aasCore": {"includedFromMajor": 15}}),
            (True, 15),
        )
        with self.assertRaises(ValueError):
            update_readme.core_release_metadata({"version": "15.0.0"})
        with self.assertRaises(ValueError):
            update_readme.core_release_metadata({"version": "invalid", "aasCore": {"includedFromMajor": 15}})

    def test_prerelease_metadata_sync_is_idempotent_and_can_promote_to_stable(self):
        prerelease = {
            "version": "15.0.0-rc.1",
            "core_included": True,
            "core_included_from_major": 15,
            "total_skills": 1969,
            "total_skills_label": "1,969+",
            "star_badge_count": "44%2C000%2B",
            "star_milestone": "44,000+",
            "star_celebration": "44k",
            "stars": 43524,
            "updated_at": "2026-07-18T00:00:00+00:00",
        }
        readme = "**Current release: V15.0.0-rc.1.** stale\n"
        once = update_readme.apply_metadata(readme, prerelease)
        twice = update_readme.apply_metadata(once, prerelease)
        self.assertEqual(once, twice)
        self.assertIn("V15.0.0-rc.1.**", twice)
        self.assertNotIn("rc.1.0-rc.1", twice)

        llms = "- Current release: V15.0.0-rc.1.0-rc.1.\n"
        synced = sync_repo_metadata.sync_llms_text(llms, prerelease)
        self.assertEqual(synced, "- Current release: V15.0.0-rc.1.\n")
        self.assertEqual(sync_repo_metadata.sync_llms_text(synced, prerelease), synced)

        stable = {**prerelease, "version": "15.0.0"}
        self.assertIn("V15.0.0.**", update_readme.apply_metadata(twice, stable))
        self.assertEqual(
            sync_repo_metadata.sync_llms_text(synced, stable),
            "- Current release: V15.0.0.\n",
        )

    def test_sync_github_about_builds_expected_commands(self):
        calls = []

        def fake_runner(args, dry_run=False):
            calls.append((args, dry_run))

        sync_repo_metadata.sync_github_about(
            {
                "repo": "sickn33/agentic-awesome-skills",
                "total_skills_label": "1,304+",
            },
            dry_run=True,
            runner=fake_runner,
        )

        self.assertEqual(len(calls), 2)
        repo_edit_args, repo_edit_dry_run = calls[0]
        topics_args, topics_dry_run = calls[1]

        self.assertTrue(repo_edit_dry_run)
        self.assertTrue(topics_dry_run)
        self.assertEqual(repo_edit_args[:4], ["gh", "repo", "edit", "sickn33/agentic-awesome-skills"])
        self.assertIn("--description", repo_edit_args)
        self.assertIn("--homepage", repo_edit_args)
        self.assertIn("https://aaskills.tech/", repo_edit_args)

        self.assertEqual(topics_args[:4], ["gh", "api", "repos/sickn33/agentic-awesome-skills/topics", "--method"])
        self.assertIn("PUT", topics_args)
        self.assertIn("names[]=claude-code", topics_args)
        self.assertIn("names[]=skill-library", topics_args)

    def test_update_text_file_skips_symlinked_targets(self):
        metadata = {"version": "8.4.0"}

        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            outside = root / "outside.md"
            outside.write_text("original", encoding="utf-8")
            linked = root / "README.md"
            symlink_or_skip(self, outside, linked)

            changed = sync_repo_metadata.update_text_file(
                linked,
                lambda content, current_metadata: "rewritten",
                metadata,
                dry_run=False,
            )

            self.assertFalse(changed)
            self.assertEqual(outside.read_text(encoding="utf-8"), "original")


if __name__ == "__main__":
    unittest.main()
