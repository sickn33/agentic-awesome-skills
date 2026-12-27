#!/usr/bin/env node
// Start a project:  node new.mjs my-video [--format wide|vertical|square]
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { args, die, run } from './lib.mjs';

const a = args(), here = dirname(fileURLToPath(import.meta.url)), assets = join(here, '../assets');
const has = c => { const r = spawnSync(c, ['-version'], { encoding: 'utf8' }); return !r.error; };
if (+process.versions.node.split('.')[0] < 20) die('Node 20 or newer is needed.');
for (const c of ['ffmpeg', 'ffprobe']) if (!has(c)) die(`${c} is missing. macOS: brew install ffmpeg   Debian/Ubuntu: sudo apt install ffmpeg   Windows: winget install ffmpeg`);
if (!a._[0]) die('Give the project a folder name: node new.mjs my-video');
const dir = resolve(a._[0]), size = { wide: [1920, 1080], vertical: [1080, 1920], square: [1080, 1080] }[a.format || 'wide'];
if (!size) die('--format must be wide, vertical or square');
const type = (size[1] > size[0] ? [40, 64, 96, 150, 280] : [32, 48, 84, 150, 280]).map((n, i) => `--type-${i + 1}: ${n}px;`).join(' ');
if (existsSync(dir) && readdirSync(dir).length) die(`${dir} is not empty.`);
mkdirSync(dir, { recursive: true });
cpSync(join(assets, 'stage.js'), join(dir, 'stage.js')); cpSync(join(assets, 'fonts'), join(dir, 'fonts'), { recursive: true });
for (const f of readdirSync(join(assets, 'template'))) writeFileSync(join(dir, f), readFileSync(join(assets, 'template', f), 'utf8').replaceAll('__W__', size[0]).replaceAll('__H__', size[1]).replace('__TYPE__', type));
if (size[1] > size[0]) appendFileSync(join(dir, 'base.css'), "\n/* Vertical: larger captions, above the app's buttons. */\n.captions { left: 10%; right: 16%; bottom: 36%; font-size: 68px; }\n");
writeFileSync(join(dir, '.gitignore'), 'node_modules/\nbuild/\n');
writeFileSync(join(dir, 'package.json'), JSON.stringify({ private: true, type: 'module', dependencies: { 'playwright-core': '^1.55.0' } }, null, 2) + '\n');
if (!a['no-install']) run('npm', ['install', '--no-audit', '--no-fund', '--silent'], { cwd: dir, shell: process.platform === 'win32' });
console.log(`${dir} is ready (${size.join('x')}).\nWrite brief.md first, then script.json, then index.html.\nTools: ${here}`);
