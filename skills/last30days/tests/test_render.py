"""Tests for render module."""

import sys
import unittest
from pathlib import Path

# Add lib to path
sys.path.insert(0, str(Path(__file__).parent.parent / "scripts"))

from lib import render, schema


class TestRenderCompact(unittest.TestCase):
    def test_renders_basic_report(self):
        report = schema.Report(
            topic="test topic",
            range_from="2026-01-01",
            range_to="2026-01-31",
            generated_at="2026-01-31T12:00:00Z",
            mode="both",
            openai_model_used="gpt-5.2",
            xai_model_used="grok-4-latest",
        )

        result = render.render_compact(report)

        self.assertIn("test topic", result)
        self.assertIn("2026-01-01", result)
        self.assertIn("both", result)
        self.assertIn("gpt-5.2", result)

    def test_renders_reddit_items(self):
        report = schema.Report(
            topic="test",
            range_from="2026-01-01",
            range_to="2026-01-31",
            generated_at="2026-01-31T12:00:00Z",
            mode="reddit-only",
            reddit=[
                schema.RedditItem(
                    id="R1",
                    title="Test Thread",
                    url="https://reddit.com/r/test/1",
                    subreddit="test",
                    date="2026-01-15",
                    date_confidence="high",
                    score=85,
                    why_relevant="Very relevant",
                )
            ],
        )

        result = render.render_compact(report)

        self.assertIn("R1", result)
        self.assertIn("Test Thread", result)
        self.assertIn("r/test", result)

    def test_shows_coverage_tip_for_reddit_only(self):
        report = schema.Report(
            topic="test",
            range_from="2026-01-01",
            range_to="2026-01-31",
            generated_at="2026-01-31T12:00:00Z",
            mode="reddit-only",
        )

        result = render.render_compact(report)

        self.assertNotIn("XAI_API_KEY", result)
        self.assertIn("XAI_API_KEY", render.render_compact(report, missing_keys="x"))


class TestRenderContextSnippet(unittest.TestCase):
    def test_renders_snippet(self):
        report = schema.Report(
            topic="Claude Code Skills",
            range_from="2026-01-01",
            range_to="2026-01-31",
            generated_at="2026-01-31T12:00:00Z",
            mode="both",
        )

        result = render.render_context_snippet(report)

        self.assertIn("Claude Code Skills", result)
        self.assertIn("Last 30 Days", result)


class TestRenderFullReport(unittest.TestCase):
    def test_renders_full_report(self):
        report = schema.Report(
            topic="test topic",
            range_from="2026-01-01",
            range_to="2026-01-31",
            generated_at="2026-01-31T12:00:00Z",
            mode="both",
            openai_model_used="gpt-5.2",
            xai_model_used="grok-4-latest",
        )

        result = render.render_full_report(report)

        self.assertIn("# test topic", result)
        self.assertIn("## Models Used", result)
        self.assertIn("gpt-5.2", result)


class TestPrivateReport(unittest.TestCase):
    def test_isolated_cli_outputs(self):
        import json
        import os
        import subprocess
        import tempfile

        with tempfile.TemporaryDirectory() as home:
            script = Path(__file__).resolve().parents[1] / "scripts" / "last30days.py"
            env = dict(os.environ, HOME=home, USERPROFILE=home, PYTHONDONTWRITEBYTECODE="1")
            def run(*options):
                return subprocess.run([sys.executable, str(script), *options, "--", "--sample"],
                                      env=env, text=True, capture_output=True, check=True).stdout
            web = json.loads(run("--sources=web", "--emit=json"))
            self.assertEqual(web["mode"], "web-only")
            json.loads(run("--mock", "--emit=json"))
            for source, provider, other in (("x", "xai", "openai"), ("reddit", "openai", "xai")):
                report = json.loads(run("--mock", "--sources=" + source, "--emit=json"))
                self.assertIsNotNone(report[provider + "_model_used"])
                self.assertIsNone(report[other + "_model_used"])
            self.assertFalse((Path(home) / ".local/share/last30days/out").exists())
            self.assertFalse((Path(home) / ".cache/last30days/model_selection.json").exists())
            first = Path(run("--mock", "--emit=path").strip())
            second = Path(run("--sources=web", "--emit=path").strip())
            self.assertNotEqual(first.parent, second.parent)
            for path in (first, second):
                self.assertTrue(path.is_file())
                self.assertIn(Path(home).resolve(), path.resolve().parents)
                self.assertEqual({p.name for p in path.parent.iterdir()},
                                 {"report.json", "report.md", "last30days.context.md"})
                if os.name == "posix":
                    self.assertEqual(path.parent.stat().st_mode & 0o077, 0)


if __name__ == "__main__":
    unittest.main()
