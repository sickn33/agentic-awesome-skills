"""Inspect the last still or frame run and produce a labelled contact sheet."""
import argparse
import math
from PIL import Image, ImageChops, ImageDraw, ImageStat
from common import project, timeline, read, digest, FPS

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory')
    parser.add_argument('--stills', action='store_true')
    args = parser.parse_args()
    story, build = project(args.directory)
    kind = 'stills' if args.stills else 'frames'
    meta = read(build / (kind + '.json'))
    if not meta.get('complete'):
        raise SystemExit('Finish rendering before checking')
    if meta['clock'] != digest(timeline(story, build, meta['draft'])):
        raise SystemExit('Timing changed. Render again.')
    times = meta['times']
    step = 1 if args.stills else FPS
    ids = sorted(set(range(0, len(times), step)) | {len(times)-1})
    sheet = Image.new('RGB', (1080, math.ceil(len(ids)/5)*408), '#112432')
    pen = ImageDraw.Draw(sheet)
    last = None
    hold = 0
    warnings = []
    for i, t in enumerate(times):
        if i not in ids and i % 3:
            continue
        with Image.open(build / kind / f'f{i:05d}.jpg') as src:
            if src.size != (1080, 1920):
                raise SystemExit(f'Wrong dimensions in frame {i}')
            frame = src.convert('RGB').resize((216,384), Image.Resampling.LANCZOS)
        gray = frame.convert('L')
        if ImageStat.Stat(gray).stddev[0] < 9:
            warnings.append(f'{t:.2f} s has very low contrast')
        if last is not None and not args.stills:
            delta = ImageStat.Stat(ImageChops.difference(gray,last)).mean[0]
            hold = hold + 1 if delta < 3 else 0
            if hold == 16:
                warnings.append(f'Check for a static shot near {t:.2f} s')
        last = gray
        if i in ids:
            j = ids.index(i)
            x, y = j % 5 * 216, j // 5 * 408
            pen.text((x+5,y+4),f'{t:.2f} s',fill='#ffdc69')
            sheet.paste(frame, (x,y+24))
    path = build / (kind + '_sheet.jpg')
    sheet.save(path, quality=92)
    print(path)
    for warning in warnings:
        print('REVIEW', warning)


if __name__ == '__main__':
    main()
