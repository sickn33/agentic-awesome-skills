"""Assemble planned pictures and an existing local narration into a portrait film."""
import argparse
from bisect import bisect_left
from collections import deque
from contextlib import contextmanager
from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP
from fractions import Fraction
import hashlib
import math
from pathlib import Path
import re
import struct
import subprocess
import tempfile
import unicodedata
import wave

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

from common import FPS, read, write
from encode import RATE, master, measure, passed, report
from prompts import clock_words, load_plan, local, output_dir, project_dir, shot_spans

W, H = 1080, 1920
ROTATION = ('push', 'drift-left', 'push', 'drift-up', 'pull', 'drift-right')
QUIET = getattr(subprocess, 'CREATE_NO_WINDOW', 0)
STOP = {'a', 'the', 'your'}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def seconds(value, label):
    require(type(value) in (float, int) and math.isfinite(value) and value >= 0,
            f'Invalid time for {label}')
    return value


def fingerprint(path):
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(chunk)
    return digest.hexdigest()


def wav_size(path):
    # Kokoro can write IEEE float WAV. Python's wave reader expects PCM on
    # some platforms, so take the sample count from the RIFF chunks directly.
    limit = path.stat().st_size
    with path.open('rb') as stream:
        tag, size, kind = struct.unpack('<4sI4s', stream.read(12))
        require(tag == b'RIFF' and kind == b'WAVE' and size + 8 <= limit,
                'Use a complete, uncompressed PCM or float WAV')
        align = rate = length = 0
        while stream.tell() + 8 <= size + 8:
            label, n = struct.unpack('<4sI', stream.read(8))
            end = stream.tell() + n
            require(end <= min(size + 8, limit), 'Truncated WAV chunk')
            if label == b'fmt ':
                require(n >= 16, 'Truncated WAV format')
                fmt, channels, rate, _, align, bits = struct.unpack('<HHIIHH', stream.read(16))
                if fmt == 65534 and n >= 40:
                    stream.seek(8, 1)
                    fmt = struct.unpack('<H', stream.read(2))[0]
                require(fmt in (1, 3) and channels in (1, 2) and rate > 0 and
                        bits in (8, 16, 24, 32, 64) and align == channels * (bits // 8),
                        'Use mono or stereo PCM or float WAV')
            elif label == b'data':
                require(not length, 'Use a WAV with one audio stream')
                length = n
            stream.seek(end + n % 2)
    require(align and rate and length and length % align == 0, 'Invalid WAV sample count')
    return length // align, rate


def token(text):
    return ''.join(c for c in unicodedata.normalize('NFKC', text).casefold()
                   if not unicodedata.category(c).startswith('P'))


def timeline(root, plan, args):
    external = args.words is not None
    wav = args.wav.resolve() if external else local(local(root, 'build'), 'voice.wav')
    src = args.words.resolve() if external else local(local(root, 'build'), 'words.json')
    require(wav.suffix.lower() == '.wav' and src.suffix.lower() == '.json',
            'Supply a WAV and a JSON word file')
    require(wav.is_file() and src.is_file(), f'Need both {wav} and {src}')
    samples, hz = wav_size(wav)
    duration = samples / hz
    digest = fingerprint(wav)
    raw = read(src)
    if external and isinstance(raw, list):
        require(all(isinstance(row, list) and len(row) == 3 for row in raw),
                'Every external word needs [start, end, word]')
        records = [dict(s=s, e=e, w=w) for s, e, w in raw]
    else:
        require(isinstance(raw, dict) and raw.get('engine') == 'Kokoro',
                'Expected the original Kokoro clock')
        require(raw.get('wav_sha256') == digest, 'WAV checksum changed. Rebuild the word clock.')
        require(abs(seconds(raw.get('duration'), 'voice') - duration) <= 1 / hz,
                'WAV length and word clock disagree')
        records = clock_words(raw)
    expected = [s for shot in plan['shots'] for s in shot['say'].split()]
    require(len(records) == len(expected) >= 2,
            f'Found {len(records)} timed words and {len(expected)} planned words. Need an exact match of at least two.')
    words = []
    previous = 0.
    for j, (rec, word) in enumerate(zip(records, expected), 1):
        heard = rec['w']
        require(isinstance(heard, str) and (heard == word or
                (external and token(word) and token(heard) == token(word))),
                f'Word {j} differs. Expected {word!r}, found {heard!r}.')
        a, b = seconds(rec['s'], j), seconds(rec['e'], j)
        require(previous <= a < b <= duration + 1 / hz,
                f'Overlapping or out-of-range time at word {j}')
        words.append(dict(w=word, s=a, e=min(b, duration)))
        previous = b
    # Narration rows may span several shots. Regroup all words by say counts.
    clock = dict(duration=duration, shots=[dict(at=0, end=duration, words=words)])
    spans = shot_spans(plan, clock)
    count = (samples * FPS + hz - 1) // hz
    gates = [0] + [nearest(start) for start, _ in spans[1:]] + [count]
    require(len(gates) == len(plan['shots']) + 1, 'Missing shot timing')
    for i, (start, end) in enumerate(zip(gates, gates[1:]), 1):
        require(end > start, f's{i:02d} has no frames. Regroup its narration.')
        if not args.no_whips:
            need = 3 * (int(i > 1) + int(i < len(plan['shots'])))
            require(end - start >= need, f's{i:02d} is too short for whips. Regroup it or use --no-whips.')
    estimated = sum(bool(w.get('estimated')) for w in records)
    print(f'{len(words)} words, {count} frames, {estimated} estimated starts, voice SHA-256 {digest}')
    return wav, digest, words, gates


def nearest(t):
    return math.floor(t * FPS + .5)


def ramp(v):
    x = max(0., min(v, 1.))
    return x * x * (3 - 2 * x)


@dataclass(frozen=True)
class View:
    zoom: float
    x: float
    y: float
    bx: int
    by: int

    @property
    def blurred(self):
        return bool(self.bx or self.by)

    def frame(self, image):
        if self == View(1., 0., 0., 0, 0):
            return image.copy()
        width, height = W + 2 * self.bx, H + 2 * self.by
        rect = (W / 2 + (self.x - width / 2) / self.zoom,
                H / 2 + (self.y - height / 2) / self.zoom,
                W / 2 + (self.x + width / 2) / self.zoom,
                H / 2 + (self.y + height / 2) / self.zoom)
        moved = image.resize((width, height), Image.Resampling.BICUBIC, box=rect)
        if not self.bx and not self.by:
            return moved
        # Integrate only along the moving axis. The extra pixels are real
        # source samples, so there is no border smear or synthetic padding.
        a = np.asarray(moved)
        radius = self.bx or self.by
        axis = 1 if self.bx else 0
        if axis:
            a = a.swapaxes(0, 1)
        n = 2 * radius + 1
        accum = np.empty((len(a) + 1, *a.shape[1:]), dtype=np.uint32)
        accum[0] = 0
        np.cumsum(a, axis=0, dtype=np.uint32, out=accum[1:])
        pixels = accum[n:] - accum[:-n]
        pixels += radius
        pixels //= n
        if axis:
            pixels = pixels.swapaxes(0, 1)
        return Image.fromarray(np.ascontiguousarray(pixels, dtype=np.uint8))

    def protect(self, box):
        x0, y0, x1, y1 = box
        x = lambda v: ((v - .5) * self.zoom + .5) * W - self.x
        y = lambda v: ((v - .5) * self.zoom + .5) * H - self.y
        return (x(x0) - self.bx - 18, y(y0) - self.by - 18,
                x(x1) + self.bx + 18, y(y1) + self.by + 18)


def view(index, frame, length, total, move, args):
    u = frame / max(1, length - 1)
    k = .25 * u + .75 * ramp(u)
    z, x, y = 1., 0., 0.
    if move in ('push', 'pull'):
        z = 1.014 + .126 * (k if move == 'push' else 1 - k)
    elif move != 'still':
        dx, dy = {'drift-left': (-1, 0), 'drift-right': (1, 0),
                  'drift-up': (0, -1), 'drift-down': (0, 1)}[move]
        z = 1.116 + .023 * k
        x, y = dx * (2 * k - 1) * 55, dy * (2 * k - 1) * 91
    if length > 3.8 * FPS and not args.no_punch:
        offset = frame - length / 2
        z *= 1 + .132 * ramp((offset + 3) / 5) - .025 * ramp((offset - 2) / 9)
    bx = by = 0
    if not args.no_whips:
        entering = index > 0 and frame < 3
        leaving = index + 1 < total and length - 1 - frame < 3
        if entering or leaving:
            cut = index if entering else index + 1
            j = frame if entering else length - 1 - frame
            sign = (-1 if entering else 1) * (1 if cut % 2 else -1)
            if cut % 3:
                x += sign * (73, 34, 9)[j]
                bx = (29, 15, 5)[j]
            else:
                y += sign * (129, 59, 16)[j]
                by = (48, 25, 8)[j]
    if x or y or bx or by:
        z = max(z, 1 + 2 * (abs(x) + bx + 2) / W, 1 + 2 * (abs(y) + by + 2) / H)
    return View(z, x, y, bx, by)


def typeface(path):
    if path:
        require(path.is_file(), f'Cannot find font {path}')
    options = [str(path)] if path else [
        'segoeuib.ttf', 'arialbd.ttf', 'DejaVuSans-Bold.ttf',
        'LiberationSans-Bold.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf']
    for name in options:
        try:
            return {size: ImageFont.truetype(name, size) for size in (86, 80, 72, 64, 56)}
        except OSError:
            continue
    raise ValueError('Specify a readable local bold typeface with --font FILE.ttf')


def clear_runs(motion, start, end):
    """Half-open runs with no directional shutter blur."""
    runs = []
    pos = start
    while pos < end:
        if motion[pos].blurred:
            pos += 1
            continue
        first = pos
        while pos < end and not motion[pos].blurred:
            pos += 1
        runs.append((first, pos))
    return runs


def groups(words, gates, motion):
    # Work backwards so an awkward article or brief transition can borrow
    # a word from its neighbour. Never throw away a group to hide a whip.
    n = len(words)
    costs = [math.inf] * n + [0.]
    following = [None] * n
    starts = [nearest(w['s']) for w in words] + [gates[-1]]
    cuts = set(gates[1:-1])
    for a in range(n - 2, -1, -1):
        for b in range(a + 2, min(n, a + 5) + 1):
            last = words[b - 1]
            if token(last['w']) in STOP or starts[a] >= starts[b]:
                continue
            end = min(starts[b], max(starts[a] + 1, nearest(last['e'] + .18)))
            clear = clear_runs(motion, starts[a], end)
            # Do not advertise one or two stranded frames as readable text.
            clear = [(left, right) for left, right in clear if right - left >= 6]
            if not clear:
                continue
            longest = max(right - left for left, right in clear)
            phrase = words[a:b]
            span = last['e'] - phrase[0]['s']
            length = sum(len(w['w']) for w in phrase) + b - a - 1
            crossed = sum(starts[k] in cuts for k in range(a + 1, b))
            split = sum(bool(re.search(r'[.!?,]["”\x27]?$', w['w'])) for w in phrase[:-1])
            gap = max(words[k + 1]['s'] - words[k]['e'] for k in range(a, b - 1))
            cost = (costs[b] + .23 * (b - a - 3) ** 2 + 1.5 * (span - .94) ** 2 +
                    .025 * max(0, length - 18) ** 2 + 2.4 * crossed + 1.6 * split +
                    .06 * max(0, 12 - longest) ** 2 + 4 * max(0, gap - .16))
            if cost < costs[a]:
                costs[a], following[a] = cost, (b, tuple(clear))
    require(following[0], 'Cannot fit every word in clear 2 to 5 word captions. '
            'Check final articles, regroup brief shots or try --no-whips.')
    a = 0
    while a < n:
        b, clear = following[a]
        yield clear, tuple(w['w'] for w in words[a:b])
        a = b


def with_shadow(ink):
    shadow = Image.new('RGBA', ink.size)
    shadow.paste((0, 0, 0, 215), (0, 6, ink.width, ink.height + 6),
                 ink.getchannel('A').filter(ImageFilter.GaussianBlur(6)))
    return Image.alpha_composite(shadow, ink)


@dataclass(frozen=True)
class Cue:
    start: int
    end: int
    left: int
    top: int
    width: int
    height: int
    size: int
    lines: tuple
    clear: tuple

    def draw(self, fonts):
        font = fonts[self.size]
        ink = Image.new('RGBA', (self.width, self.height))
        pen = ImageDraw.Draw(ink)
        y = 24
        for line in self.lines:
            l, t, r, b = font.getbbox(line, stroke_width=3)
            x = (self.width - r + l) // 2
            pen.text((x - l, y - t), line, font=font, fill='white',
                     stroke_width=3, stroke_fill=(16, 20, 27, 214))
            y += b - t + 10
        return with_shadow(ink)


def layouts(phrase, fonts):
    variants = [(' '.join(phrase),)]
    variants.extend((' '.join(phrase[:i]), ' '.join(phrase[i:]))
                    for i in range(1, len(phrase)) if token(phrase[i - 1]) not in STOP)
    choices = []
    for size, face in fonts.items():
        for lines in variants:
            boxes = [face.getbbox(line, stroke_width=3) for line in lines]
            widths = [r - l for l, t, r, b in boxes]
            width = max(widths) + 48
            height = sum(b - t + 10 for l, t, r, b in boxes) + 44
            if width <= W - 82:
                score = 86 - size + 12 * (len(lines) - 1) + .019 * (max(widths) - min(widths))
                choices.append((score, width, height, size, lines))
    return sorted(choices)


def nearest_slot(x, w, h, blocks, preferred, low, high):
    """Nearest integer top edge outside all rectangles crossed at this x."""
    if low > high:
        return None
    blocked = sorted((math.floor(t - h) + 1, math.ceil(b) - 1)
                     for l, t, r, b in blocks if x < r and x + w > l)
    candidates = []
    pos = low
    for a, b in blocked:
        if b < pos:
            continue
        if a > high:
            break
        if a > pos:
            candidates.append(max(pos, min(preferred, a - 1)))
        pos = max(pos, b + 1)
        if pos > high:
            break
    if pos <= high:
        candidates.append(max(pos, min(preferred, high)))
    return min(candidates, key=lambda top: (abs(top - preferred), top), default=None)


def caption(clear, phrase, blocked, fonts):
    start, end = clear[0][0], clear[-1][1]
    choices = layouts(phrase, fonts)
    require(choices, f'Caption too wide. Shorten a long word in {" ".join(phrase)!r}.')
    guards = {box for a, b in clear for boxes in blocked[a:b] for box in boxes}
    best, cost = None, (math.inf, math.inf)
    for penalty, w, h, size, lines in choices:
        x = (W - w) // 2
        h += h % 2
        preferred = round(H * .69) - h // 2
        y = nearest_slot(x, w, h, guards, preferred, H // 2 - h // 2, math.floor(.86 * H) - h)
        if y is None:
            continue
        # A smaller centred layout always beats a displaced one. The list
        # already prefers the most legible font and line break at each height.
        cue = Cue(start, end, x, y, w, h, size, lines, clear)
        if y == preferred:
            return cue
        score = (abs(y - preferred), penalty)
        if score < cost:
            best, cost = cue, score
    require(best, f'No safe lower-middle caption at {start / FPS:.2f}s. '
            'Check avoid boxes or reframe the shot to leave caption space.')
    return best


def avoid_boxes(shot, label):
    result = []
    for key in ('avoid', 'faces'):
        boxes = shot.get(key, [])
        require(isinstance(boxes, list), f'{label}.{key} needs a list of boxes')
        for box in boxes:
            require(isinstance(box, list) and len(box) == 4 and
                    all(type(c) in (float, int) and math.isfinite(c) for c in box) and
                    0 <= box[0] < box[2] <= 1 and 0 <= box[1] < box[3] <= 1,
                    f'{label}.{key} needs normalized [[left,top,right,bottom], ...]')
            result.append(tuple(box))
    return list(dict.fromkeys(result))


def number(value, name):
    require(type(value) in (int, float) and math.isfinite(value), f'{name} needs a finite number')
    require(abs(value) < 10**15, f'{name} needs a smaller number for a phone-sized overlay')
    return Decimal(str(value))


def counter_values(overlay, tag, length, first, last, words, origin):
    require(isinstance(overlay, dict) and overlay.get('type') == 'counter',
            f'{tag} needs type counter')
    start = number(overlay.get('from'), tag + '.from')
    end = number(overlay.get('to'), tag + '.to')
    digits = max(0, -start.as_tuple().exponent, -end.as_tuple().exponent)
    require(digits <= 3, f'{tag} supports up to three decimal places. Change the unit to reduce decimal places.')
    at = overlay.get('at', [.2, .8])
    require(isinstance(at, list) and len(at) == 2, f'{tag}.at needs [start, end]')
    a, b = [number(v, tag + '.at') for v in at]
    require(0 <= a < b <= 1, f'{tag}.at must increase within [0, 1]')
    right = min(last, max(first, round(b * (length - 1))))
    if 'word' in overlay:
        word = overlay['word']
        require(isinstance(word, str) and len(word.split()) == 1 and token(word.strip()),
                f'{tag}.word needs one spoken word')
        matches = [w for w in words if token(w['w']) == token(word.strip())]
        require(matches, f'{tag}: {word!r} is missing. Pick a spoken word from this shot.')
        right = nearest(matches[0]['s']) - origin
        if len(matches) > 1:
            print(f'{tag} uses the first of {len(matches)} matches for {word!r} at frame {origin + right}.')
        require(0 <= right < length, f'{tag}: {word!r} rounds outside this shot. '
                'Regroup the shot or choose another word.')
        require(first <= right <= last, f'{tag}: {word!r} falls in a whip. '
                'Use --cuts hard or choose a word on a clear frame.')
    # The landing has priority when a short interval only leaves one frame.
    left = max(first, min(round(a * (length - 1)), right - 1))
    label, unit = overlay.get('label', ''), overlay.get('unit', '')
    require(all(isinstance(v, str) and (not v or v.isprintable()) for v in (label, unit)),
            f'{tag} needs single-line label and unit strings')
    unit = unit.strip()
    suffix = unit if not unit or unit.startswith(('%', '°', '‰', '℃', '℉')) else ' ' + unit
    step = Decimal(1).scaleb(-digits)
    values = []
    for frame in range(length):
        if frame >= right:
            value = end
        elif frame <= left:
            value = start
        else:
            value = start + (end - start) * (frame - left) / (right - left)
            value = value.quantize(step, rounding=ROUND_HALF_UP)
            # Do not let rounding show the final digit before the spoken cue.
            if value == end and start != end:
                value = end - step if start < end else end + step
        values.append(f'{value if value else abs(value):,.{digits}f}' + suffix)
    return values, label.strip(), left, right


@dataclass(frozen=True)
class Counter:
    values: list
    label: str
    font: object
    small: object
    left: int
    top: int
    width: int
    height: int
    baseline: int
    label_y: int
    begin: int
    finish: int
    shot: int
    origin: int
    word: str | None
    clear: tuple
    hold_frames: int

    def draw(self, j):
        image = Image.new('RGBA', (self.width, self.height))
        pen = ImageDraw.Draw(image)
        for text, face, y in ((self.values[j], self.font, self.baseline),
                              (self.label, self.small, self.label_y)):
            if not text:
                continue
            l, _, r, _ = face.getbbox(text, stroke_width=3)
            x = (self.width - r + l) // 2 - l
            pen.text((x, y), text, font=face, fill='white',
                     stroke_width=3, stroke_fill=(16, 20, 27, 214))
        return with_shadow(image)


def top_slot(w, h, blocks, stacked):
    left, top, right, bottom = 54, 92, W - 54 - w, H // 3 - h
    if left > right or top > bottom:
        return None
    cx, cy = (W - w) // 2, top if stacked else round(.205 * H - h / 2)
    xs = {left, cx, right}
    for l, _, r, _ in blocks:
        xs.update((math.floor(l - w), math.ceil(r)))
    options = []
    for x in sorted(xs, key=lambda x: (abs(x - cx), x)):
        if left <= x <= right:
            y = nearest_slot(x, w, h, blocks, cy, top, bottom)
            if y is not None:
                if (x, y) == (cx, cy):
                    return x, y
                options.append((x, y))
    return min(options, key=lambda p: (abs(p[0]-cx) + abs(p[1]-cy), p[1], p[0]), default=None)


def plan_counters(shots, gates, words, motion, blocked, fonts):
    """Reserve each counter against every clear frame, including a carry across cuts."""
    result = []
    cursor = 0
    for i, shot in enumerate(shots):
        tag = f's{i + 1:02d}'
        count = len(shot['say'].split())
        spoken = words[cursor:cursor + count]
        cursor += count
        overlays = shot.get('overlays', [])
        require(isinstance(overlays, list), f'{tag}.overlays must be a list')
        if not overlays:
            continue
        origin, stop = gates[i:i + 2]
        clear = [j for j in range(origin, stop) if not motion[j].blurred]
        require(clear, f'{tag} has no clear frames for a counter. Use --cuts hard or lengthen the shot.')
        for ix, overlay in enumerate(overlays):
            name = f'{tag}.overlays[{ix}]'
            values, label, left, right = counter_values(
                overlay, name, stop - origin, clear[0] - origin, clear[-1] - origin, spoken, origin)
            word = overlay.get('word')
            landing = origin + right
            visible = clear.copy()
            held = sum(frame >= landing for frame in visible)
            if word is not None:
                minimum = math.ceil(.8 * FPS)
                frame = stop
                while held < minimum and frame < len(motion):
                    if not motion[frame].blurred:
                        visible.append(frame)
                        held += 1
                    frame += 1
                require(held >= minimum, f'{name} needs {minimum} clear frames from {word!r}. '
                        'Choose an earlier word, use --cuts hard or leave a longer recording tail.')
            runs = tuple(clear_runs(motion, origin, visible[-1] + 1))
            guards = {box for j in visible for box in blocked[j] if box[1] < H // 3 and box[3] > 92}
            for size in (158, 144, 130, 116, 100, 88):
                font = fonts[86].font_variant(size=size)
                small = font.font_variant(size=max(42, round(size * .38)))
                l, t, r, b = small.getbbox(label, stroke_width=3) if label else (0, 0, 0, 0)
                footer = b - t + 10 if label else 0
                bounds = [font.getbbox(v, stroke_width=3) for v in set(values)]
                rise = min(box[1] for box in bounds)
                drop = max(box[3] for box in bounds)
                width = max(r - l, max(box[2] - box[0] for box in bounds)) + 48
                height = footer + drop - rise + 54
                position = top_slot(width, height, guards, len(overlays) > 1)
                if position is None:
                    continue
                x, y = position
                counter = Counter(values, label, font, small, x, y, width, height,
                                  24 - rise, 34 + drop - rise - t, origin + left, landing,
                                  i + 1, origin, word, runs, held)
                result.append(counter)
                guard = (x - 12, y - 12, x + width + 12, y + height + 12)
                for j in visible:
                    blocked[j].append(guard)
                break
            else:
                raise ValueError(f'{name} cannot fit the upper third through frame {visible[-1]}. '
                                 'Shorten the label, move other counters or clear the marked area.')
    return result


def still(path):
    with Image.open(path) as src:
        require(src.format == 'PNG' and getattr(src, 'n_frames', 1) == 1,
                f'Use one ordinary PNG for {path.name}')
        require(src.size == (W, H), f'{path.name} must be {W}x{H} pixels')
        picture = ImageOps.exif_transpose(src).convert('RGBA')
        require(picture.size == (W, H) and picture.getchannel('A').getextrema()[0] == 255,
                f'Flatten transparency and orientation in {path.name}')
        return picture.convert('RGB')


def reader(path, probe, first=0, stop=None):
    # Probe every original frame. Trim by that same decoded frame number before
    # scaling so the pipe carries only the frames the edit can actually use.
    if probe:
        filters = 'showinfo'
    else:
        filters = (f'trim=start_frame={first}:end_frame={stop},setpts=PTS-STARTPTS,'
                   f'scale={W}:{H}:flags=lanczos,format=rgb24')
    return [imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-nostdin', '-nostats',
            '-loglevel', 'info' if probe else 'error', '-xerror',
            '-protocol_whitelist', 'file,pipe', '-f', 'mov', '-i', str(path),
            '-map', '0:v:0', '-an', '-sn', '-dn', '-vf', filters, '-threads', '1',
            '-fps_mode', 'passthrough', '-f', 'null' if probe else 'rawvideo', 'pipe:1']


def clip_clock(path):
    """Native presentation times relative to the first image, plus the exclusive end."""
    shape, tick, rate, duration = None, None, None, None
    stamps, last = [], deque(maxlen=4)
    config = re.compile(r'config in time_base:\s*(\d+)/(\d+),\s*frame_rate:\s*(\d+)/(\d+)')
    frame = re.compile(r'\bn:\s*(\d+)\s+pts:\s*(-?\d+)\s+.*?\bsar:\s*(\d+)/(\d+)\s+s:(\d+)x(\d+)')
    with subprocess.Popen(reader(path, True), stdout=subprocess.PIPE,
                          stderr=subprocess.STDOUT, text=True, errors='replace',
                          creationflags=QUIET) as proc:
        try:
            for line in proc.stdout:
                last.append(line.strip())
                if 'showinfo' not in line:
                    continue
                header = config.search(line)
                if header:
                    n, d, num, den = map(int, header.groups())
                    require(n and d and tick is None, f'Invalid or changing time base in {path.name}')
                    tick = Fraction(n, d)
                    rate = Fraction(num, den) if num and den else None
                    continue
                if not re.search(r'\bn:\s*\d+', line):
                    continue
                match = frame.search(line)
                require(match and tick, f'Cannot read native timestamps in {path.name}. Check its MP4 timing.')
                number, pts, a, b, w, h = map(int, match.groups())
                require(number == len(stamps) and (a == 0 or a == b) and w * H == h * W
                        and shape in (None, (w, h)),
                        f'Use one fixed 9:16 square-pixel video for {path.name}')
                require(not stamps or pts > stamps[-1], f'Frames need increasing timestamps in {path.name}')
                shape = (w, h)
                stamps.append(pts)
                span = re.search(r'\bduration:\s*(\d+)', line)
                duration = int(span[1]) if span else None
            require(proc.wait() == 0 and stamps, f'Cannot decode {path.name}. ' + ' '.join(last))
        finally:
            if proc.poll() is None:
                proc.terminate()
    times = [(pts - stamps[0]) * tick for pts in stamps]
    # Older FFmpeg versions omit duration on showinfo lines.
    if duration:
        tail = duration * tick
    elif len(times) >= 2:
        tail = times[-1] - times[-2]
    else:
        require(rate, f'Cannot determine the duration of the single frame in {path.name}')
        tail = 1 / rate
    times.append(times[-1] + tail)
    return times, rate or len(stamps) / times[-1]


def clip_size(path):
    """Return a decoded frame count for the living stills encoder."""
    times, _ = clip_clock(path)
    return len(times) - 1


def living_camera(root, path, count):
    """Match only the generated clip. A replacement keeps its own framing rules."""
    record = local(local(local(root, 'build'), 'alive'), path.stem + '.json')
    if not record.is_file():
        return None
    data = read(record)
    require(isinstance(data, dict), f'Invalid clip record for {path.name}')
    if data.get('sha256') != fingerprint(path):
        return None
    require(data.get('frames') == count, f'Frame count changed for {path.name}. Rebuild its living still.')
    matrices = np.asarray(data.get('camera'), dtype=np.float64)
    require(matrices.shape == (count, 2, 3) and np.isfinite(matrices).all(),
            f'Invalid camera data for {path.name}. Rebuild its living still.')
    return matrices


def through_camera(matrix, boxes):
    """Project all four corners, including the slight handheld rotation."""
    result = []
    for left, top, right, bottom in boxes:
        corners = np.array([(x * W, y * H, 1.) for x in (left, right) for y in (top, bottom)])
        points = corners @ matrix.T
        lo = points.min(axis=0)
        hi = points.max(axis=0)
        result.append((lo[0] / W, lo[1] / H, hi[0] / W, hi[1] / H))
    return result


@dataclass(frozen=True)
class Source:
    path: Path
    frames: int = 0
    indices: tuple = ()
    report: dict | None = None

    def images(self, length):
        if not self.frames:
            with still(self.path) as picture:
                for _ in range(length):
                    yield picture
            return
        require(len(self.indices) == length, f'Frame selection changed for {self.path.name}')
        first, stop = self.indices[0], self.indices[-1] + 1
        size = W * H * 3
        with subprocess.Popen(reader(self.path, False, first, stop), stdout=subprocess.PIPE,
                              creationflags=QUIET) as proc:
            try:
                current = first - 1
                for target in self.indices:
                    if target != current:
                        require(target == current + 1, f'Missing frame in selection for {self.path.name}')
                        data = proc.stdout.read(size)
                        require(len(data) == size, f'Truncated clip {self.path.name}')
                        picture = Image.frombytes('RGB', (W, H), data)
                        current += 1
                    yield picture
                # Always drain stdout before wait. Never leave FFmpeg blocked
                # on a write if its native frame count changed between passes.
                remaining = 0
                while chunk := proc.stdout.read(1024 * 1024):
                    remaining += len(chunk)
                require(proc.wait() == 0 and not remaining and current + 1 == stop,
                        f'Unexpected frame count or decoding error in {self.path.name}')
            finally:
                if proc.poll() is None:
                    proc.terminate()


def select_clip(path, shot_number, length, requested):
    times, rate = clip_clock(path)
    count, duration = len(times) - 1, times[-1]
    if requested is None:
        requested = 1.0 if duration >= 1 + Fraction(length, FPS) else 0.0
    target = Fraction(str(requested))
    # First native timestamp at or after the request, even for variable-rate
    # clips. Allow one millionth of a frame for exact boundaries.
    candidate = bisect_left(times, target - Fraction(1, 1000000) / rate, 0, count)
    first = min(candidate, max(0, count - length))
    if count > length:
        mode = 'window'
        indices = tuple(range(first, first + length))
    elif count == length:
        mode = 'one-to-one'
        indices = tuple(range(count))
    else:
        mode = 'stretch'
        # Preserve both endpoints. Only shorter clips repeat frames.
        indices = tuple(round(j * (count - 1) / (length - 1)) for j in range(length))
    end = indices[-1] + 1
    start_s, end_s, total_s = float(times[first]), float(times[end]), float(duration)
    if candidate != first or (count <= length and target):
        print(f'{path.name}  clip_start moved back from {requested:g} to {start_s:.3f} s to fit')
    elif times[first] != target:
        print(f'{path.name}  clip_start {requested:g} s selects native frame {first} at {start_s:.3f} s')
    if mode == 'stretch':
        print(f'{path.name}  stretch {count} frames to {length} frames ({total_s:.2f} s source)')
    else:
        print(f'{path.name}  {mode} {start_s:.2f}-{end_s:.2f} s of {total_s:.2f} s '
              f'({length} of {count} frames)')
    record = dict(shot=shot_number, file=path.name, mode=mode, source_fps=float(rate),
                  source_frames=count, output_frames=length, start_frame=first, end_frame=end,
                  requested_start=requested, start_seconds=start_s, end_seconds=end_s,
                  duration_seconds=total_s)
    return Source(path, count, indices, record)


def prepare(root, plan, args, gates, fonts, words):
    sources, motion, blocked = [], [], []
    shots = plan['shots']
    for i, shot in enumerate(shots):
        tag = f's{i + 1:02d}'
        length = gates[i + 1] - gates[i]
        boxes = avoid_boxes(shot, tag)
        path = local(local(root, 'shots'), tag + '.png')
        if not args.stills_only:
            clip = local(local(root, 'clips'), tag + '.mp4')
            if clip.exists():
                path = clip
        require(path.is_file(), f'Missing {path}')
        is_clip = path.suffix == '.mp4'
        requested = seconds(shot['clip_start'], f'{tag}.clip_start') if 'clip_start' in shot else None
        if is_clip:
            source = select_clip(path, i + 1, length, requested)
            camera = living_camera(root, path, source.frames)
        else:
            still(path).close()
            source, camera = Source(path), None
        sources.append(source)
        move = shot.get('move', 'still' if is_clip else ROTATION[i % len(ROTATION)])
        if camera is not None:
            move = 'still'  # The living still already has its base move.
        status = 'living still' if camera is not None else 'clip' if is_clip else 'still'
        print(f'{tag}  {status}  {length} output frames  {move}  {len(boxes)} protected areas')
        for j in range(length):
            m = view(i, j, length, len(shots), move, args)
            motion.append(m)
            projected = boxes
            if camera is not None and boxes:
                projected = through_camera(camera[source.indices[j]], boxes)
            blocked.append([m.protect(box) for box in projected])
    counters = plan_counters(shots, gates, words, motion, blocked, fonts)
    if not any(shot.get('avoid') or shot.get('faces') for shot in shots):
        print('No protected areas. Mark faces and important action with normalized avoid boxes.')
    return sources, motion, blocked, counters


@contextmanager
def encoder(movie, audio):
    command = [imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-nostdin', '-loglevel', 'error',
               '-xerror', '-n', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s:v', f'{W}x{H}',
               '-framerate', str(FPS), '-i', 'pipe:0', '-i', str(audio), '-map', '0:v:0',
               '-map', '1:a:0', '-map_metadata', '-1', '-vf',
               'scale=iw:ih:out_color_matrix=bt709,format=yuv420p',
               '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-colorspace', 'bt709',
               '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'copy',
               '-movflags', '+faststart', str(movie)]
    with subprocess.Popen(command, stdin=subprocess.PIPE, creationflags=QUIET) as proc:
        try:
            yield proc.stdin
            proc.stdin.close()
            require(proc.wait() == 0, 'Video encoding failed')
        finally:
            if proc.poll() is None:
                proc.terminate()


def compose(folder, sources, gates, motion, cues, fonts, counters):
    columns = min(5, len(sources))
    rows = (len(sources) + columns - 1) // columns
    require(rows <= 75, 'Split this plan into shorter edits for a readable contact sheet.')
    sheet = Image.new('RGB', (216 * columns, 416 * rows), '#10141b')
    pen, label = ImageDraw.Draw(sheet), fonts[56].font_variant(size=19)
    # Each entry maps an output frame to a measured tile. A carried tile
    # always uses the source counter's final value, even after a hard cut.
    schedule = [[] for _ in motion]
    for k, counter in enumerate(counters):
        for a, b in counter.clear:
            for frame_no in range(a, b):
                j = min(frame_no - counter.origin, len(counter.values) - 1)
                schedule[frame_no].append((k, j))
    displayed = [0] * len(counters)
    cue_index = written = sampled = shown = 0
    tile = None
    with encoder(folder / 'short.mp4', folder / 'voice.m4a') as output:
        for i, source in enumerate(sources):
            start, end = gates[i:i + 2]
            length = end - start
            images = source.images(length)
            badges = {}
            try:
                for j, image in enumerate(images):
                    number = start + j
                    frame = motion[number].frame(image)
                    if i == 0 and j == round(.38 * (length - 1)):
                        frame.save(folder / 'cover.jpg', quality=96, subsampling=0)
                    for k, index in schedule[number]:
                        require(not motion[number].blurred, 'Counter scheduled during a whip')
                        counter = counters[k]
                        value = counter.values[index]
                        if k not in badges or value != badges[k][0]:
                            badges[k] = (value, counter.draw(index))
                        badge = badges[k][1]
                        frame.paste(badge, (counter.left, counter.top), badge)
                        if number >= counter.finish:
                            require(value == counter.values[-1], 'Counter failed to hold its final value')
                            displayed[k] += 1
                    if cue_index < len(cues):
                        cue = cues[cue_index]
                        if number == cue.start:
                            tile = cue.draw(fonts)
                        if any(a <= number < b for a, b in cue.clear):
                            require(not motion[number].blurred, 'Caption scheduled during a whip')
                            frame.paste(tile, (cue.left, cue.top), tile)
                            shown += 1
                        if number + 1 == cue.end:
                            tile = None
                            cue_index += 1
                    if j == length // 2:
                        x, y = 216 * (i % columns), 416 * (i // columns)
                        sheet.paste(frame.resize((216, 384), Image.Resampling.LANCZOS), (x, y))
                        pen.text((x + 10, y + 387), f's{i+1:02d}   {number / FPS:.2f}s',
                                 font=label, fill='white')
                        sampled += 1
                    require(number == written and output.write(frame.tobytes()) == W * H * 3,
                            f'Frame {number} was not accepted by FFmpeg')
                    written += 1
            finally:
                images.close()
    require(written == gates[-1] and sampled == len(sources) and cue_index == len(cues),
            'Incomplete video, contact sheet or caption track')
    require(shown == sum(b-a for cue in cues for a, b in cue.clear), 'Incomplete caption coverage')
    require(displayed == [c.hold_frames for c in counters], 'Incomplete counter hold')
    sheet.save(folder / 'sheet.jpg', quality=94, subsampling=0)


FX_DB = -21.
FX_SECONDS = 5
AUDIO_FORMATS = {'.wav': 'wav', '.flac': 'flac', '.mp3': 'mp3', '.aac': 'aac',
                 '.m4a': 'mov', '.ogg': 'ogg', '.opus': 'ogg'}


def stereo_blocks(path, limit):
    """Decode a local audio file at the master rate, in at most one-second blocks."""
    kind = AUDIO_FORMATS.get(path.suffix.lower())
    require(kind and path.is_file(), f'Use a local WAV, FLAC, MP3, AAC, M4A, Ogg or Opus file for {path}')
    cmd = [imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-nostdin', '-nostats',
           '-loglevel', 'error', '-xerror', '-protocol_whitelist', 'file,pipe',
           '-f', kind, '-i', str(path), '-map', '0:a:0', '-vn', '-sn', '-dn',
           '-af', f'aresample={RATE},atrim=end_sample={limit + 1}',
           '-ar', str(RATE), '-ac', '2', '-c:a', 'pcm_f32le', '-f', 'f32le', 'pipe:1']
    with subprocess.Popen(cmd, stdout=subprocess.PIPE, creationflags=QUIET) as proc:
        try:
            while True:
                data = proc.stdout.read(RATE * 8)
                if not data:
                    break
                require(len(data) % 8 == 0, f'Incomplete stereo samples in {path.name}')
                block = np.frombuffer(data, dtype='<f4').reshape(-1, 2)
                require(np.isfinite(block).all(), f'Non-finite samples in {path.name}')
                yield block
            require(proc.wait() == 0, f'Audio decoding failed for {path.name}')
        finally:
            if proc.poll() is None:
                proc.terminate()


def cut_mix(wav, fx, gates, dest):
    """Keep the peak at each cut while lending each tail at most half the gap."""
    require(len(gates) > 2, '--fx needs at least two shots. Omit it for a single shot.')
    chunks = list(stereo_blocks(fx, RATE * FX_SECONDS))
    require(chunks, 'The supplied effect is empty')
    sound = np.concatenate(chunks)
    require(len(sound) <= RATE * FX_SECONDS, f'Supply one whoosh up to {FX_SECONDS} seconds long')
    peak = int(np.argmax(np.abs(sound))) // 2
    maximum = float(np.abs(sound[peak]).max())
    require(maximum > 1e-8, 'The supplied effect is silent')
    sound /= maximum
    sound *= 10 ** (FX_DB / 20)

    length = round(gates[-1] * RATE / FPS)
    frames, rate = wav_size(wav)
    expected = round(frames * RATE / rate)
    count, level = 0, 0.
    for block in stereo_blocks(wav, length):
        count += len(block)
        level = max(level, float(np.abs(block).max()))
    require(abs(count - expected) <= 1 and count <= length, 'Narration length changed on decode')
    require(level > 1e-8, 'Narration is silent')

    cuts = [round(frame * RATE / FPS) for frame in gates[1:-1]]
    borders = [0] + [(a + b) // 2 for a, b in zip(cuts, cuts[1:])] + [length]
    spans = []
    for i, cut in enumerate(cuts):
        start = max(borders[i], cut - peak)
        end = min(borders[i + 1], cut + len(sound) - peak)
        spans.append((start, cut, end))

    def mixed():
        yield from stereo_blocks(wav, length)
        if count < length:
            yield np.zeros((length - count, 2), dtype=np.float32)

    # Work in voice-peak units. Six dB of headroom keeps the intermediate
    # integer PCM clean even where both peaks coincide. Master once afterwards.
    fade = round(.008 * RATE)
    pos = 0
    with wave.open(str(dest), 'wb') as out:
        out.setparams((2, 4, RATE, length, 'NONE', 'not compressed'))
        for block in mixed():
            samples = block / level
            stop = pos + len(samples)
            for start, cut, end in spans:
                if end <= pos:
                    continue
                if start >= stop:
                    break
                a, b = max(pos, start), min(stop, end)
                index = np.arange(a, b)
                rise = (index - start) / max(1, min(fade, cut - start))
                fall = (end - 1 - index) / max(1, min(fade, end - 1 - cut))
                gain = np.minimum(1., np.minimum(rise, fall))
                gain[index == cut] = 1.
                gain = gain * gain * (3 - 2 * gain)
                samples[a-pos:b-pos] += sound[peak+a-cut:peak+b-cut] * gain[:, None]
            require(stop <= length and np.abs(samples).max() < 2, 'Unexpected audio level or length')
            out.writeframesraw(np.rint(samples * (2 ** 30)).astype('<i4').tobytes())
            pos = stop
    require(pos == length, 'Incomplete mixed audio')
    print(f'{len(cuts)} cut accents at {FX_DB:g} dB relative to the voice sample peak')
    return dict(file=fx.name, rate=RATE, effect_peak_sample=peak,
                cut_samples=cuts, relative_peak_db=FX_DB)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('project', type=Path, metavar='PROJECT')
    parser.add_argument('--words', type=Path, metavar='FILE', help='Local timed words JSON, with --wav')
    parser.add_argument('--wav', type=Path, metavar='FILE', help='Local narration WAV, with --words')
    parser.add_argument('--fx', type=Path, metavar='FILE', help='Mix one local whoosh at internal cuts')
    parser.add_argument('--font', type=Path, metavar='FILE', help='Local bold caption font')
    parser.add_argument('--stills-only', action='store_true', help='Ignore every clips/sNN.mp4')
    parser.add_argument('--cuts', choices=('hard',), help='Use hard cuts without whip blur')
    parser.add_argument('--no-whips', action='store_true', help='Use clean hard cuts')
    parser.add_argument('--no-punch', action='store_true', help='Skip the midpoint punch on long shots')
    args = parser.parse_args()
    args.no_whips = args.no_whips or args.cuts == 'hard'
    if (args.words is None) != (args.wav is None):
        parser.error('Provide --words FILE and --wav FILE together.')
    for path in (args.words, args.wav, args.font, args.fx):
        if path is not None:
            require(not str(path).startswith(('//', '\\\\')), 'Use local files.')
    root = project_dir(args.project)
    plan = load_plan(root, require_script=args.words is None)
    wav, digest, words, gates = timeline(root, plan, args)
    fonts = typeface(args.font)
    sources, motion, blocked, counters = prepare(root, plan, args, gates, fonts, words)
    cues = [caption(clear, text, blocked, fonts) for clear, text in groups(words, gates, motion)]
    visible = [word for cue in cues for line in cue.lines for word in line.split()]
    require(visible == [w['w'] for w in words], 'Caption order differs from the recording')
    print(f'{len(cues)} captions. Frame boundaries: {gates}')
    build, out = output_dir(root, 'build'), output_dir(root, 'out')
    names = ('cover.jpg', 'sheet.jpg', 'short.mp4')
    for name in names:
        require(not local(out, name).is_dir(), f'Output path is a directory: {name}')
    folder = Path(tempfile.mkdtemp(prefix='edit-', dir=build))
    print(f'Working files in {folder}')
    audio, extra = wav, {}
    if args.fx is not None:
        fx = args.fx.expanduser().resolve()
        require(fx != wav, 'Supply a separate local effect with --fx')
        audio = folder / 'mix.wav'
        extra['fx'] = cut_mix(wav, fx, gates, audio)
    master(audio, folder / 'voice.m4a', gates[-1])
    require(fingerprint(wav) == digest, 'Narration changed during mastering')
    compose(folder, sources, gates, motion, cues, fonts, counters)
    _, levels = measure(folder / 'short.mp4')
    require(passed(levels), 'Final audio failed the decoded level check. ' + report(levels))
    write(folder / 'edit.json', dict(
        fps=FPS, frames=gates[-1], boundaries=gates, wav_sha256=digest, levels=levels,
        media=[source.path.name for source in sources],
        clips=[source.report for source in sources if source.report is not None],
        counters=[dict(shot=c.shot, start=c.begin, end_inclusive=c.finish,
                       first=c.values[0], last=c.values[-1], label=c.label, word=c.word,
                       hold_frames=c.hold_frames, last_visible=c.clear[-1][1] - 1, clear=c.clear,
                       box=[c.left, c.top, c.width, c.height]) for c in counters],
        captions=[dict(start=c.start, end=c.end, clear=c.clear, text=' '.join(c.lines),
                       position=[c.left, c.top], size=c.size) for c in cues], **extra))
    for name in names:
        (folder / name).replace(out / name)
    print(f'{out / "short.mp4"}  {gates[-1] / FPS:.3f}s  {report(levels)}')
    print(f'Cover and sheet saved in {out}')


if __name__ == '__main__':
    try:
        main()
    except (ValueError, KeyError, TypeError, OSError, RuntimeError, OverflowError,
            struct.error, subprocess.SubprocessError) as error:
        raise SystemExit(f'Edit error: {error}') from None
