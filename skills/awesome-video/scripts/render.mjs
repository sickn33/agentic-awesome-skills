#!/usr/bin/env node
// Render a composition to MP4, one exact frame at a time.
//   node render.mjs [project] [--out build/video.mp4] [--draft] [--from s --to s]
//                   [--still s[,s...]] [--blur 4] [--workers 3] [--scale 2] [--crf 16] [--no-audio]
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { args, browser, die, open, playwright, run, serve, ts } from './lib.mjs';

const a = args(), dir = resolve(a._[0] || '.');
if (!existsSync(join(dir, 'index.html'))) die(`No index.html in ${dir}`);
const build = join(dir, 'build'); mkdirSync(build, { recursive: true });
const srv = await serve(dir), b = await browser(playwright(dir));
const scale = a.scale ? +a.scale : a.draft ? .5 : 1;
const first = await open(b, srv.url, scale), { info } = first;
if (first.errors.length) console.warn('page errors:\n  ' + first.errors.join('\n  '));
writeFileSync(join(build, 'timeline.json'), JSON.stringify(info, null, 1));

const done = async () => { await b.close(); srv.close(); };
if (a.timeline) { console.log(join(build, 'timeline.json')); await done(); process.exit(0); }
if (a.still !== undefined) {
  for (const s of String(a.still).split(',').map(Number)) {
    await first.page.evaluate(t => window.__video.seek(t), s);
    const f = join(build, `still-${s.toFixed(2)}.png`); await first.page.screenshot({ path: f }); console.log(f);
  }
  await done(); process.exit(0);
}

const fps = a.fps ? +a.fps : info.fps, from = +(a.from || 0), to = Math.min(+(a.to || info.duration), info.duration);
const n = Math.round((to - from) * fps), blur = a.draft ? 1 : Math.max(1, +(a.blur || 1));
if (n < 1) die('Nothing to render: check --from and --to.');
const out = resolve(dir, a.out || (a.draft ? 'build/draft.mp4' : 'build/video.mp4')); mkdirSync(dirname(out), { recursive: true });
const workers = Math.min(+(a.workers || 3), Math.ceil(n / 15)), size = Math.ceil(n / workers), t0 = Date.now();
let count = 0, last = 0;
const encoders = new Set();
const mine = () => readdirSync(build).filter(f => f.startsWith(`part-${process.pid}-`) || f === `parts-${process.pid}.txt`).forEach(f => rmSync(join(build, f)));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { encoders.forEach(e => e.kill('SIGKILL')); mine(); process.exit(1); });

// Each worker renders one run of frames to a lossless-looking part; parts are then joined.
async function part(i) {
  const { page } = i ? await open(b, srv.url, scale) : first;
  const file = join(build, `part-${process.pid}-${i}.mkv`), lo = i * size, hi = Math.min(n, lo + size);
  // 180-degree shutter: average `blur` samples taken across the first half of the frame.
  const vf = blur > 1 ? ['-vf', `tmix=frames=${blur},select='eq(mod(n,${blur}),${blur - 1})',setpts=N/(${fps}*TB)`] : [];
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps * blur), '-i', '-', ...vf, '-r', String(fps), '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '6', '-pix_fmt', 'yuv444p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  encoders.add(ff);
  const end = new Promise((ok, no) => ff.on('close', c => encoders.delete(ff) && c ? no(new Error('ffmpeg exited with ' + c)) : ok()));
  for (let f = lo; f < hi; f++) {
    for (let k = 0; k < blur; k++) {
      await page.evaluate(t => window.__video.seek(t), from + (f + (k / blur) * .5) / fps);
      const img = await page.screenshot({ type: 'jpeg', quality: 98, animations: 'allow', caret: 'hide' });
      if (!ff.stdin.write(img)) await new Promise(ok => ff.stdin.once('drain', ok));
    }
    count++;
    if (Date.now() - last > 5000) { last = Date.now(); const r = count / ((last - t0) / 1000); console.log(`${count}/${n} frames, ${r.toFixed(1)}/s, ~${Math.round((n - count) / r)}s left`); }
  }
  ff.stdin.end(); await end; return file;
}
const parts = await Promise.all(Array.from({ length: Math.ceil(n / size) }, (_, i) => part(i)));
await done();

const list = join(build, `parts-${process.pid}.txt`); writeFileSync(list, parts.map(p => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'));
const mix = join(build, 'mix.wav'), audio = !a['no-audio'] && existsSync(mix);
run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, ...(audio ? ['-ss', String(from), '-t', String(n / fps), '-i', mix] : []),
  '-map', '0:v', ...(audio ? ['-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000'] : []),
  // Browser frames are full-range sRGB; players expect limited-range BT.709, tagged as such.
  '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2:in_range=full:out_range=tv:out_color_matrix=bt709:flags=lanczos,format=yuv420p',
  '-c:v', 'libx264', '-preset', a.draft ? 'veryfast' : 'slow', '-crf', String(a.crf || (a.draft ? 26 : 16)), '-maxrate', `${Math.round(18 * scale * scale)}M`, '-bufsize', `${Math.round(36 * scale * scale)}M`, '-profile:v', 'high', '-r', String(fps),
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-t', String(n / fps), out]);
mine();
console.log(`${out}  ${info.width * scale}x${info.height * scale}, ${ts(n / fps)}, ${n} frames, ${audio ? 'with' : 'no'} audio, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
