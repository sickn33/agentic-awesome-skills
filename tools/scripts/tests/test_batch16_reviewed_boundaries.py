"""Exercise only explicitly reviewed pure/local helpers, never skill setup or remote calls."""
import ast
import hashlib
import json
import os
import re
from types import SimpleNamespace
import subprocess
from pathlib import Path
import shutil
import tempfile
from typing import Any
import unittest

ROOT = Path(__file__).resolve().parents[3]
HASHES = json.loads((Path(__file__).parent / 'fixtures/batch16-reviewed-script-hashes.json').read_text())


def helpers(relative, names, namespace):
    source = (ROOT / relative).read_bytes()
    if hashlib.sha256(source).hexdigest() != HASHES[relative]:
        raise AssertionError('Review changed script and update exact fixture before executing helpers: ' + relative)
    nodes = [n for n in ast.parse(source).body if isinstance(n, ast.FunctionDef) and n.name in names]
    if {n.name for n in nodes} != set(names):
        raise AssertionError('Reviewed helper missing')
    exec(compile(ast.Module(body=nodes, type_ignores=[]), '<reviewed-batch16-helpers>', 'exec'), namespace)
    return namespace


class ReviewedBoundaries(unittest.TestCase):
    def test_shopify_credentials_reject_arbitrary_hosts(self):
        relative = 'skills/shopify-development/scripts/shopify_graphql.py'
        source = (ROOT / relative).read_bytes()
        self.assertEqual(hashlib.sha256(source).hexdigest(), HASHES[relative])
        cls = next(n for n in ast.parse(source).body if isinstance(n, ast.ClassDef) and n.name == 'ShopifyGraphQL')
        init = next(n for n in cls.body if isinstance(n, ast.FunctionDef) and n.name == '__init__')
        namespace = {'re': re, 'API_VERSION': '2027-01', 'NoRedirect': lambda: None,
                     'build_opener': lambda handler: None}
        exec(compile(ast.Module(body=[init], type_ignores=[]), '<reviewed-shopify-constructor>', 'exec'), namespace)
        for host in ('evil.example', 'store-.myshopify.com', 'store.myshopify.com@evil.example', 'store.myshopify.com/path',
                     'store.myshopify.com:443', 'https://store.myshopify.com', '../store.myshopify.com'):
            with self.assertRaises(ValueError):
                namespace['__init__'](SimpleNamespace(), host, 'synthetic-token')
        client = SimpleNamespace()
        namespace['__init__'](client, 'store.myshopify.com', 'synthetic-token')
        self.assertEqual(client.base_url, 'https://store.myshopify.com/admin/api/2027-01/graphql.json')

    def test_shopify_mutation_errors_and_incomplete_pages_are_not_success(self):
        relative = 'skills/shopify-development/scripts/shopify_graphql.py'
        source = (ROOT / relative).read_bytes()
        self.assertEqual(hashlib.sha256(source).hexdigest(), HASHES[relative])
        classes = {node.name: node for node in ast.parse(source).body if isinstance(node, ast.ClassDef)}
        methods = [method for name in ('GraphQLResponse', 'ShopifyGraphQL') for method in classes[name].body
                   if isinstance(method, ast.FunctionDef) and method.name in ('is_success', '_pages')]
        for method in methods:
            method.decorator_list = []
        ns = {}
        exec(compile(ast.Module(body=methods, type_ignores=[]), '<reviewed-shopify-results>', 'exec'), ns)
        def success(payload):
            return ns['is_success'](SimpleNamespace(data={'metafieldsSet': payload}, errors=None))
        self.assertTrue(success({'userErrors': [], 'metafields': [{'id': 'gid'}]}))
        for payload in (None, {}, {'userErrors': [{'message': 'denied'}]}, {'userErrors': [], 'metafields': [None]}):
            self.assertFalse(success(payload))
        def page(cursor):
            return SimpleNamespace(is_success=True, data={'products': {
                'edges': [{'node': {'id': cursor}}], 'pageInfo': {'hasNextPage': True, 'endCursor': cursor}}})
        for responses in ([page('a'), page('b'), page('a')], [SimpleNamespace(is_success=True, data={})]):
            with self.assertRaises(RuntimeError):
                list(ns['_pages']('products', lambda **kwargs: responses.pop(0), 10, None))

    def test_json_parser_preserves_url_strings_and_rejects_comments(self):
        ns = helpers('skills/drizzle-migration-conflict/scripts/check_drizzle_migrations.py', ['read_json'], {'json': json, 'Path': Path, 'Any': Any})
        with tempfile.TemporaryDirectory() as temp:
            p = Path(temp) / 'snapshot.json'
            p.write_text('{"url":"https://example.com/a/*literal*/"}')
            value, error = ns['read_json'](p)
            self.assertIsNone(error)
            self.assertEqual(value['url'], 'https://example.com/a/*literal*/')
            p.write_text('{"idx":1 /* invalid JSON */}')
            value, error = ns['read_json'](p)
            self.assertIsNone(value)
            self.assertTrue(error)

    def test_packaged_reference_panel_is_lossless_and_rejects_partial_data(self):
        load = helpers('skills/sybil-glm53-offload-setup/bench/score_ref_panel.py', ['load_panel'],
                       {'json': json, 'hashlib': hashlib, 'Path': Path})['load_panel']
        source = ROOT / 'skills/sybil-glm53-offload-setup/reference/glm-5.3-flash-exl3-ref-panel.json'
        rows = load(source)
        self.assertEqual(len(rows), 8)
        self.assertEqual(hashlib.sha256(json.dumps(rows).encode()).hexdigest(),
                         '3445baefa35851f7f431b4f46fc2266a9d234d79526b1d4fc1216093f552f269')
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'panel.json'
            path.write_text('[{"prompt":"example"}]')
            self.assertEqual(load(path), [{'prompt': 'example'}])
            shutil.copyfile(source, path)
            with self.assertRaisesRegex(ValueError, 'Missing'):
                load(path)
            for i in (1, 2):
                suffix = f'.part{i}.json'
                shutil.copyfile(source.with_suffix(suffix), path.with_suffix(suffix))
            self.assertEqual(load(path), rows)
            path.with_suffix('.part2.json').write_text('[]')
            with self.assertRaisesRegex(ValueError, 'digest'):
                load(path)

    def test_disk_probe_preserves_collisions_and_checks_readback(self):
        import errno
        import io
        import mmap
        # Exercise file creation locally. Simulate direct I/O independently of the host OS.
        api = SimpleNamespace(path=os.path, getpid=os.getpid, open=os.open, close=os.close,
                              unlink=os.unlink, O_RDONLY=os.O_RDONLY, O_RDWR=os.O_RDWR,
                              O_CREAT=os.O_CREAT, O_EXCL=os.O_EXCL, O_DIRECT=0,
                              pwritev=lambda fd, buffers, offset: os.write(fd, buffers[0]))
        probe = helpers('skills/sybil-glm53-offload-setup/docker/preflight.py', ['odirect'],
                        {'os': api, 'BLOCK': 4096, 'mmap': mmap, 'errno': errno,
                         'sys': SimpleNamespace(stderr=io.StringIO()), 'fstype': lambda _: 'test'})['odirect']
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / f'.odirect-probe-{os.getpid()}'
            path.write_bytes(b'keep me')
            self.assertEqual(probe(temp), 1)
            self.assertEqual(path.read_bytes(), b'keep me')
            api.preadv = lambda *_: 7
            self.assertEqual(probe(str(path)), 1)
            path.unlink()
            self.assertEqual(probe(temp), 1)
            api.preadv = lambda *_: 4096
            self.assertEqual(probe(temp), 1)

            def read(fd, buffers, offset):
                os.lseek(fd, offset, os.SEEK_SET)
                buffers[0][:] = os.read(fd, 4096)
                return 4096

            api.preadv = read
            self.assertEqual(probe(temp), 0)
            self.assertEqual(list(Path(temp).iterdir()), [])

    def test_context_omits_private_requirement_urls_and_options(self):
        ns = helpers('skills/diary/scripts/prepare_context.py', ['extract_tech_stack'], {'re': re})
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / 'requirements.txt').write_text(
                'demo[cli]>=1.2\n--index-url https://private.invalid\n'
                'helper @ https://private.invalid/archive.zip\n../private/project\n')
            summary = ' '.join(ns['extract_tech_stack'](root))
            self.assertIn('demo', summary)
            self.assertNotIn('private', summary)

    def test_fetch_fails_before_printing_partial_material(self):
        import io
        import contextlib
        import sys
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp).resolve()
            project = root / 'local.md'
            project.write_text('local marker')
            target = root / '2026/01/2026-01-01.md'
            target.parent.mkdir(parents=True)
            ns = helpers('skills/diary/scripts/fetch_diaries.py', ['main'],
                         {'GLOBAL_DIARY_ROOT': root, 'safe_user_path': Path,
                          'sys': SimpleNamespace(stdout=None, argv=['fetch', str(project)], exit=sys.exit),
                          'get_today': lambda: '2026-01-01'})
            with contextlib.redirect_stdout(io.StringIO()) as output:
                ns['main']()
            self.assertIn('local marker', output.getvalue())
            for broken in (target, project):
                target.write_text('global marker')
                broken.write_bytes(b'\xff')
                with contextlib.redirect_stdout(io.StringIO()) as output, self.assertRaises(SystemExit):
                    ns['main']()
                self.assertEqual(output.getvalue(), '')

    def test_diary_rejects_mixed_modes_and_redirected_notes(self):
        import sys
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp).resolve()
            ns = helpers('skills/diary/scripts/master_diary_sync.py', ['main', 'get_global_path'],
                         {'GLOBAL_DIARY_ROOT': root, 'get_today': lambda: '2026-01-01',
                          'sys': SimpleNamespace(argv=['sync', '--sync-only', '--inject-only'], exit=sys.exit)})
            with self.assertRaises(SystemExit):
                ns['main']()
            (root / 'other').mkdir()
            (root / '2026').symlink_to(root / 'other', target_is_directory=True)
            with self.assertRaises(SystemExit):
                ns['get_global_path']('2026-01-01')
            (root / 'diary').symlink_to(root / 'other', target_is_directory=True)
            (root / 'other/2026-01-01.md').write_text('## Next Steps\n- [ ] private')
            context = helpers('skills/diary/scripts/prepare_context.py', ['extract_latest_diary_todos'], {})
            self.assertEqual(context['extract_latest_diary_todos'](root), (None, []))

    def test_diary_publish_preserves_similar_names_repeated_entries_and_competing_edits(self):
        ns = helpers('skills/diary/scripts/master_diary_sync.py', ['inject_into_global'],
                     {'os': os, 'tempfile': tempfile, 'Path': Path})
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'note è.md'
            entries = [{'project': project, 'content': value} for project, value in
                       [('App Web', 'first'), ('App', 'second'), ('App', 'third')]]
            publish = ns['inject_into_global']
            publish(path, entries, '2026-01-01')
            for entry in entries:
                self.assertIn(entry['content'], path.read_text(encoding='utf-8'))
            path.write_bytes(b'### App Web\nmanual notes')
            with self.assertRaises(FileExistsError):
                publish(path, entries, '2026-01-01')
            self.assertEqual(path.read_bytes(), b'### App Web\nmanual notes')
            self.assertEqual(list(path.parent.iterdir()), [path])

    def test_failed_diary_publish_never_exposes_partial_note(self):
        def fail(*args):
            raise OSError('simulated I/O failure')
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'global.md'
            for fault in ('fsync', 'link'):
                api = SimpleNamespace(fsync=os.fsync, link=os.link)
                setattr(api, fault, fail)
                ns = helpers('skills/diary/scripts/master_diary_sync.py', ['inject_into_global'],
                             {'os': api, 'tempfile': tempfile, 'Path': Path})
                with self.assertRaisesRegex(OSError, 'simulated'):
                    ns['inject_into_global'](path, [{'project': 'A', 'content': 'entry'}], '2026-01-01')
                self.assertEqual(list(path.parent.iterdir()), [])

    def test_unconfigured_obsidian_does_not_copy_to_cwd_or_overwrite(self):
        ns = helpers('skills/diary/scripts/master_diary_sync.py', ['backup_to_obsidian'], {'OBSIDIAN_DAILY_NOTES': None, 'shutil': shutil})
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            source = root / 'today.md'
            source.write_text('new diary')
            self.assertFalse(ns['backup_to_obsidian'](source))
            vault = root / 'vault'
            vault.mkdir()
            ns['OBSIDIAN_DAILY_NOTES'] = vault
            target = vault / source.name
            target.write_text('existing notes')
            self.assertFalse(ns['backup_to_obsidian'](source))
            self.assertEqual(target.read_text(), 'existing notes')

    def test_audio_wrapper_keeps_shell_metacharacters_in_arguments(self):
        relative = 'skills/audio-transcriber/examples/basic-transcription.sh'
        source = (ROOT / relative).read_bytes()
        self.assertEqual(hashlib.sha256(source).hexdigest(), HASHES[relative], 'Review changed wrapper before execution')
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            stub = root / 'python3'
            stub.write_text("#!/bin/sh\nprintf '%s\\n' \"$@\" > \"$CAPTURE_ARGS\"\n")
            stub.chmod(0o700)
            capture = root / 'args.txt'
            sentinel = root / 'must-not-exist'
            hostile = '$(touch ' + str(sentinel) + ')'
            env = dict(os.environ, PATH=str(root) + os.pathsep + os.environ.get('PATH', ''), CAPTURE_ARGS=str(capture), MODEL=hostile)
            subprocess.run(['bash', str(ROOT / relative), hostile], env=env, check=True)
            args = capture.read_text().splitlines()
            self.assertEqual(args[1], hostile)
            self.assertEqual(args[3], hostile)
            self.assertFalse(sentinel.exists())

    def test_frontmatter_rejects_nonobject_yaml(self):
        try:
            import yaml
        except ImportError:
            self.skipTest('PyYAML unavailable; not a passing runtime check')
        import re
        ns = helpers('skills/youtube-notetaker/scripts/serve.py', ['split_frontmatter'], {'yaml': yaml, 'FM_RE': re.compile(r'^---\n(.*?)\n---\n?(.*)$', re.S)})
        with self.assertRaises(ValueError):
            ns['split_frontmatter']('---\n- unexpected list\n---\nbody')
        self.assertEqual(ns['split_frontmatter']('---\ntitle: Study\n---\nbody'), ({'title': 'Study'}, 'body'))


if __name__ == '__main__':
    unittest.main()
