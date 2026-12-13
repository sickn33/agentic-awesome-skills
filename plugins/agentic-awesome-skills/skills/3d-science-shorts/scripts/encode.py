"""Master the local Kokoro recording, verify decoded AAC and mux the complete frame run."""
import argparse
import hashlib
import json
import math
import subprocess

import imageio_ffmpeg
from common import FPS, digest, project, read, timeline, write

RATE = 48000
LUFS = -14.0
CEILING = -1.0


def ffmpeg(*args, report=False):
    command = [imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-nostdin',
               '-loglevel', 'info' if report else 'error', '-nostats', '-y', *args]
    run = subprocess.run(command, stderr=subprocess.PIPE, text=True,
                         encoding='utf-8', errors='replace')
    if run.returncode:
        raise SystemExit('FFmpeg failed\n' + run.stderr[-1800:])
    return run.stderr


def measure(path, target=LUFS, peak=-1.8):
    effect = f'loudnorm=I={target}:TP={peak}:LRA=7'
    log = ffmpeg('-i', str(path), '-map', '0:a:0', '-vn', '-af',
                 effect + ':print_format=json', '-f', 'null', '-', report=True)
    try:
        stats = json.loads(log[log.rindex('{'):log.rindex('}') + 1])
        fields = ('input_i', 'input_tp', 'input_lra', 'input_thresh', 'target_offset')
        levels = {k: float(stats[k]) for k in fields}
    except (ValueError, KeyError) as error:
        raise SystemExit('FFmpeg did not return loudness measurements\n' + log[-900:]) from error
    if not all(math.isfinite(v) for v in levels.values()):
        raise SystemExit('No measurable programme loudness. Check the recording and duration.')
    return effect, levels


def report(levels):
    return f"{levels['input_i']:.2f} LUFS, {levels['input_tp']:.2f} dBTP"


def passed(levels):
    return levels['input_tp'] < CEILING and abs(levels['input_i'] - LUFS) <= 1.0


def master(source, output, frames):
    # The AAC encoder can add overshoots. Retry only the audio from the original WAV.
    target, peak = LUFS, -1.8
    for attempt in range(4):
        effect, levels = measure(source, target, peak)
        if not attempt:
            print('Source', report(levels))
        effect += (f":measured_I={levels['input_i']}:measured_TP={levels['input_tp']}"
                   f":measured_LRA={levels['input_lra']}:measured_thresh={levels['input_thresh']}"
                   f":offset={levels['target_offset']}:linear=true")
        samples = round(RATE * frames / FPS)
        effect += f',aresample={RATE},apad=whole_len={samples},atrim=end_sample={samples}'
        ffmpeg('-i', str(source), '-map', '0:a:0', '-vn', '-af', effect,
               '-c:a', 'aac', '-b:a', '160k', '-ar', str(RATE), str(output))
        _, check = measure(output)
        print('Decoded AAC', report(check))
        if passed(check):
            return
        if check['input_tp'] >= CEILING:
            peak = round(max(-8, peak - (check['input_tp'] - CEILING) - .5), 2)
        target = round(max(-17, min(-11, target + LUFS - check['input_i'])), 2)
    raise SystemExit('AAC level check failed. ' + report(check))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory')
    args = parser.parse_args()
    story, build = project(args.directory)
    clock = timeline(story, build, False)
    wav = build / 'voice.wav'
    if clock.get('wav_sha256') != hashlib.sha256(wav.read_bytes()).hexdigest():
        raise SystemExit('Recording changed. Run voice.py and render the frames again.')
    meta = read(build / 'frames.json')
    count = math.ceil(clock['duration'] * FPS)
    if (not meta.get('complete') or meta.get('clock') != digest(clock)
            or len(meta['times']) != count):
        raise SystemExit('Render a complete set of frames after the most recent voice change')
    if not all((build / 'frames' / f'f{i:05d}.jpg').is_file() for i in range(count)):
        raise SystemExit('Frame sequence incomplete')

    audio = build / 'master.m4a'
    master(wav, audio, count)
    out = build.parent / 'out'
    out.mkdir(exist_ok=True)
    dest = out / 'short.mp4'
    ffmpeg('-framerate', str(FPS), '-i', str(build / 'frames' / 'f%05d.jpg'),
           '-i', str(audio), '-map', '0:v:0', '-map', '1:a:0', '-t', f'{count / FPS:.6f}',
           '-vf', 'scale=1080:1920:out_color_matrix=bt709,format=yuv420p',
           '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-colorspace', 'bt709',
           '-color_primaries', 'bt709', '-color_trc', 'bt709',
           '-c:a', 'copy', '-movflags', '+faststart', str(dest))
    _, final = measure(dest)
    print('Decoded film', report(final))
    if not passed(final):
        raise SystemExit('Final MP4 audio outside target. ' + report(final))
    write(build / 'loudness.json', {'integrated_lufs': final['input_i'],
                                    'true_peak_dbtp': final['input_tp'],
                                    'voice_sha256': clock['wav_sha256']})
    print(dest)


if __name__ == '__main__':
    main()
