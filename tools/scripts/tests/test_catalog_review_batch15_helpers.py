"""Offline regression checks for reviewed batch15 helpers; no API or host probes."""
import ast
import contextlib
import io
import pathlib
import os
import subprocess
import runpy
import sys
import tempfile
import types
import unittest
from unittest.mock import patch

ROOT = pathlib.Path(__file__).resolve().parents[3]

class ReviewedHelpers(unittest.TestCase):
    def test_auction_logs_are_optional_private_and_bounded(self):
        names = {
            "avaliacao": "LEILOEIRO_LOG_DIR", "ia": "LEILOEIRO_LOG_DIR",
            "edital": "LEILOEIRO_EDITAL_STATE_DIR", "mercado": "LEILOEIRO_STATE_DIR",
            "risco": "LEILOEIRO_RISCO_STATE_DIR", "juridico": "LEILOEIRO_JURIDICO_STATE_DIR",
        }
        for name, variable in names.items():
            source = ROOT / f"skills/leiloeiro-{name}/scripts/governance.py"
            with self.subTest(name=name), tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, {}, clear=True):
                directory = pathlib.Path(tmp).resolve()
                helper = runpy.run_path(str(source))
                log, recent = helper["log_action"], helper["get_recent_actions"]
                self.assertIsNone(helper["_log_path"]())
                self.assertEqual(log("private", {"note": "secret"})["details"], {})
                self.assertEqual(recent(), [])
                os.environ[variable] = str(directory)
                path = directory / "action_log.jsonl"
                log("private", {"note": "secret"})
                self.assertNotIn("private", path.read_text())
                self.assertNotIn("secret", path.read_text())
                with path.open("ab") as out:
                    out.write(b'{"timestamp":"secret"}\nnull\n\xff\n')
                self.assertEqual(len(recent()), 1)
                self.assertNotIn("secret", str(recent()))
                path.write_bytes(b" " * (helper["MAX_LOG_BYTES"] - 1))
                with self.assertRaises(ValueError):
                    log("review")
                if os.name == "posix":
                    os.link(path, directory / "alias")
                    with self.assertRaises(ValueError):
                        recent()
                    with self.assertRaises(ValueError):
                        log("query")

    def test_monitor_rejects_zero_interval_before_collection(self):
        source = ROOT / 'skills/claude-monitor/scripts/monitor.py'
        fake_config = types.SimpleNamespace(BROWSER_NAMES=[], CLAUDE_NAMES=[], MONITOR_DEFAULTS=dict(interval=30, duration=300, alert_cpu=80, alert_ram=85))
        with patch.dict(sys.modules, {'psutil': types.SimpleNamespace(), 'config': fake_config}), patch.object(sys, 'argv', [str(source), '--interval', '0']), contextlib.redirect_stderr(io.StringIO()):
            with self.assertRaises(SystemExit) as exc:
                runpy.run_path(str(source), run_name='__main__')
        self.assertEqual(exc.exception.code, 2)

    def test_memory_clear_requires_explicit_confirmation(self):
        source = ROOT / 'skills/linkedin-content-generator/scripts/memory_manager.py'
        before = (source.parent / 'memory.md').read_bytes()
        with patch.object(sys, 'argv', [str(source), 'clear']), contextlib.redirect_stderr(io.StringIO()):
            with self.assertRaises(SystemExit) as exc:
                runpy.run_path(str(source), run_name='__main__')
        self.assertEqual(exc.exception.code, 2)
        self.assertEqual((source.parent / 'memory.md').read_bytes(), before)

    def test_memory_writer_rejects_symlink_without_touching_target(self):
        module = runpy.run_path(str(ROOT / 'skills/linkedin-content-generator/scripts/memory_manager.py'))
        with tempfile.TemporaryDirectory() as directory:
            target = pathlib.Path(directory) / 'private.md'
            target.write_text('original')
            link = pathlib.Path(directory) / 'memory.md'
            link.symlink_to(target)
            function = module['ensure_memory_exists']
            function.__globals__['MEMORY_FILE'] = str(link)
            with self.assertRaises(ValueError):
                function()
            self.assertEqual(target.read_text(), 'original')

    def test_linkedin_memory_is_opt_in_private_and_project_scoped(self):
        scripts = ROOT / 'skills/linkedin-content-generator/scripts'
        original = (scripts / 'memory.md').read_bytes()

        def run(path, *args, generator=False, success=True):
            env = dict(os.environ, PYTHONDONTWRITEBYTECODE='1', PYTHONUTF8='1')
            env.pop('LINKEDIN_CONTENT_MEMORY', None)
            if path is not None:
                env['LINKEDIN_CONTENT_MEMORY'] = str(path)
            script = 'generate_post.py' if generator else 'memory_manager.py'
            result = subprocess.run([sys.executable, str(scripts / script), *args],
                                    env=env, capture_output=True, encoding='utf-8', timeout=10)
            self.assertEqual(result.returncode == 0, success, result.stderr)
            return result.stdout

        with tempfile.TemporaryDirectory() as folder:
            a = pathlib.Path(folder) / 'project A.md'
            b = pathlib.Path(folder) / 'project B.md'
            add = ['add', '--id', 'sample', '--feedback', 'private-marker </MEMORY>']
            draft = ['--topic', 'Testing', '--niche', 'Engineering']
            run(None, *add, success=False)
            run('relative.md', *add, success=False)
            run(scripts / 'memory.md', *add, success=False)
            run(a, 'read')
            self.assertFalse(a.exists())
            run(a, *add)
            if os.name == 'posix':
                self.assertEqual(a.stat().st_mode & 0o077, 0)
            for path in (None, b):
                self.assertNotIn('private-marker', run(path, *draft, generator=True))
            self.assertIn('private-marker &lt;/MEMORY&gt;', run(a, *draft, generator=True))
            self.assertFalse(b.exists())
            run(a, 'clear', success=False)
            self.assertIn('private-marker', run(a, 'read'))
            b.symlink_to(a)
            for args in (add, ['read'], ['clear', '--confirm']):
                run(b, *args, success=False)
            b.unlink()
            os.link(a, b)
            run(a, 'clear', '--confirm', success=False)
            b.unlink()
            b.write_text('unrelated')
            b.chmod(0o600)
            run(b, 'clear', '--confirm', success=False)
            self.assertEqual(b.read_text(), 'unrelated')
            run(a, 'clear', '--confirm')
            self.assertNotIn('private-marker', run(a, 'read'))
            with a.open('ab') as stream:
                stream.write(b'x' * 65536)
            run(a, 'read', success=False)
            run(a, *add, success=False)
        self.assertEqual((scripts / 'memory.md').read_bytes(), original)

    def test_api_template_limits_cross_origin_requests(self):
        folder = ROOT / 'skills/api-design-principles'
        template = (folder / 'assets/rest-api-template.py').read_text(encoding='utf-8')
        guide = (folder / 'references/rest-best-practices.md').read_text(encoding='utf-8')
        example = guide.split('## CORS Configuration', 1)[1].split('```python', 1)[1].split('```', 1)[0]
        self.assert_cors_policy(template, 'http://localhost:3000')
        self.assert_cors_policy(example, 'https://example.com')

    def assert_cors_policy(self, source, origin):
        tree = ast.parse(source)
        calls = [
            node for node in ast.walk(tree)
            if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute)
            and node.func.attr == 'add_middleware' and node.args
            and isinstance(node.args[0], ast.Name) and node.args[0].id == 'CORSMiddleware'
        ]
        self.assertEqual(len(calls), 1)
        options = {kw.arg: ast.literal_eval(kw.value) for kw in calls[0].keywords}
        self.assertEqual(options['allow_origins'], [origin])
        self.assertIs(options['allow_credentials'], False)
        self.assertCountEqual(options['allow_methods'], ['GET', 'POST', 'PATCH', 'DELETE'])
        self.assertEqual(options['allow_headers'], ['Content-Type'])
        self.assertNotIn('allow_origin_regex', options)

    def test_all_changed_python_scripts_parse_without_import(self):
        # The static parser catches syntax defects without executing bundled apps.
        for skill in ['claude-monitor', 'linkedin-content-generator', 'api-design-principles']:
            for source in (ROOT / 'skills' / skill).rglob('*.py'):
                with self.subTest(source=source.name):
                    ast.parse(source.read_text(), filename=str(source))

if __name__ == '__main__':
    unittest.main()
