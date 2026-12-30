"""Offline behavior checks for bundled helpers. No credentials, models or network."""
import contextlib
import io
import json
import os
from pathlib import Path
import runpy
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import MagicMock, patch


SKILLS = Path(__file__).resolve().parents[3] / "skills"


class SemanticProgressTests(unittest.TestCase):
    def test_completed_batch_reports_progress_only_on_stderr(self):
        for skill in ("antislop-prose-supreme", "compilative-thesis-supreme", "experimental-thesis-supreme"):
            with self.subTest(skill=skill):
                infer = runpy.run_path(str(SKILLS / skill / "scripts/semantic_review.py"))["infer"]
                tokens = MagicMock()
                row = tokens.Tokenizer.from_file.return_value.encode.return_value
                row.ids, row.type_ids = [1], [0]
                # Provide a one-row batch and fixed scores without loading any weights.
                numpy = MagicMock()
                numpy.exp.return_value.__truediv__.return_value = [[0.99, 0.01]]
                modules = {"numpy": numpy, "tokenizers": tokens, "onnxruntime": MagicMock()}
                stdout, stderr = io.StringIO(), io.StringIO()
                with patch.dict(sys.modules, modules), patch.dict(infer.__globals__, verify=MagicMock()):
                    with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
                        args = ("it", [("excerpt", "claim")], Path("fixture"))
                        quiet = infer(*args)
                        self.assertEqual(stderr.getvalue(), "")
                        self.assertEqual(infer(*args, progress=True), quiet)
                self.assertEqual(quiet[0]["label"], "compatible")
                self.assertEqual(stdout.getvalue(), "")
                self.assertEqual(stderr.getvalue().strip(), "0 1")


class ImageRoutingTests(unittest.TestCase):
    def run_cli(self, *args, **env):
        # Isolated Python without site packages. Tests must finish before SDK import.
        return subprocess.run(
            [sys.executable, "-I", "-B", "-S", str(SKILLS / "ai-studio-image/scripts/generate.py"), *args],
            env={**{k: os.environ[k] for k in ("PATH", "SystemRoot") if k in os.environ}, **env},
            text=True, capture_output=True, timeout=15,
        )

    def test_local_recommendations_have_supported_models(self):
        models = self.run_cli("--list-models")
        self.assertEqual(models.returncode, 0, models.stderr)
        for prompt in ("paisagem", "produto rapido", "logo 4K"):
            with self.subTest(prompt=prompt):
                result = self.run_cli("--analyze", "--prompt", prompt, "--json")
                self.assertEqual(result.returncode, 0, result.stderr)
                model = json.loads(result.stdout)["model"]
                self.assertIn(model, {line.split()[0] for line in models.stdout.splitlines() if line.strip()})
                self.assertNotIn("preview", model)

    def test_generation_requires_explicit_budget_and_valid_model(self):
        with tempfile.TemporaryDirectory() as temp:
            target = Path(temp) / "output"
            args = ("--prompt", "fixture", "--output", str(target))
            blocked = self.run_cli(*args)
            self.assertNotEqual(blocked.returncode, 0)
            self.assertIn("--force-paid", blocked.stderr)
            for retired in ("imagen-4", "gemini-2-flash-exp"):
                with self.subTest(retired=retired):
                    result = self.run_cli(*args, "--force-paid", GEMINI_DEFAULT_MODEL=retired)
                    self.assertNotEqual(result.returncode, 0)
                    self.assertIn("GEMINI_DEFAULT_MODEL", result.stderr)
            self.assertFalse(target.exists())


if __name__ == "__main__":
    unittest.main()
