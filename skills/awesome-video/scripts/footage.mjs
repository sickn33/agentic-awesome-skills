#!/usr/bin/env node
// Put real footage on the timeline: node footage.mjs [project] --in clip.mov --name city [--from s --to s] [--height 1080]
// Extracts exact frames to build/footage/<name>, lists the shots, and draws a labelled sheet to choose from.
// In the page: <script src="build/footage.js"></script>, then s.footage('img.clip', 'city', {in: 2.4, speed: .5})
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { args, die, run } from './lib.mjs';

const a = args(), dir = resolve(a._[0] || '.'), src = a.in && resolve(a.in), name = a.name;
if (!src || !existsSync(src)) die('--in must be a video file.');
if (!/^[\w-]+$/.test(name || '')) die('--name must be letters, digits, _ or -.');
const p = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', src]).stdout), v = p.streams.find(s => s.codec_type === 'video');
if (!v) die('That file has no picture.');
const fps = Math.min(60, +(a.fps || v.avg_frame_rate.split('/').reduce((x, y) => x / y))), from = +(a.from || 0), to = +(a.to || p.format.duration);
if (to - from > 90) die('Choose at most 90 seconds with --from and --to; frames take disk space.');
if (/smpte2084|arib-std-b67/.test(v.color_transfer || '')) console.warn('warning: this is HDR footage; it will look washed out until it is tone-mapped to SDR.');
const out = join(dir, 'build/footage', name); rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
run('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(from), '-t', String(to - from), '-i', src, '-vf', `fps=${fps},scale=-2:${+(a.height || 1080)}:flags=lanczos`, '-q:v', '2', join(out, '%05d.jpg')]);
const frames = readdirSync(out).length, db = join(dir, 'build/footage.json'), all = existsSync(db) ? JSON.parse(readFileSync(db, 'utf8')) : {};
const cuts = [...run('ffmpeg', ['-hide_banner', '-ss', String(from), '-t', String(to - from), '-i', src, '-vf', "select='gt(scene,0.3)',showinfo", '-an', '-f', 'null', '-']).stderr.matchAll(/pts_time:([\d.]+)/g)].map(m => +(+m[1]).toFixed(2));
all[name] = { dir: `build/footage/${name}`, fps, frames, duration: +(frames / fps).toFixed(3), cuts };
writeFileSync(db, JSON.stringify(all, null, 1)); writeFileSync(join(dir, 'build/footage.js'), `window.FOOTAGE = ${JSON.stringify(all)};\n`);
const every = Math.max(1, Math.floor(frames / 24));
run('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(out, '%05d.jpg'), '-vf', `select='not(mod(n,${every}))',scale=320:-2,tile=6x4:padding=6`, '-frames:v', '1', join(dir, `build/footage-${name}.png`)]);
console.log(`${name}: ${frames} frames at ${fps.toFixed(2)} fps. Shots change at ${cuts.join(', ') || 'no point'}.\nbuild/footage-${name}.png shows one picture every ${(every / fps).toFixed(2)}s, left to right.`);
