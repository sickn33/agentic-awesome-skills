"""Shared paths, story validation and timing checks for portrait episodes."""
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]
EXAMPLE = SKILL / 'examples' / 'turtle'
CACHE = Path.home() / '.cache' / 'portrait-voice'
FPS = 30
WIN, MAC = os.name == 'nt', sys.platform == 'darwin'


def find_browser():
    cands = []
    if WIN:
        for folder in ('PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'):
            if os.getenv(folder):
                root = Path(os.environ[folder])
                cands += [root / name for name in ('Google/Chrome/Application/chrome.exe',
                                                   'Microsoft/Edge/Application/msedge.exe')]
    elif MAC:
        for app in ('Google Chrome', 'Microsoft Edge', 'Chromium'):
            cands.append(Path('/Applications') / (app + '.app') / 'Contents/MacOS' / app)
    for name in ('google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'):
        exe = shutil.which(name)
        if exe:
            cands.append(Path(exe))
    return next((str(p) for p in cands if p.is_file()), None)


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, allow_nan=False).encode()).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def write(path, value):
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False, allow_nan=False) + '\n', encoding='utf-8')


def _number(value):
    """Match Number.isFinite for JSON numbers, excluding booleans."""
    if type(value) not in (int, float):
        return False
    try:
        return math.isfinite(value)
    except OverflowError:
        return False


def _name(value):
    return isinstance(value, str) and bool(value.strip())


def _mapping(value, label):
    if not isinstance(value, dict):
        raise SystemExit(f'{label} must be a JSON object')
    return value


def _vector(value, size):
    return isinstance(value, list) and len(value) == size and all(map(_number, value))


def _block_camera(shot, label):
    move = _mapping(shot.get('move', {}), f'{label} move')
    for key in ('push', 'track', 'crane', 'orbit', 'focus'):
        if key in move and not (_number(move[key]) or _vector(move[key], 2)):
            raise SystemExit(f'{label} move.{key} needs a number or [start, end]')
    if 'pivot' in move and not _vector(move['pivot'], 3):
        raise SystemExit(f'{label} move.pivot needs [x, y, z]')
    if 'ease' in move and move['ease'] not in ('linear', 'in', 'out', 'smooth'):
        raise SystemExit(f'{label} move.ease needs linear, in, out or smooth')
    launch = move.get('launch', False)
    if not isinstance(launch, bool):
        _mapping(launch, f'{label} move.launch')
        for key in ('from', 'to', 'peak', 'settle', 'samples', 'shutter'):
            if key in launch and not _number(launch[key]):
                raise SystemExit(f'{label} move.launch.{key} needs a number')
    if 'transition' in shot:
        join = _mapping(shot['transition'], f'{label} transition')
        if join.get('type') not in ('cut', 'match', 'swap', 'pan', 'push', 'whip'):
            raise SystemExit(f'{label} needs a supported transition type')
        for key in ('turn', 'push', 'radius', 'out', 'in', 'samples', 'shutter'):
            if key in join and not _number(join[key]):
                raise SystemExit(f'{label} transition.{key} needs a number')
        if join.get('radius', 1) <= 0:
            raise SystemExit(f'{label} transition.radius must be positive')


def _block_story(story):
    """Validate instance references here. The renderer owns the type and view catalog."""
    if not _name(story.get('title')) or not isinstance(story['shots'], list):
        raise SystemExit('A block story needs a title and an array of shots')
    blocks = story.get('blocks')
    if not isinstance(blocks, list) or not blocks:
        raise SystemExit('Add at least one instance to the blocks array')
    try:
        digest(story)
    except (ValueError, OverflowError):
        raise SystemExit('Use finite numbers in the block story') from None
    ids = set()
    for i, spec in enumerate(blocks, 1):
        _mapping(spec, f'Block {i}')
        name = spec.get('id')
        if not _name(name) or name in ids or not _name(spec.get('type')):
            raise SystemExit(f'Block {i} needs a unique string id and a type')
        ids.add(name)
        _mapping(spec.get('options', {}), f'Block {name} options')
        if 'position' in spec and not _vector(spec['position'], 3):
            raise SystemExit(f'Block {name} position needs three numbers [x, y, z]')
        if not _number(spec.get('yaw', 0)):
            raise SystemExit(f'Block {name} yaw must be a number in radians')
        scale = spec.get('scale', 1)
        if not _number(scale) or scale <= 0:
            raise SystemExit(f'Block {name} scale must be a positive number')
    shot_ids = set()
    for i, row in enumerate(story['shots'], 1):
        label = f'Shot {i}'
        _mapping(row, label)
        uid = row.get('id')
        if not (type(uid) is int or _name(uid)) or uid in shot_ids:
            raise SystemExit(f'{label} needs a unique integer or string id')
        shot_ids.add(uid)
        if not _name(row.get('voice')):
            raise SystemExit(f'{label} needs a narration line in voice')
        if not _number(row.get('at')) or not _number(row.get('end')):
            raise SystemExit(f'{label} needs numeric at and end times')
        if 'groups' in row and (not isinstance(row['groups'], list) or not row['groups']):
            raise SystemExit(f'{label} groups must be a nonempty array of word counts')
        layers = row.get('layers', [])
        if not isinstance(layers, list):
            raise SystemExit(f'{label} layers must be an array')
        seen = set()
        for j, layer in enumerate([row, *layers]):
            role = f'{label} layer {j}' if j else f'{label} hero'
            _mapping(layer, role)
            name = layer.get('id' if j else 'scene')
            if not _name(name) or name not in ids:
                raise SystemExit(f'{role} must reference a declared block id')
            if name in seen:
                raise SystemExit(f'{label} uses block {name} more than once')
            seen.add(name)
            if 'view' in layer and not _name(layer['view']):
                raise SystemExit(f'{role} view needs a nonempty string')
            _mapping(layer.get('state', {}), f'{role} state')
        _block_camera(row, label)
    tail = story.get('tail', 0)
    last = story['shots'][-1]
    if not _number(tail) or not 0 <= tail < last['end'] - last['at']:
        raise SystemExit('The draft tail must leave room for speech in the last shot')


def _block_clock(story, clock):
    """Check a recorded word file without replacing its measured time values."""
    rows = clock.get('shots')
    if not isinstance(rows, list) or len(rows) != len(story['shots']):
        raise SystemExit('Recording and story have different shot counts. Run voice.py again.')
    at = 0
    for i, (shot, row) in enumerate(zip(story['shots'], rows), 1):
        _mapping(row, f'Recording row {i}')
        end = row.get('end')
        if not _number(row.get('at')) or row['at'] != at or not _number(end) or end <= at:
            raise SystemExit(f'Check recording times in shot {i}')
        tokens, words = shot['voice'].split(), row.get('words')
        if not isinstance(words, list) or len(words) != len(tokens):
            raise SystemExit(f'Check recorded word count in shot {i}')
        prior = at
        for word, token in zip(words, tokens):
            _mapping(word, f'Recorded word in shot {i}')
            start = word.get('s')
            if word.get('w') != token or not _number(start) or not prior <= start < end:
                raise SystemExit(f'Check recorded word and start in shot {i}')
            if 'e' in word and (not _number(word['e']) or not start < word['e'] <= end):
                raise SystemExit(f'Check recorded word end in shot {i}')
            prior = start
        at = end
    if not _number(clock.get('duration')) or clock['duration'] != at:
        raise SystemExit('Recording duration must end with the last shot')


def project(directory):
    folder = Path(directory).resolve()
    story = read(folder / 'story.json')
    if not story.get('title') or not story.get('shots'):
        raise SystemExit('Add a title and at least one shot to story.json')
    if story.get('subject') == 'blocks':
        _block_story(story)
    t = 0
    for i, row in enumerate(story['shots'], 1):
        if not (row.get('scene') and row.get('voice', '').strip() and isinstance(row.get('caption', True), bool)):
            raise SystemExit(f'Shot {i} needs scene, voice and an optional boolean caption')
        if not (row.get('at') == t and math.isfinite(row['end']) and row['end'] > t):
            raise SystemExit(f'Shot {i} must start at {t} and end later')
        t = row['end']
        groups = row.get('groups')
        if groups and (any(type(k) is not int or k not in (1, 2, 3) for k in groups)
                       or sum(groups) != len(row['voice'].split())):
            raise SystemExit(f'Check caption group sizes in shot {i}')
    build = folder / 'build'
    build.mkdir(exist_ok=True)
    return story, build


def timeline(story, build, draft):
    if not draft:
        path = build / 'words.json'
        if not path.is_file():
            raise SystemExit('Run voice.py first or use --draft for silent stills')
        words = read(path)
        if story.get('subject') == 'blocks':
            _mapping(words, 'Recorded timing')
            if 'story' not in words:
                raise SystemExit('Recording has no story hash. Run voice.py again.')
        if words['story'] != digest(story):
            raise SystemExit('Story changed. Run voice.py again.')
        if story.get('subject') == 'blocks':
            _block_clock(story, words)
        return words
    return {'story': digest(story), 'duration': story['shots'][-1]['end'],
            'shots': [{'at': s['at'], 'end': s['end']} for s in story['shots']]}
