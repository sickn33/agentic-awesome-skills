"""List available Blender specialists without importing or executing them."""
import argparse
import os
from pathlib import Path
import re
import sys

# Alternatives for one responsibility, in preference order.
ROLES = {
    'api': 'core',
    'scene': 'scene-setup scene-assembly',
    'product': 'hard-surface modeler',
    'organic': 'sculpting character-artist',
    'topology': 'retopology retopology-uv',
    'uv': 'uv-workflow retopology-uv',
    'rig': 'rigging character-rigging',
    'environment': 'environment-artist',
    'nodes': 'geometry-nodes procedural-modeling',
    'material': 'pbr-materials materials',
    'light': 'lighting-lookdev lighting lookdev',
    'camera': 'camera-cinematography lighting-lookdev',
    'motion': 'animation',
    'simulation': 'physics-sim',
    'render': 'rendering',
    'post': 'compositing',
    'edit': 'video-editing',
    'batch': 'pipeline-automation',
    'optimize': 'asset-optimization lod-pipeline',
    'export': 'export-pipeline',
    'qa': 'asset-qa qa-review',
    'review': 'qa-review',
}


HERE = Path(__file__).absolute().parent.parent
ID = re.compile(r'blender-[a-z0-9]+(?:-[a-z0-9]+)*')
HOSTS = ('.agents', '.agent', '.claude', '.gemini', '.cursor', '.codex',
         '.gemini/antigravity', '.gemini/antigravity-cli', '.opencode',
         '.config/opencode', '.windsurf', '.github')
GUIDES = {
    'organic': 'modeling', 'environment': 'modeling', 'rig': 'modeling',
    'topology': 'modeling', 'light': 'cinematography', 'camera': 'cinematography',
    'material': 'cinematography', 'motion': 'cinematography', 'render': 'cinematography',
    'optimize': 'export', 'export': 'export',
}


def roots(args):
    for root in args.root:
        yield 'explicit', root.expanduser().absolute()
    yield 'sibling', HERE.parent
    yield 'sibling', HERE.resolve().parent
    if args.isolated:
        return
    for host in HOSTS:
        yield 'project', args.project.expanduser().absolute() / host / 'skills'
    home = Path.home()
    codex = Path(os.environ.get('CODEX_HOME') or home / '.codex')
    yield 'local', codex / 'skills'
    for host in HOSTS:
        yield 'user', home / host / 'skills'
    cache = codex / 'plugins/cache/agentic-awesome-skills/agentic-awesome-skills'
    versions = [p for p in cache.glob('*') if re.fullmatch(r'\d+\.\d+\.\d+', p.name)
                and any(p.glob('skills/blender-*/SKILL.md'))]
    if versions:
        latest = max(versions, key=lambda p: tuple(map(int, p.name.split('.'))))
        yield 'aas-' + latest.name, latest / 'skills'


def inventory(args):
    index = {}
    seen = set()
    for priority, (source, root) in enumerate(roots(args)):
        try:
            if root.resolve() in seen:
                continue
            seen.add(root.resolve())
            paths = sorted(root.glob('blender-*/SKILL.md'))
        except (OSError, RuntimeError):
            continue
        for path in paths:
            name = path.parent.name
            if name == 'blender-supreme' or not ID.fullmatch(name):
                continue
            try:
                real = path.resolve(strict=True)
                if real in seen or real == (HERE / 'SKILL.md').resolve() or not real.is_file():
                    continue
                with real.open(encoding='utf-8-sig', errors='replace') as f:
                    header = f.read(4096).split('\n---', 1)[0]
                if not re.search(r'''(?m)^name:\s*["']?''' + re.escape(name) + r'''["']?\s*$''', header):
                    continue
                if args.find and args.find.casefold() not in (name + ' ' + header).casefold():
                    continue
                seen.add(real)
                index.setdefault(name, []).append((priority, source, path))
            except (OSError, RuntimeError):
                continue
    return index


def github(ids):
    import hashlib
    import json
    from urllib.request import urlopen
    manifest = json.loads((HERE / 'references/aas.json').read_text(encoding='utf-8'))
    rev = manifest['commit']
    if not re.fullmatch('[a-f0-9]{40}', rev):
        raise ValueError('Invalid AAS revision')
    for name in ids:
        digest = manifest['sha256'].get(name)
        if not digest:
            continue
        url = ('https://raw.githubusercontent.com/sickn33/agentic-awesome-skills/'
               + rev + '/skills/' + name + '/SKILL.md')
        with urlopen(url, timeout=8) as response:
            data = response.read(524289)
        if len(data) > 524288 or hashlib.sha256(data).hexdigest() != digest:
            raise ValueError('AAS content verification failed for ' + name)
        return name, url, data.decode('utf-8')
    return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('roles', nargs='*', help=', '.join(ROLES) + ' or blender-<id>')
    parser.add_argument('--all', action='store_true', help='include parallel sources')
    parser.add_argument('--find', help='filter local IDs and headers by literal substring')
    parser.add_argument('--root', type=Path, action='append', default=[], help='preferred skills directory')
    parser.add_argument('--project', type=Path, default=Path.cwd(), help='workspace root')
    parser.add_argument('--isolated', action='store_true', help='only explicit roots and siblings')
    parser.add_argument('--github', action='store_true', help='read verified public Markdown for missing roles')
    args = parser.parse_args()
    if args.github and (not args.roles or args.find):
        parser.error('--github requires explicit roles or IDs without --find')
    for role in args.roles:
        if role not in ROLES and (not ID.fullmatch(role) or role == 'blender-supreme'):
            parser.error('Unknown role or recursive ID: ' + role)
    index = inventory(args)
    emitted = set()
    missing = False
    for role in dict.fromkeys(args.roles or sorted(index)):
        ids = ['blender-' + n for n in ROLES[role].split()] if role in ROLES else [role]
        options = min((index[n] for n in ids if n in index), key=lambda rows: rows[0][0], default=[])
        if options:
            for _, source, path in (options if args.all else options[:1]):
                if path not in emitted:
                    print(path.parent.name, source, path, sep='\t')
                    emitted.add(path)
            continue
        if args.github:
            try:
                result = github(ids)
                if result:
                    name, url, body = result
                    if url not in emitted:
                        print(name, 'github', url, sep='\t')
                        print(body)
                        emitted.add(url)
                    continue
            except (OSError, ValueError, KeyError) as error:
                print('GitHub unavailable:', error, file=sys.stderr)
        print('Missing locally:', role, *ids, file=sys.stderr)
        if role in ROLES and not args.find:
            guide = HERE / 'references' / (GUIDES.get(role, 'standalone') + '.md')
            if guide.is_file():
                print(role, 'builtin', guide, sep='\t')
                emitted.add(guide)
                continue
        missing = True
    return 1 if missing or not emitted else 0


if __name__ == '__main__':
    sys.exit(main())
