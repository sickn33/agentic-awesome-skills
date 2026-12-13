"""Record the story in Kokoro. Keep every time on the final 24 kHz sample clock."""
import argparse
import difflib
import hashlib
from pathlib import Path
import re
import subprocess

import imageio_ffmpeg
import numpy as np
import soundfile as sf
from common import CACHE, digest, project, read, write

SR = 24000
BLOCK = SR // 200                   # Five milliseconds.
MAX_GAP = round(.45 * SR)
TAIL = round(.60 * SR)


def prepare(audio, rate):
    """Keep the original voice. Shorten only the interior of long, quiet runs."""
    x = np.asarray(audio, dtype=np.float32).reshape(-1)
    if rate != SR:
        x = resample(x, rate, SR)
    if len(x) < SR // 10 or not np.isfinite(x).all():
        raise SystemExit('Kokoro returned a short or invalid recording')
    frames = np.pad(x, (0, -len(x) % BLOCK)).reshape(-1, BLOCK)
    active = np.flatnonzero(np.mean(frames**2, axis=1) >= .0015**2)
    if not len(active):
        raise SystemExit('Kokoro returned silence')
    # Protect quiet consonants. Count these margins inside each gap and the tail.
    head = min(SR // 100, int(active[0]) * BLOCK)
    last = min(len(x), int(active[-1] + 1) * BLOCK)
    foot = min(SR // 50, len(x) - last)
    cursor = int(active[0]) * BLOCK - head
    parts = []
    for j in np.flatnonzero((np.diff(active) - 1) * BLOCK > MAX_GAP):
        left = int(active[j] + 1) * BLOCK + MAX_GAP // 2
        right = int(active[j + 1]) * BLOCK - MAX_GAP // 2
        parts.append(x[cursor:left].copy())
        cursor = right
    parts.append(x[cursor:last + foot].copy())
    # Fade only in the quiet margins to prevent splice clicks.
    for part in parts:
        n = min(len(part) // 2, SR // 500)
        if n:
            fade = np.linspace(0, 1, n)
            part[:n] *= fade
            part[-n:] *= fade[::-1]
    return np.concatenate(parts), head, foot


def resample(x, source, target):
    return np.interp(np.arange(round(len(x)*target/source)) * source/target,
                     np.arange(len(x)), x).astype(np.float32)


def set_pace(lines, clips, gaps):
    """For long default reads, gently adjust tempo before measuring the words."""
    count = sum(len(line.split()) for line in lines)
    speech = sum(len(x) - lead - trail for x, lead, trail in clips)
    length = speech + sum(gaps)
    if count < 35 or 170 <= count * 60 * SR / length <= 185:
        return clips
    budget = count * 60 * SR / 182 - sum(gaps)
    if budget <= 0:
        return clips
    tempo = max(.90, min(1.10, speech / budget))
    print(f'Adjusting pace before word timing (atempo {tempo:.4f})')
    cmd = [imageio_ffmpeg.get_ffmpeg_exe(), '-v', 'error', '-f', 'f32le',
           '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-af', f'atempo={tempo:.6f}',
           '-f', 'f32le', 'pipe:1']
    timed = []
    for x, _, _ in clips:
        # Keep the last consonant away from the end of the tempo filter window.
        raw = np.pad(x, (0, SR // 8)).astype('<f4').tobytes()
        data = subprocess.run(cmd, input=raw, stdout=subprocess.PIPE, check=True).stdout
        timed.append(prepare(np.frombuffer(data, dtype='<f4'), SR))
    return timed


def timer():
    try:
        from faster_whisper import WhisperModel
        return WhisperModel('tiny.en', device='cpu', compute_type='int8',
                            download_root=str(CACHE), local_files_only=True)
    except (ImportError, OSError, RuntimeError, ValueError):
        print('Local tiny.en unavailable. All word times will be marked estimated.')
        return None


def norm(w):
    return re.sub('[^a-z0-9]', '', w.lower()).replace('colour', 'color')


def stamps(model, x, line, offset, end):
    """Match within a row only. Never let recognition rewrite the script."""
    words = line.split()
    heard = []
    if model is not None:
        segments, _ = model.transcribe(resample(x, SR, 16000), language='en',
                                       word_timestamps=True, beam_size=3,
                                       condition_on_previous_text=False)
        heard = [w for s in segments for w in (s.words or []) if norm(w.word)]
    matcher = difflib.SequenceMatcher(None, list(map(norm, words)),
                                      [norm(w.word) for w in heard], autojunk=False)
    anchors = {0: 0, len(words): end}
    ends = {}
    prev = 0
    for block in matcher.get_matching_blocks():
        for j in range(block.size):
            i, w = block.a + j, heard[block.b + j]
            at = round(w.start * SR) if i else 0
            if i and not prev < at < end:
                continue
            anchors[i], ends[i], prev = at, round(w.end * SR), at
    scale = np.cumsum([0] + [len(w) + 1 for w in words])
    keys = sorted(anchors)
    starts = np.rint(np.interp(scale, scale[keys], [anchors[k] for k in keys])).astype(int)
    row = []
    for i, w in enumerate(words):
        start, stop = int(starts[i]), int(starts[i + 1])
        if start >= stop:
            raise SystemExit('Invalid word duration. Check the narration line ' + line)
        # Trust audio boundaries over early recognition ends, especially the last word.
        e = ends.get(i, stop)
        if e <= start or i == len(words)-1:
            e = stop
        if stop - e > MAX_GAP:
            # Recognition can leave voiced samples unassigned. Use the actual
            # end of activity in this interval when that happens.
            voiced = np.flatnonzero(np.abs(x[start:stop]) >= .0015)
            if len(voiced):
                e = max(e, start + int(voiced[-1]) + 1)
        row.append({'w': w, 's': (offset + start)/SR, 'e': (offset + min(stop, e))/SR,
                    'estimated': i not in ends})
    return row


def record(lines, args, dest):
    from kokoro_onnx import Kokoro
    engine = Kokoro(str(CACHE/'kokoro-v1.0.onnx'), str(CACHE/'voices-v1.0.bin'))
    clips = [prepare(*engine.create(line, voice=args.voice, speed=args.speed or .96,
                                    lang='en-gb' if args.voice.startswith('b') else 'en-us'))
             for line in lines]
    gaps = []
    for line in lines[:-1]:
        pause = .36 if line.endswith(('.', '!', '?')) else .085
        gaps.append(min(MAX_GAP, round(SR * (pause if args.gap is None else args.gap))))
    if args.speed is None and args.gap is None:
        clips = set_pace(lines, clips, gaps)
    model = timer()
    parts, rows, cursor = [], [], 0
    for i, (x, lead, trail) in enumerate(clips):
        end = len(x) - trail
        words = stamps(model, x, lines[i], cursor, end)
        if i < len(gaps):
            pad = max(0, gaps[i] - trail - clips[i+1][1])
        else:
            pad = TAIL - trail
        parts.extend((x, np.zeros(pad, dtype=np.float32)))
        start, cursor = cursor, cursor + len(x) + pad
        rows.append({'at': start/SR, 'end': cursor/SR, 'words': words})
    # Float WAV leaves headroom. The encoder masters the complete track by loudness.
    sf.write(str(dest), np.concatenate(parts), SR, subtype='FLOAT')
    return {'engine': 'Kokoro', 'voice': args.voice, 'speed': args.speed or .96,
            'shots': rows, 'duration': cursor/SR,
            'wav_sha256': hashlib.sha256(dest.read_bytes()).hexdigest()}


def reuse(folder, lines, dest):
    src = folder.resolve() / 'build'
    clock = read(src / 'words.json')
    data = (src / 'voice.wav').read_bytes()
    script = [' '.join(w['w'] for w in row['words']) for row in clock['shots']]
    if (clock.get('engine') != 'Kokoro' or script != [' '.join(line.split()) for line in lines]
            or clock.get('wav_sha256') != hashlib.sha256(data).hexdigest()):
        raise SystemExit('Reuse requires the same lines and an intact local Kokoro recording')
    if dest != src / 'voice.wav':
        dest.write_bytes(data)
    return clock


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory')
    parser.add_argument('--voice', help='Local Kokoro voice, default am_michael')
    parser.add_argument('--speed', type=float, help='Default 0.96. An explicit value disables automatic tempo adjustment')
    parser.add_argument('--gap', type=float, help='Fixed row gap in seconds, capped at 0.45')
    parser.add_argument('--reuse-from', type=Path, help='Reuse an earlier episode with identical spoken lines offline')
    args = parser.parse_args()
    if args.speed is not None and not .5 <= args.speed <= 1.8:
        parser.error('Choose speed 0.5 to 1.8')
    if args.gap is not None and not 0 <= args.gap <= 1:
        parser.error('Choose gap 0 to 1 second')
    if args.reuse_from and any(v is not None for v in (args.voice, args.speed, args.gap)):
        parser.error('Choose either --reuse-from or new recording options')
    args.voice = args.voice or 'am_michael'
    story, build = project(args.directory)
    lines = [row['voice'].strip() for row in story['shots']]
    wav = build / 'voice.wav'
    clock = reuse(args.reuse_from, lines, wav) if args.reuse_from else record(lines, args, wav)
    clock['story'] = digest(story)
    words = [w for row in clock['shots'] for w in row['words']]
    gaps = [b['s'] - a['e'] for a, b in zip(words, words[1:])]
    span = words[-1]['e']
    tail = clock['duration'] - span
    if max(gaps, default=0) > .4501 or abs(tail - .60) > 1/SR:
        raise SystemExit('Check silent gaps and tail before rendering')
    write(build / 'words.json', clock)
    (build / 'script.txt').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    estimated = [w['w'] for w in words if w['estimated']]
    if estimated:
        print('Review estimated starts:', ', '.join(estimated))
    print(f'{len(words)} words in {span:.3f}s, {60*len(words)/span:.1f} wpm, '
          f'{sum(g > .3001 for g in gaps)} pauses over 0.3s, '
          f'longest gap {max(gaps, default=0):.3f}s, tail {tail:.3f}s')


if __name__ == '__main__':
    main()
