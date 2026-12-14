"""Animate selected regions of finished stills and write silent clips timed to narration."""
import argparse
import json
import math
from pathlib import Path
import shutil
import struct
import subprocess
import tempfile
import uuid

import imageio_ffmpeg
import numpy as np
from PIL import Image

from edit import FPS, H, QUIET, W, clip_size, fingerprint, require, still, timeline
from prompts import MOVES, load_plan, local, output_dir, project_dir, read_object

BOXES = {'steam', 'smoke', 'clouds', 'water', 'churn', 'glow'}
FLOWS = {'lava', 'waves', 'spray'}


def numbers(value, size):
    return isinstance(value, list) and len(value) == size and all(
        type(n) in (float, int) and math.isfinite(n) for n in value)


def checked_spec(raw, shot, tag):
    require(isinstance(raw, dict), f'{tag}.alive must be an object')
    extra = set(raw) - BOXES - FLOWS - {'ash', 'move'}
    require(not extra, f'{tag}.alive has unknown fields {sorted(extra)}')
    require(type(raw.get('ash', False)) is bool, f'{tag}.alive.ash must be true or false')
    spec = dict(raw)
    spec.setdefault('move', shot.get('move', 'push'))
    require(spec['move'] in MOVES, f"{tag}.alive.move must be one of {', '.join(MOVES)}")
    for effect in sorted(BOXES | FLOWS):
        regions = spec.get(effect, [])
        require(isinstance(regions, list), f'{tag}.alive.{effect} must be a list')
        for index, region in enumerate(regions):
            name = f'{tag}.alive.{effect}[{index}]'
            box = region
            if effect in FLOWS:
                require(isinstance(region, dict) and set(region) == {'box', 'flow'},
                        f'{name} needs a box and a flow')
                box, flow = region['box'], region['flow']
                require(numbers(flow, 2) and 0 < math.hypot(*flow) < math.inf,
                        f'{name}.flow needs a nonzero [dx, dy] pair')
                if effect != 'lava':
                    require(max(map(abs, flow)) <= 2, f'{name} needs flow components between -2 and 2')
            require(numbers(box, 4) and 0 <= box[0] < box[2] <= 1 and 0 <= box[1] < box[3] <= 1,
                    f'{name} needs [left, top, right, bottom] within 0 to 1')
            require(int(W * box[2]) > int(W * box[0]) and int(H * box[3]) > int(H * box[1]),
                    f'{name} is smaller than one pixel')
    return spec


def select(root, plan, args):
    shots = plan['shots']
    require(args.shot is None or 1 <= args.shot <= len(shots), f'Choose --shot 1 to {len(shots)}')
    chosen = [args.shot] if args.shot is not None else range(1, len(shots) + 1)
    fallback = {}
    if args.spec is not None or any('alive' not in shots[i - 1] for i in chosen):
        file = args.spec if args.spec is not None else local(root, 'spec.json')
        if args.spec is not None or file.exists():
            fallback = read_object(file)
            unknown = set(fallback) - {f's{i:02d}' for i in range(1, len(shots) + 1)}
            require(not unknown, f'{file.name} must use existing shot keys like s01. Check {sorted(unknown)}')
    jobs = []
    for i in chosen:
        tag = f's{i:02d}'
        shot = shots[i - 1]
        # An explicit empty object also disables the legacy entry for this shot.
        raw = shot.get('alive', fallback.get(tag, {}))
        if raw == {}:
            print(f'{tag} skipped. No motion regions marked.')
            continue
        spec = checked_spec(raw, shot, tag)
        path = local(local(root, 'shots'), tag + '.png')
        if not args.masks:
            clip = local(local(root, 'clips'), tag + '.mp4')
            require(not clip.is_dir(), f'Expected a file at {clip}')
            if clip.exists() and not args.replace:
                print(f'{tag} skipped. Clip exists. Use --shot {i} --replace to back it up and replace it.')
                continue
        require(path.is_file(), f'Missing {path}')
        jobs.append((i, tag, path, spec))
    return jobs


def preview(folder, tag, bgr):
    destination = local(folder, tag + '.png')
    temp = local(folder, uuid.uuid4().hex + '.png')
    with Image.fromarray(bgr[:, :, ::-1].copy()) as image:
        with temp.open('xb') as out:
            image.save(out, format='PNG')
    temp.replace(destination)
    print(f'Inspect {destination}')


def encode(path, frames, count):
    cmd = [imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-nostdin', '-nostats',
           '-loglevel', 'error', '-xerror', '-n', '-f', 'rawvideo', '-pix_fmt', 'bgr24',
           '-s', f'{W}x{H}', '-r', str(FPS), '-i', 'pipe:0', '-an', '-c:v', 'libx264',
           '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
           str(path)]
    written = 0
    with subprocess.Popen(cmd, stdin=subprocess.PIPE, creationflags=QUIET) as proc:
        try:
            for frame in frames:
                require(written < count and frame.shape == (H, W, 3) and frame.dtype == np.uint8,
                        f'Invalid motion frame {written} for {path.name}')
                require(proc.stdin.write(frame.tobytes()) == W * H * 3, 'Incomplete write to FFmpeg')
                written += 1
            proc.stdin.close()
            require(proc.wait() == 0 and written == count, f'Incomplete encode of {path.name}')
        finally:
            if proc.poll() is None:
                proc.terminate()
    require(clip_size(path) == count, f'Frame count mismatch for {path.name}')


def publish(root, tag, spec, count, image, replace, motion):
    build = output_dir(root, 'build')
    markers = output_dir(build, 'alive')
    clips = output_dir(root, 'clips')
    marker = local(markers, tag + '.json')
    require(not marker.is_dir(), f'Expected a file at {marker}')
    folder = Path(tempfile.mkdtemp(prefix='alive-', dir=build))
    stage = folder / (tag + '.mp4')
    print(f'{tag}  {spec["move"]}  {count} frames  work folder {folder}', flush=True)
    seed = int(tag[1:])
    encode(stage, motion.frames(image, spec, count, seed), count)
    data = dict(sha256=fingerprint(stage), frames=count, move=spec['move'],
                camera=[motion.camera_matrix(spec['move'], i, count).tolist() for i in range(count)])
    pending = folder / (tag + '.json')
    pending.write_text(json.dumps(data, allow_nan=False) + '\n', encoding='utf-8')

    # Keep the original in place until the new clip and its metadata are ready.
    dest = local(clips, stage.name)
    if marker.is_file():
        shutil.copy2(marker, folder / 'previous.json')
    if dest.exists():
        require(replace, f'{dest} appeared while rendering. Keeping the new clip in {folder}.')
        backup = folder / 'previous.mp4'
        shutil.copy2(dest, backup)
        require(fingerprint(backup) == fingerprint(dest), f'Cannot verify the backup of {dest}')
        print(f'Previous clip saved in {backup}')
    stage.replace(dest)
    pending.replace(marker)
    print(f'Check {dest}')


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument('project', type=Path, metavar='PROJECT')
    parser.add_argument('--shot', type=int, metavar='N', help='One shot number, starting at 1')
    parser.add_argument('--spec', type=Path, metavar='FILE', help='Fallback JSON keyed by s01, s02, ...')
    parser.add_argument('--words', type=Path, metavar='FILE', help='Local timed words JSON, with --wav')
    parser.add_argument('--wav', type=Path, metavar='FILE', help='Matching local WAV, with --words')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--masks', action='store_true', help='Preview masks only, without narration')
    mode.add_argument('--replace', action='store_true', help='Back up and replace existing selected clips')
    args = parser.parse_args()
    if (args.words is None) != (args.wav is None):
        parser.error('Supply --words and --wav together.')
    for file, suffix in ((args.words, '.json'), (args.wav, '.wav'), (args.spec, '.json')):
        if file is not None:
            require(file.suffix.lower() == suffix and not str(file).startswith(('//', '\\\\')),
                    f'Use a local {suffix} file')
    root = project_dir(args.project)
    plan = load_plan(root, require_script=not args.masks and args.words is None)
    jobs = select(root, plan, args)
    if not jobs:
        print('No selected shots need processing.')
        return
    try:
        import alive_motion as motion
    except ImportError as exc:
        raise ValueError(f'Run python scripts/setup.py --stills --alive and check scripts/alive_motion.py. {exc}') from exc
    if args.masks:
        folder = output_dir(output_dir(root, 'build'), 'masks')
    else:
        args.no_whips = True
        _, _, _, gates = timeline(root, plan, args)
    for i, tag, path, spec in jobs:
        with still(path) as picture:
            image = np.ascontiguousarray(np.asarray(picture)[:, :, ::-1])
        if args.masks:
            preview(folder, tag, motion.masks_preview(image, spec))
        else:
            publish(root, tag, spec, gates[i] - gates[i - 1], image, args.replace, motion)


if __name__ == '__main__':
    try:
        main()
    except (ValueError, KeyError, TypeError, OSError, RuntimeError, OverflowError,
            struct.error, subprocess.SubprocessError) as error:
        raise SystemExit(f'Living stills error: {error}') from None
