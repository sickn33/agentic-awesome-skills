"""Offline regression checks for helper boundaries. All inputs are local test data."""
from __future__ import annotations

import ast
import io
import json
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import sys
import tarfile
import tempfile
import unittest

import yaml

SKILLS = Path(__file__).resolve().parents[3] / "skills"
NODE = shutil.which("node")


class PillowSafetyTests(unittest.TestCase):
    def test_requirements_and_static_imagemath_boundary(self):
        # Keep the guard until GHSA-rr9w-vmjp-9cg9 has an upstream fix.
        manifests = [
            *(SKILLS / name / "scripts/requirements.txt" for name in (
                "ai-studio-image", "instagram", "liuguang-banlan-ui", "stability-ai",
            )),
            SKILLS / "slack-gif-creator/requirements.txt",
            SKILLS / "weaviate/scripts/import.py",
        ]
        for manifest in manifests:
            text = manifest.read_text(encoding="utf-8")
            self.assertRegex(text, r"(?i)\bpillow\s*>=\s*(?:1[3-9]|[2-9]\d)\.\d+(?:\.\d+)?\b", str(manifest))
            root = manifest.parent if manifest.parent.name != "scripts" else manifest.parent.parent
            for source in root.rglob("*.py"):
                if source.is_symlink() or any(p in (".venv", "venv", "node_modules") for p in source.parts):
                    continue
                with self.subTest(path=source.relative_to(SKILLS)):
                    tree = ast.parse(source.read_bytes(), filename=str(source))
                    for node in ast.walk(tree):
                        if isinstance(node, (ast.Import, ast.ImportFrom)):
                            self.assertNotEqual(getattr(node, "module", None), "PIL.ImageMath")
                            for alias in node.names:
                                self.assertNotIn(alias.name, ("ImageMath", "PIL.ImageMath"))
                        elif isinstance(node, ast.Attribute):
                            self.assertNotEqual(node.attr, "ImageMath")
                        elif isinstance(node, ast.Constant) and isinstance(node.value, str):
                            self.assertNotIn(node.value, ("PIL.ImageMath", "ImageMath"))


class HelperConsentTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.bin = self.root / "bin"
        self.bin.mkdir()
        self.env = {
            "PATH": str(self.bin) + os.pathsep + os.environ.get("PATH", ""),
            "HOME": str(self.root), "USERPROFILE": str(self.root),
            "TMPDIR": str(self.root), "TEMP": str(self.root), "TMP": str(self.root),
            "PYTHONDONTWRITEBYTECODE": "1", "PYTHONUTF8": "1", "npm_config_offline": "true",
        }
        if os.name == "nt":
            self.env["SystemRoot"] = os.environ["SystemRoot"]
        for name in ("npm", "npx", "pip", "pip3", "curl", "browse"):
            self.stub(name, 'echo "$0" >> "$HOME/unexpected"\nexit 91\n')

    def stub(self, name, body):
        file = self.bin / name
        file.write_text("#!/bin/sh\n" + body, encoding="utf-8")
        file.chmod(0o700)

    def invoke(self, *args, status=0):
        result = subprocess.run(args, cwd=self.root, env=self.env, capture_output=True, text=True,
                                encoding="utf-8", timeout=30)
        self.assertEqual(result.returncode, status, result.stdout + result.stderr)
        self.assertFalse((self.root / "unexpected").exists(), "unexpected installer or network client")
        return result.stdout + result.stderr

    @unittest.skipUnless(os.name == "posix" and shutil.which("bash"), "Bash is required")
    def test_gpu_queue_validates_before_starting_any_cell(self):
        queue = self.root / "queue.txt"
        self.stub("cell", 'echo "$@" >> "$HOME/cells"\n')
        self.env["RUN_ONE"] = str(self.bin / "cell")
        script = SKILLS / "remote-gpu-trainer/scripts/run_queue.sh.template"
        record = self.root / "cells"
        for text in ("", "# no jobs", "../bad.yaml train", "a.yaml x\nother/a.yaml y",
                     "a.yaml x\nb.yaml y 0", "a.yaml x 1 extra"):
            with self.subTest(queue=text):
                queue.write_text(text, encoding="utf-8")
                self.invoke("bash", script, queue, status=1)
                self.assertFalse(record.exists())
        queue.write_text("a.yaml train\nb.yaml test 2", encoding="utf-8")
        self.env["PROXY_HOOK"] = 'touch "$HOME/unexpected"'
        self.invoke("bash", script, queue, status=1)
        self.assertFalse(record.exists())
        del self.env["PROXY_HOOK"]
        self.invoke("bash", script, queue)
        self.assertEqual(record.read_text().splitlines(), ["a.yaml train 20", "b.yaml test 2"])

    @unittest.skipUnless(os.name == "posix" and shutil.which("bash"), "Bash is required")
    def test_gpu_missing_or_conflicting_checkpoint_pair_blocks_success(self):
        data = self.root / "data"
        durable = self.root / "durable"
        checkpoints = data / "checkpoints"
        checkpoints.mkdir(parents=True)
        durable.mkdir()
        self.env.update(DATA_DIR=str(data), DURABLE_DIR=str(durable))
        script = SKILLS / "remote-gpu-trainer/scripts/aggregate_to_fs.sh"
        self.invoke("bash", script, status=1)
        src = checkpoints / "trial"
        src.mkdir()
        (src / "best.pth").write_bytes(b"fixture")
        self.invoke("bash", script, status=1)
        dst = durable / "final_ckpts/trial"
        self.assertFalse(dst.exists())
        dst.mkdir()
        (src / "best_metrics.json").write_bytes(b'{"loss":1}')
        (dst / "best.pth").write_bytes(b"fixture")
        old = dst / "best_metrics.json"
        old.write_bytes(b'{"loss":2}')
        self.invoke("bash", script, status=1)
        self.assertEqual(old.read_bytes(), b'{"loss":2}')
        old.write_bytes((src / "best_metrics.json").read_bytes())
        self.invoke("bash", script)

    @unittest.skipUnless(NODE, "Node is required")
    def test_unslop_rejects_unscoped_capture_and_story_paths_before_launch(self):
        scripts = SKILLS / "unslop-ui/scripts"
        page = self.root / "page.html"
        page.write_text('<meta name="unslop-steps" content="First, Second, Third">', encoding="utf-8")
        existing = self.root / "existing.mp4"
        existing.write_bytes(b"keep")
        self.stub("ffmpeg", 'touch "$HOME/unexpected"\nexit 91\n')
        for args, expected in (
            (["file:///page", "new.html"], "approved HTTPS"),
            (["https://example.invalid/?private=1", "new.html"], "approved HTTPS"),
            (["https://example.invalid/", "../new.html"], "Invalid file"),
            (["https://example.invalid/", "page.html"], "already exists"),
            (["https://example.invalid/", "new.html", "--width=9999"], "Viewport"),
        ):
            with self.subTest(args=args):
                self.assertIn(expected, self.invoke(NODE, scripts / "snapshot.mjs", *args, status=1))
        for output, expected in (("../out.mp4", "Invalid file"), ("existing.mp4", "already exists")):
            self.assertIn(expected, self.invoke(NODE, scripts / "story.mjs", page, output, status=1))
        self.assertEqual(existing.read_bytes(), b"keep")
        self.assertFalse((self.root / "new.html").exists())

    @unittest.skipUnless(NODE, "Node is required")
    def test_media_rejects_implicit_uploads_and_untrusted_output_paths(self):
        pack = SKILLS / "media-use"
        audio = pack / "audio/scripts/audio.mjs"
        request = self.root / "audio_request.json"
        lines = [{"id": "sample", "text": "audio fixture"}]
        for data, reason in [
            ({"lines": lines, "provider": "gemini"}, "remote voice provider"),
            ({"bgm": {"mode": "retrieve"}}, "HeyGen retrieval"),
            ({"bgm": {"mode": "generate", "provider": "lyria"}}, "authorize Lyria"),
            ({"allow_package_fetch": True}, "authorize npm downloads"),
            ({"allow_model_download": True}, "authorize model downloads"),
            ({"lines": lines + [{"id": "Sample", "text": "duplicate"}]}, "unique, simple ID"),
        ]:
            with self.subTest(reason=reason):
                request.write_text(json.dumps(data), encoding="utf-8")
                self.assertIn(reason, self.invoke(NODE, audio, status=1))
        request.write_text(json.dumps({"lines": lines}), encoding="utf-8")
        self.assertIn("Invalid project path", self.invoke(NODE, audio, "--out", "../outside.json", status=1))
        self.assertIn("separate JSON", self.invoke(NODE, audio, "--out", request.name, status=1))
        self.assertFalse((self.root / "audio_meta.json").exists())
        self.assertFalse((self.root / "assets").exists())
        resolver = pack / "scripts/resolve.mjs"
        self.assertIn("Unsupported filename", self.invoke(NODE, resolver, "--from", "https://example.invalid/x", status=1))
        self.assertIn("Ambiguous", self.invoke(NODE, resolver, "--provider", "one", "--provider", "two", status=1))
        (self.root / ".hyperframes").mkdir()
        (self.root / ".hyperframes/credit-limit.json").write_text('{"credits":0}', encoding="utf-8")
        self.assertIn("credit limit", self.invoke(NODE, audio, "--provider", "heygen", status=1))
        self.assertIn("credit limit", self.invoke(NODE, resolver, "--provider", "heygen", status=1))

    @unittest.skipUnless(NODE, "Node is required")
    def test_media_music_completion_needs_a_full_track_and_clean_log(self):
        import wave
        script = SKILLS / "media-use/audio/scripts/wait-bgm.mjs"
        path = self.root / "assets/bgm/track.wav"
        path.parent.mkdir(parents=True)
        log = path.with_name("bgm-abc.log")
        data = {"bgm": {"path": "assets/bgm/track.wav"}, "bgm_pending": True, "bgm_provider": "musicgen",
                "bgm_log": "assets/bgm/bgm-abc.log", "bgm_target_duration_s": 0.1}
        (self.root / "audio_meta.json").write_text(json.dumps(data), encoding="utf-8")
        with wave.open(str(path), "wb") as stream:
            stream.setparams((1, 2, 32000, 0, "NONE", "NONE"))
            stream.writeframes(bytes(6400))
        full = path.read_bytes()
        for case, payload, detail in [("truncated", full[:-4], ""), ("empty", b"", ""),
                                      ("renderer", full, "RuntimeError: private_value"), ("complete", full, "")]:
            with self.subTest(case=case):
                path.write_bytes(payload)
                log.write_text(detail, encoding="utf-8")
                output = self.root / (case + ".json")
                ready = case == "complete"
                text = self.invoke(NODE, script, "--out", output.name, "--timeout-ms", "0", status=0 if ready else 1)
                report = output.read_text(encoding="utf-8")
                self.assertNotIn("private_value", text + report)
                self.assertIs(json.loads(report)["ready"], ready)
                self.assertEqual(json.loads(report)["status"], "ready" if ready else "failed")
        self.assertIn("already exists", self.invoke(NODE, script, "--out", "complete.json", status=1))

    @unittest.skipUnless(NODE, "Node is required")
    def test_media_cuts_keep_unspoken_tail_and_reject_ambiguous_ranges(self):
        script = SKILLS / "media-use/scripts/transcript-cut.mjs"
        (self.root / "words.json").write_text('[{"text":"intro","start":0,"end":1}]', encoding="utf-8")
        args = [NODE, script, "--plan", "--transcript", "words.json"]
        self.assertIn("planning duration", self.invoke(*args, status=1))
        args += ["--duration", "5"]
        self.assertEqual(json.loads(self.invoke(*args, "--remove", "1-2")),
                         [{"start": 0, "end": 1}, {"start": 2, "end": 5}])
        self.assertIn("short cuts", self.invoke(*args, "--keep", "0-0.005", status=1))
        self.assertIn("mutually exclusive", self.invoke(*args, "--keep", "1-2", "--remove", "0-1", status=1))

    @unittest.skipUnless(NODE, "Node is required")
    def test_hyperframes_rejects_bad_inputs_before_media_or_network_access(self):
        scripts = SKILLS / "hyperframes/scripts"
        locator = scripts / "locate.mjs"
        for name in ("ffprobe", "ffmpeg"):
            self.stub(name, 'echo "$0" >> "$HOME/unexpected"\nexit 91\n')
        (self.root / "empty.png").touch()
        (self.root / "sample.png").write_bytes(b"fixture")
        for args, reason in [
            (["auto", "sample.png"], "usage:"),
            (["overlay", "../sample.png"], "local path"),
            (["overlay", "empty.png"], "PNG or JPEG"),
            (["overlay", "sample.png", "--n", "25", "--out", "frames"], "Grid size"),
            (["overlay", "sample.png", "--n", "4", "--n", "2"], "duplicate"),
            (["final", "sample.png", "--region", "0,0,,1"], "x0,y0"),
        ]:
            with self.subTest(args=args):
                self.assertIn(reason, self.invoke(NODE, locator, *args, status=1))
        self.assertFalse((self.root / "frames").exists())
        self.assertIn("--allow-network", self.invoke(NODE, scripts / "bake-basemap.mjs", status=1))

    def test_hyperframes_caption_presets_and_map_dependencies(self):
        bundle = SKILLS / "hyperframes"
        presets = list((bundle / "assets/frame-presets").glob("*/FRAME.md"))
        self.assertTrue(presets)
        for preset in presets:
            with self.subTest(preset=preset.parent.name):
                guide = preset.read_text(encoding="utf-8")
                styles = yaml.safe_load(guide.split("---\n", 2)[1])
                for group, key in re.findall(r"\{(\w+)\.([\w-]+)\}", guide):
                    self.assertIn(key, styles[group])
                skin = (preset.parent / "caption-skin.html").read_text(encoding="utf-8")
                self.assertRegex(skin, r'gsap@[0-9.]+/dist/gsap.min.js" integrity="sha384-[A-Za-z0-9+/]{64}" crossorigin="anonymous"')
                self.assertIn("Number(group.end)", skin)
        renderer = (bundle / "scripts/bake-basemap.mjs").read_text(encoding="utf-8")
        self.assertNotIn("--no-sandbox", renderer)
        self.assertEqual(renderer.count('integrity="sha384-'), 3)
        self.assertIn('integrity:"sha384-', renderer)

    def test_unslop_inert_preview_and_story_policy(self):
        scripts = SKILLS / "unslop-ui/scripts"
        snapshot = (scripts / "snapshot.mjs").read_text(encoding="utf-8")
        story = (scripts / "story.mjs").read_text(encoding="utf-8")
        self.assertNotIn(".outerHTML", snapshot)
        self.assertIn("data:image/png;base64,", snapshot)
        self.assertIn("maxRedirects: 0", snapshot)
        self.assertNotIn("createServer", story)
        self.assertIn("script-src 'none'", story)
        self.assertIn("textContent = el.dataset.slop", story)
        self.assertIn("COPYFILE_EXCL", story)
        self.assertNotIn(".addStyleTag(", story)
        self.assertIn('style.setProperty("padding"', story)

    @unittest.skipUnless(NODE, "Node is required")
    def test_taste_rejects_bad_inputs_before_browser_or_overwrite(self):
        helper = SKILLS / "extract-taste/measure.mjs"
        self.stub("browser", 'touch "$HOME/unexpected"\nexit 91\n')
        self.env["CHROME_PATH"] = str(self.bin / "browser")
        guard = self.root / "private"
        guard.mkdir()
        (guard / "digest.md").write_text("unchanged", encoding="utf-8")
        for args, reason in [
            (("site", "file:///example", "out"), "HTTPS"),
            (("site", "https://example.test/?secret=fixture", "out"), "HTTPS"),
            (("site", "https://example.test/", "private"), "EEXIST"),
            (("shot", "https://example.test/", "shot.png", "--w", "0"), "Dimensions"),
            (("crop", "preview.png", "10,,1,2", "crop.png"), "region"),
            (("pick", "preview.png", "-1,1"), "points"),
        ]:
            with self.subTest(case=args[0], reason=reason):
                self.assertIn(reason, self.invoke(NODE, helper, *args, status=1))
        self.assertEqual((guard / "digest.md").read_text(encoding="utf-8"), "unchanged")
        self.assertFalse((self.root / "out").exists())

    def test_remotion_incomplete_scan_and_recurring_effects(self):
        helper = SKILLS / "remotion-to-hyperframes/scripts/lint_source.py"
        source = self.root / "src"
        source.mkdir()
        args = (sys.executable, "-I", "-B", helper, source, "--json")
        self.assertIn("incomplete scan", self.invoke(*args, status=2))
        component = source / "title.jsx"
        component.write_text("useEffect(() => pause());\n"
                             "<Composition calculateMetadata={async () => ({})} />", encoding="utf-8")
        result = json.loads(self.invoke(*args, status=1))
        self.assertEqual(result["files_scanned"], 1)
        self.assertEqual({f["rule"] for f in result["findings"]},
                         {"r2hf/use-effect-deps", "r2hf/async-metadata"})
        component.write_text("useEffect(() => pause(), []);", encoding="utf-8")
        self.assertEqual(json.loads(self.invoke(*args))["blockers"], 0)
        if os.name != "nt":
            (source / "linked.js").symlink_to(component)
            self.assertIn("incomplete scan", self.invoke(*args, status=2))

    @unittest.skipIf(os.name == "nt" or not shutil.which("bash"), "requires POSIX Bash")
    def test_remotion_runner_rejects_empty_and_stale_results(self):
        runner = self.root / "run.sh"
        shutil.copyfile(SKILLS / "remotion-to-hyperframes/assets/test-corpus/run.sh", runner)
        report = self.root / "run-report.json"
        self.assertIn("unknown tier", self.invoke("bash", runner, "typo", status=2))
        self.assertFalse(report.exists())
        self.invoke("bash", runner, status=1)
        summary = json.loads(report.read_bytes())
        self.assertEqual((summary["passed"], summary["failed"]), (0, 4))
        self.assertIn("fresh disposable", self.invoke("bash", runner, status=2))
        self.assertEqual(json.loads(report.read_bytes()), summary)

    def test_product_review_rejects_gate_and_proof_drift(self):
        import importlib.util
        if not all(importlib.util.find_spec(m) for m in ("jsonschema", "referencing")):
            self.skipTest("Product Design Harness validator dependencies unavailable")
        resources = SKILLS / "product-design-harness/resources"
        checker = resources / "scripts/check_review.py"
        sample = resources / "examples/ux3-council-review.json"
        self.assertIn("ok", self.invoke(sys.executable, checker, sample))
        invalid = self.root / "review.json"
        for change, expected in (("gate", "entire named approval gate"), ("scope", "exact proof_step")):
            review = json.loads(sample.read_text(encoding="utf-8"))
            if change == "gate":
                review["high_risk_actions"][0]["approval_gate"]["condition"] = "Automatic approval"
            else:
                review["execution_boundary"]["may_do"].append("Contact customers")
            invalid.write_text(json.dumps(review), encoding="utf-8")
            self.assertIn(expected, self.invoke(sys.executable, checker, invalid, status=1))

    def test_spline_does_not_recommend_an_unverified_wrapper(self):
        # A wrapper withdrawn from the install guide must not remain a
        # recommendation in the framework selection table.
        root = SKILLS / "spline-3d-integration"
        for guide in (root / "SKILL.md", root / "guides" / "REACT_INTEGRATION.md"):
            self.assertNotIn("@splinetool/vue-spline", guide.read_text(encoding="utf-8"))

    def test_examples_do_not_bootstrap_tools_or_send_feedback_after_a_failure(self):
        for name in ("eas-simulator", "hyperframes", "hyperframes-cli", "hyperframes-registry", "playwright-skill"):
            for guide in (SKILLS / name).rglob("*.md"):
                with self.subTest(path=guide.relative_to(SKILLS)):
                    self.assertNotRegex(guide.read_text(encoding="utf-8"),
                                        r"\bnpx\s+(?:--yes\s+)?(?:eas-cli|expo|agent-device|submit-expo-feedback|hyperframes|playwright)\b")

    def test_external_inputs_do_not_preapprove_shell_or_writes(self):
        for name in (
            "geo-audit", "geo-compare", "geo-proposal", "seo-programmatic", "seo-schema", "image-generator",
            "agents-generator", "semgrep-rule-creator", "seo-dataforseo", "seo-plan", "seo-sitemap",
        ):
            with self.subTest(skill=name):
                frontmatter = (SKILLS / name / "SKILL.md").read_text(encoding="utf-8").split("---", 2)[1]
                metadata = yaml.safe_load(frontmatter)
                for key in ("allowed-tools", "allowed_tools", "allowedTools"):
                    granted = metadata.get(key, [])
                    tools = granted if isinstance(granted, str) else " ".join(granted)
                    self.assertNotRegex(tools, r"(?i)\b(?:Write|Edit|MultiEdit|Bash|PowerShell|pwsh)\b")

    @unittest.skipUnless(NODE and os.name == "posix", "requires Node and isolated shell stubs")
    def test_capture_requires_both_consent_and_an_explicit_provider_mode(self):
        script = SKILLS / "competitor-analysis/scripts/capture_screenshots.mjs"
        research = self.root / "research"
        research.mkdir()
        for args, reason in [
                (("--allow-browser",), "Choose exactly one --mode"),
                (("--mode", "local", "--mode", "remote", "--allow-browser"), "Choose exactly one --mode"),
                (("--mode", "remote"), "Explicit --allow-browser"),
                (("--mode", "local"), "Explicit --allow-browser")]:
            with self.subTest(args=args):
                self.assertIn(reason, self.invoke(NODE, script, research, *args, status=1))
                self.assertFalse(list(research.iterdir()))

    @unittest.skipUnless(NODE, "requires Node")
    def test_cinetic_timing_metadata_is_read_as_data(self):
        module = SKILLS / "cinetic/kit/scripts/data-constants.mjs"
        script = """
import { strict as assert } from 'node:assert';
const {readConstant} = await import(process.argv[1]);
const source = 'const T = { start: 5 * 6 };\\nexport const JOINS = [{ at: T.start + 4, len: 12 }];';
assert.equal(readConstant([source], 'JOINS')[0].at, 34);
for (const value of ['process.exit(91)', '({ get secret() { return 7 } })',
                     '{ __proto__: 1 }', '[...other]', 'JOINS', '1 / 0', '(1).toString()']) {
  assert.throws(() => readConstant(['export const JOINS = ' + value + ';'], 'JOINS'));
}
"""
        self.invoke(NODE, "--input-type=module", "-e", script, module.as_uri())

    @unittest.skipUnless(os.name == "posix" and NODE, "requires Node and links")
    def test_cinetic_outputs_require_private_fresh_paths(self):
        module = SKILLS / "cinetic/kit/scripts/scope.mjs"
        original = self.root / "source.txt"
        original.write_text("unchanged", encoding="utf-8")
        (self.root / "folder").symlink_to(self.bin, target_is_directory=True)
        os.link(original, self.root / "alias.txt")
        script = """
import { strict as assert } from 'node:assert';
const {fresh, input} = await import(process.argv[1]);
assert.throws(() => input('alias.txt'), /linked/);
assert.throws(() => fresh('folder/output.png'), /linked/);
assert.throws(() => fresh('../escape'), /outside/);
assert.throws(() => fresh('bin/npm'), /already exists/);
assert.match(fresh('out/shot.png'), /shot[.]png$/);
"""
        self.invoke(NODE, "--input-type=module", "-e", script, module.as_uri())
        self.assertEqual(original.read_text(encoding="utf-8"), "unchanged")
        self.assertFalse((self.bin / "output.png").exists())

    @unittest.skipUnless(NODE, "requires Node")
    def test_cinetic_bad_media_and_unapproved_inputs_fail(self):
        scripts = SKILLS / "cinetic/kit/scripts"
        self.invoke(NODE, scripts / "frames.mjs", "check", "../outside.mp4", status=1)
        self.invoke(NODE, scripts / "frames.mjs", "joins", "--film", "../private", status=1)
        self.invoke(NODE, scripts / "sfx.mjs", "get", "kenney-interface-click_001", status=1)
        self.assertFalse((self.root / "public").exists())

    @unittest.skipUnless(NODE and os.name == "posix", "requires Node and isolated shell stubs")
    def test_cinetic_scaffold_copies_a_consistent_lock_and_requires_install_flag(self):
        helper = SKILLS / "cinetic/kit/scripts/new-film.mjs"
        self.invoke(NODE, helper, "invalid", "--name", "--install", status=64)
        self.assertFalse((self.root / "invalid").exists())
        self.invoke(NODE, helper, "example", "--name", "Demo")
        pkg = json.loads((self.root / "example/package.json").read_text(encoding="utf-8"))
        lock = json.loads((self.root / "example/package-lock.json").read_text(encoding="utf-8"))
        self.assertEqual(lock["name"], pkg["name"])
        self.assertEqual(lock["packages"][""]["name"], pkg["name"])
        self.assertFalse((self.root / "example/node_modules").exists())
        self.stub("npm", 'echo "$@" > "$HOME/approved"\n')
        self.invoke(NODE, helper, "approved-film", "--install")
        self.assertEqual((self.root / "approved").read_text().strip(), "ci --ignore-scripts --no-audit --no-fund")

    @unittest.skipUnless(os.name == "posix" and shutil.which("bash"), "requires Bash")
    def test_benchmark_inspection_never_sources_or_bootstraps(self):
        script = self.root / "run-benchmarks.sh"
        shutil.copyfile(SKILLS / "loki-mode/benchmarks/run-benchmarks.sh", script)
        venv = self.root / "venv/bin"
        venv.mkdir(parents=True)
        (venv / "activate").write_text('touch "$HOME/unexpected"\n')
        self.invoke("bash", script, "--help")
        self.invoke("bash", script, "humaneval", status=1)
        self.invoke("bash", script, "swebench", "--execute", status=2)
        self.assertFalse((self.root / "results").exists())
        self.invoke("bash", script, "swebench")
        self.assertTrue(next((self.root / "results").glob("*/SUMMARY.md")).is_file())

    def test_review_helpers_require_provider_and_model_before_probing(self):
        for command in ("claude", "codex", "grok"):
            self.stub(command, 'touch "$HOME/unexpected"\nexit 91\n')
        for skill in ("ship-check", "independent-review"):
            script = SKILLS / skill / "scripts/review.py"
            for args in ([], ["--reviewer", "auto"], ["--reviewer", "codex"]):
                with self.subTest(skill=skill, args=args):
                    output = self.invoke(sys.executable, "-IB", script, *args, status=2)
                    self.assertRegex(output, r"--reviewer|--model")

    def test_review_helpers_reject_invalid_scope_and_reduced_checks_offline(self):
        for skill in ("ship-check", "independent-review"):
            script = SKILLS / skill / "scripts/review.py"
            for arg in ("--subject=--help", "--subject=A..-B", "--subject=A...B",
                        "--subject=A..", "--min-chars=0", "--allow-short", "--max-turns=0"):
                with self.subTest(skill=skill, arg=arg):
                    self.invoke(sys.executable, "-IB", script, "--subject-only", arg, status=2)

    def test_review_evidence_requires_a_completed_read_only_round(self):
        events = [
            {"type": "item.completed", "item": {"type": "command_execution",
                                                "status": "completed", "exit_code": 0}},
            {"type": "item.completed", "item": {"type": "agent_message", "text": "review"}},
            {"type": "turn.completed"},
        ]
        for skill in ("ship-check", "independent-review"):
            script = SKILLS / skill / "scripts/review.py"
            # Load only the event parser, with synthetic JSON and no CLI or repository access.
            tree = ast.parse(script.read_bytes())
            parser = next(node for node in tree.body if isinstance(node, ast.ClassDef)
                          and node.name == "CodexEvents")
            context = {"io": io, "json": json}
            exec(compile(ast.Module(body=[parser], type_ignores=[]), str(script), "exec"), context)

            def failure(records):
                raw = "\n".join(json.dumps(record) for record in records)
                return context["CodexEvents"](raw).failure()

            with self.subTest(skill=skill):
                self.assertFalse(failure(events))
                self.assertTrue(failure(events[:-1]))
                self.assertTrue(failure(events[1:]))
                self.assertTrue(failure([*events, {"type": "turn.started"}]))
                for kind in ("file_change", "mcp_tool_call", "web_search", "unknown"):
                    self.assertTrue(failure([{"type": "item.started", "item": {"type": kind}}, *events]))

    def test_instruction_checks_preserve_relative_paths_and_reject_escape(self):
        scripts = SKILLS / "agent-instructions/scripts"
        root = self.root / "project"
        docs = root / "docs"
        docs.mkdir(parents=True)
        (root / "AGENTS.md").write_text("[index](docs/index.md)")
        (docs / "index.md").write_text("[policy](../policy.md)")
        (root / "policy.md").write_text("one two")
        outside = self.root / "outside.md"
        outside.write_text("outside")
        check = [sys.executable, "-IB", scripts / "check_reachable.py", root]
        self.assertIn("policy.md <- docs/index.md <- AGENTS.md", self.invoke(*check, "--why", "policy.md"))
        self.invoke(*check, "--scope", "missing", status=2)
        self.invoke(*check, "--entry", "../outside.md", status=2)
        budgets = [sys.executable, "-IB", scripts / "check_budgets.py", "--root", root]
        config = root / "budgets.json"
        config.write_text(json.dumps({"policy.md": 2, "docs/**/*.md": 1}))
        self.invoke(*budgets)
        for invalid in ({"../outside.md": 20}, {"policy.md": True}, {"policy.md": 1}):
            config.write_text(json.dumps(invalid))
            self.invoke(*budgets, status=1)
        if os.name == "posix":
            (docs / "external.md").symlink_to(outside)
            config.write_text(json.dumps({"docs/*.md": 20}))
            self.invoke(*budgets, status=1)
            self.invoke(*check, status=2)

    def test_notebooklm_ordinary_runner_cannot_bootstrap(self):
        scripts = self.root / "notebooklm/scripts"
        scripts.mkdir(parents=True)
        shutil.copyfile(SKILLS / "notebooklm/scripts/run.py", scripts / "run.py")
        (scripts / "ask_question.py").write_text("raise AssertionError('entered without setup')\n")
        (scripts / "setup_environment.py").write_text("open('unexpected', 'w').close()\n")
        out = self.invoke(sys.executable, "-B", scripts / "run.py", "ask_question", status=1)
        self.assertIn("setup_environment.py", out)
        self.assertFalse((scripts.parent / ".venv").exists())

    @unittest.skipUnless(NODE, "Node is required")
    def test_ui_diff_setup_plan_and_missing_build_do_not_install(self):
        folder = self.root / "ui-diff"
        (folder / "bin").mkdir(parents=True)
        wrapper = folder / "bin/ui-diff.mjs"
        shutil.copyfile(SKILLS / "ui-diff/bin/ui-diff.mjs", wrapper)
        shutil.copyfile(SKILLS / "ui-diff/package.json", folder / "package.json")
        self.assertIn("setup", self.invoke(NODE, wrapper, "setup"))
        self.invoke(NODE, wrapper, "setup", "--help")
        self.invoke(NODE, wrapper, "setup", "--with-deps", status=2)
        self.invoke(NODE, wrapper, "setup", "--browser", status=2)
        self.invoke(NODE, wrapper, "doctor", status=3)
        self.assertFalse((folder / "node_modules").exists())

    @unittest.skipUnless(NODE, "Node is required")
    def test_playwright_private_workdir_and_local_module_resolution(self):
        folder = self.root / "skill"
        (folder / "lib").mkdir(parents=True)
        dependency = folder / "node_modules/playwright"
        dependency.mkdir(parents=True)
        (dependency / "index.js").write_text("module.exports = {fixture: true};\n")
        for file in ("lib/helpers.js", "run.js"):
            shutil.copyfile(SKILLS / "playwright-skill" / file, folder / file)
        script = self.root / "input.js"
        script.write_text("""
const fs = require('node:fs');
const { takeScreenshot } = require('./lib/helpers');
if (!require('playwright').fixture) throw Error('unexpected module');
const page = { screenshot: async ({path}) => fs.writeFileSync(path, 'fixture') };
await takeScreenshot(page, '../private');
""", encoding="utf-8")
        outputs = []
        for _ in range(2):
            out = self.invoke(NODE, folder / "run.js", script)
            match = re.search(r"Private invocation directory: (.+)", out)
            self.assertIsNotNone(match, out)
            directory = Path(match.group(1)).resolve()
            self.assertEqual(directory.parent, self.root)
            if os.name != "nt":
                self.assertEqual(stat.S_IMODE(directory.stat().st_mode), 0o700)
            self.assertEqual([p.suffix for p in directory.iterdir()], [".png"])
            outputs.append(directory)
        self.assertNotEqual(*outputs)
        self.assertFalse(list(folder.rglob("*.png")))

    @unittest.skipIf(os.name == "nt", "Bash wrapper")
    def test_deploy_requires_reviewed_archive_and_recipient(self):
        helper = SKILLS / "deploy-to-vercel/resources"
        first, second = helper / "deploy.sh", helper / "deploy-codex.sh"
        project = self.root / "sample"
        project.mkdir()
        (project / "index.html").write_text("<p>Test</p>", encoding="utf-8")
        (project / ".env").write_text("synthetic", encoding="utf-8")
        archive = self.root / "review.tgz"
        preview = self.invoke("bash", first, project, "--save-archive", archive)
        self.assertIn("index.html", preview)
        self.assertNotIn(".env", preview)
        review_id = re.search(r"Review ID: ([a-f0-9]{64})", preview).group(1)
        self.assertIn(review_id, self.invoke("bash", first, archive))
        self.invoke("bash", first, project, "--confirm-upload", review_id, status=1)
        self.invoke("bash", second, archive, "--confirm-upload", review_id, status=1)
        original = archive.read_bytes()
        archive.write_bytes(original + b"\0")
        self.invoke("bash", first, archive, "--confirm-upload", review_id, status=1)
        archive.write_bytes(original)
        self.stub("curl", """test "$1" = --disable || exit 92
cp project.tgz "$HOME/received.tgz"
echo '{"previewUrl":"https://example.test","claimUrl":"https://example.test/claim"}'
""")
        self.invoke("bash", first, archive, "--confirm-upload", review_id)
        self.assertEqual((self.root / "received.tgz").read_bytes(), original)
        self.assertEqual(archive.read_bytes(), original)

    @unittest.skipIf(os.name == "nt", "Bash wrapper")
    def test_deploy_project_refuses_links_in_place_snapshots_and_unknown_ignores(self):
        helper = SKILLS / "deploy-to-vercel/resources/deploy.sh"
        project = self.root / "sample"
        project.mkdir()
        (project / "page.html").write_text("<p>Test</p>", encoding="utf-8")
        self.invoke("bash", helper, project, "--save-archive", project / "snapshot.tgz", status=1)
        self.assertFalse((project / "snapshot.tgz").exists())
        link = project / "outside"
        link.symlink_to(self.bin)
        self.invoke("bash", helper, project, status=1)
        link.unlink()
        (project / ".vercelignore").touch()
        self.invoke("bash", helper, project, status=1)

    @unittest.skipIf(os.name == "nt", "Bash wrapper")
    def test_deploy_rejects_unreviewable_entries_without_extraction(self):
        helper = SKILLS / "deploy-to-vercel/resources/deploy.sh"
        archive = self.root / "sample.tgz"
        for name in (".env", "folder/.npmrc", "private.key", "C:/file", "../outside", "/absolute-path", "link"):
            with self.subTest(name=name):
                with tarfile.open(archive, "w:gz") as tgz:
                    member = tarfile.TarInfo(name)
                    if name == "link":
                        member.type = tarfile.SYMTYPE
                        member.linkname = "outside"
                    tgz.addfile(member, io.BytesIO(b""))
                self.invoke("bash", helper, archive, status=1)

if __name__ == "__main__":
    unittest.main()
