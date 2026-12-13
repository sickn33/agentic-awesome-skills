"""Run without flags to inspect, or use --install for local speech and video tools."""
import argparse
import importlib
import subprocess
import sys
import urllib.request
from common import CACHE, find_browser

NEED = {'numpy': 'numpy', 'PIL': 'Pillow', 'websockets': 'websockets',
        'imageio_ffmpeg': 'imageio-ffmpeg', 'kokoro_onnx': 'kokoro-onnx',
        'soundfile': 'soundfile', 'faster_whisper': 'faster-whisper'}
BASE = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
FILES = ['kokoro-v1.0.onnx', 'voices-v1.0.bin']


def missing(stills=False, alive=False):
    bad = []
    packages = dict(NEED)
    if alive:
        packages['cv2'] = 'opencv-python-headless'
    for mod, pkg in packages.items():
        if stills and mod == 'websockets':
            continue
        try:
            importlib.import_module(mod)
        except Exception as error:
            print(pkg, error)
            bad.append(pkg)
    return bad


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--install', action='store_true')
    parser.add_argument('--stills', action='store_true', help='Voice and stills only, without browser rendering')
    parser.add_argument('--alive', action='store_true',
                        help='Also check OpenCV for local living stills')
    args = parser.parse_args()
    if sys.version_info < (3, 10):
        raise SystemExit('Use Python 3.10 or later')
    print('Python', sys.executable)
    if args.install:
        packages = missing(args.stills, args.alive)
        if packages:
            subprocess.run([sys.executable, '-m', 'pip', 'install', *packages], check=True)
            importlib.invalidate_caches()
        CACHE.mkdir(parents=True, exist_ok=True)
        for name in FILES:
            dest = CACHE / name
            if not dest.is_file() or dest.stat().st_size < 1000000:
                print('Downloading', name)
                part = dest.with_suffix('.part')
                urllib.request.urlretrieve(BASE + name, part)
                if part.stat().st_size < 1000000:
                    raise SystemExit('Incomplete download of ' + name)
                part.replace(dest)
        from faster_whisper import WhisperModel
        WhisperModel('tiny.en', device='cpu', compute_type='int8', download_root=str(CACHE))
    browser = None if args.stills else find_browser()
    if not args.stills:
        print('Browser', browser or 'Install Chrome or Edge')
    bad = missing(args.stills, args.alive)
    if not bad:
        import imageio_ffmpeg
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-version'], stdout=subprocess.DEVNULL, check=True)
        try:
            from faster_whisper import WhisperModel
            WhisperModel('tiny.en', device='cpu', compute_type='int8', download_root=str(CACHE), local_files_only=True)
        except Exception as error:
            print('Word timer unavailable', error)
            bad.append('tiny.en')
    bad += [n for n in FILES if not (CACHE / n).is_file() or (CACHE / n).stat().st_size < 1000000]
    if bad:
        option = ' --stills' if args.stills else ''
        if args.alive:
            option += ' --alive'
        raise SystemExit('Run setup.py' + option + ' --install for ' + ', '.join(bad))
    if not args.stills and not browser:
        raise SystemExit('Chrome or Edge required')
    print('READY')


if __name__ == '__main__':
    main()
