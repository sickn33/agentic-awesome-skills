"""Offline regression tests. No provider SDKs, accounts or real credentials."""
import argparse
import ast
import contextlib
import importlib.util
import io
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch, MagicMock

SKILLS = Path(__file__).resolve().parents[3] / "skills"
MC = SKILLS / "monte-carlo-push-ingestion/scripts"
GEMINI = SKILLS / "gemini-omni-flash-api/scripts"
MARKER = "AAS_INERT_MARKER"


def load(path):
    spec = importlib.util.spec_from_file_location("fixture", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class CredentialTests(unittest.TestCase):
    def rejected(self, command, option):
        for args in ([option, MARKER], [option + "=" + MARKER]):
            out = io.StringIO()
            with patch.object(sys, "argv", ["fixture", *args]), patch.dict(os.environ, {}, clear=True), \
                    contextlib.redirect_stderr(out), contextlib.redirect_stdout(out), \
                    self.assertRaises(SystemExit) as exc:
                command()
            self.assertEqual(exc.exception.code, 2)
            self.assertNotIn(MARKER, out.getvalue())
            self.assertIn("environment", out.getvalue())

    def test_gemini_and_sample_verifier(self):
        with patch.dict(sys.modules, {"google": MagicMock(), "google.genai": MagicMock(),
                                     "requests": MagicMock(), "upload_file": MagicMock()}):
            for file in ("upload_file.py", "video/generate_video.py"):
                module = load(GEMINI / file)
                self.rejected(module.main, "--api-key")
                output = io.StringIO()
                with patch.dict(os.environ, {"GEMINI_API_KEY": MARKER}, clear=True), \
                        patch.object(sys, "argv", ["fixture", __file__]), \
                        patch.object(module, "upload_file", return_value={}) as send, \
                        patch.object(module, "wait_for_active", return_value={}), \
                        patch.object(module, "generate_video", create=True) as generate, \
                        contextlib.redirect_stdout(output), contextlib.redirect_stderr(output), \
                        self.assertRaises(SystemExit) as exc:
                    module.main()
                self.assertEqual(exc.exception.code, 0)
                self.assertNotIn(MARKER, output.getvalue())
                if file == "upload_file.py":
                    send.assert_called_once_with(__file__, None, MARKER)
                else:
                    self.assertEqual(generate.call_args.kwargs["api_key"], MARKER)
            self.rejected(load(MC / "sample_verify.py").main, "--key-token")

    def test_standalone_templates(self):
        for helper in sorted((MC / "templates").glob("*/_safe_paths.py")):
            parse = load(helper).parse_public_args
            parser = argparse.ArgumentParser()
            parser.set_defaults(password=MARKER)
            for option in ("--password", "--key-token", "--token"):
                self.rejected(lambda: parse(parser), option)
            with patch.object(sys, "argv", ["fixture"]):
                self.assertEqual(parse(parser).password, MARKER)
        for path in MC.rglob("*.py"):
            source = path.read_text(encoding="utf-8")
            tree = ast.parse(source)
            for node in ast.walk(tree):
                if not isinstance(node, ast.Call) or not isinstance(node.func, ast.Attribute):
                    continue
                if node.func.attr == "add_argument":
                    self.assertFalse(any(isinstance(x, ast.Constant)
                                         and x.value in {"--token", "--key-token", "--password"}
                                         for x in node.args), path)
                elif node.func.attr == "set_defaults" and path.parent != MC:
                    self.assertIn("args = parse_public_args(parser)", source, path)

    def test_telegram_cli_uses_only_the_environment(self):
        for name in ("test_bot", "send_message"):
            module = load(SKILLS / "telegram/scripts" / (name + ".py"))
            self.rejected(module.main, "--token")
            args = ["fixture"] if name == "test_bot" else ["fixture", "--chat-id", "0", "--text", "hi"]
            target = "test_bot" if name == "test_bot" else "send_text"
            output = io.StringIO()
            response = {"token_valid": True, "ok": True, "result": {}}
            with patch.object(module, target, return_value=response) as call, \
                    patch.dict(os.environ, {"TELEGRAM_BOT_TOKEN": MARKER}, clear=True), \
                    patch.object(sys, "argv", args), contextlib.redirect_stdout(output), \
                    contextlib.redirect_stderr(output):
                if name == "test_bot":
                    with self.assertRaises(SystemExit) as exc:
                        module.main()
                    self.assertEqual(exc.exception.code, 0)
                else:
                    module.main()
            self.assertEqual(call.call_args.args[0], MARKER)
            self.assertNotIn(MARKER, output.getvalue())

    def test_telegram_templates_preserve_rules(self):
        setup = load(SKILLS / "telegram/scripts/setup_project.py")
        for lang in ("nodejs", "python"):
            with tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
                env.update(GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1")

                def git(*args):
                    return subprocess.run(["git", *args], cwd=root, env=env, capture_output=True).returncode

                self.assertEqual(git("init", "-q"), 0)
                ignored = root / ".gitignore"
                ignored.write_text("custom.log", encoding="utf-8")
                for _ in range(2):
                    setup.copy_tree_contents(Path(setup.BOILERPLATE_DIR) / lang, root)
                self.assertEqual(ignored.read_text().count("!.env.example"), 1)
                for name in (".env", ".env.private", "custom.log"):
                    self.assertEqual(git("check-ignore", "--no-index", name), 0)
                self.assertEqual(git("check-ignore", "--no-index", ".env.example"), 1)


if __name__ == "__main__":
    unittest.main()
