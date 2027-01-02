#!/usr/bin/env node
// new-film.mjs: start a film project from the kit.
//
//   node <skill>/kit/scripts/new-film.mjs <folder> [--name "Product"] [--install] [--no-install]
//
// Copies the kit (src/kit, scripts, configs), a blank film (src/films/main) and the motion library's reels
// (src/films/library: --film library-type, library-turns, library-fx, library-camera, library-ui, library-hosts,
// library-objects, library-grounds, library-designs) into <folder>. It copies files only by default;
// pass --install to run a locked npm ci explicitly after copying. --no-install remains accepted and forces no install.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { local, input, source } from './scope.mjs';
import { stampKit, scripts } from './kit-version.mjs';

const kit = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
let dest, projectName;
let install = false;
let noInstall = false;
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--install') install = true;
  else if (arg === '--no-install') noInstall = true;
  else if (arg === '--name' && !projectName && args[i + 1]?.trim() && !args[i + 1].startsWith('--')) projectName = args[++i];
  else if (!dest && !arg.startsWith('-')) dest = arg;
  else {
    console.error('Unexpected argument or missing project name');
    process.exit(64);
  }
}
if (!dest) {
  console.log('usage: node new-film.mjs <folder> [--name "Product"] [--install] [--no-install]');
  process.exit(64);
}
const out = local(path.resolve(dest), path.parse(path.resolve(dest)).root);
const skill = path.dirname(kit);
const rel = path.relative(skill, out);
if (!rel || (!path.isAbsolute(rel) && rel.split(path.sep)[0] !== '..')) throw new Error('Choose a project outside the skill');
if (fs.existsSync(out) && fs.readdirSync(out).length) throw new Error('Choose a new or empty project folder');

const plan = new Map();
const copy = (from, to = from) => {
  const dst = local(to, out);
  if (plan.has(dst)) throw new Error('Duplicate kit file');
  plan.set(dst, input(path.join(kit, from), skill, 2 ** 21));
};
const copySource = (dir) => {
  for (const e of fs.readdirSync(local(dir, kit), { withFileTypes: true })) {
    const child = path.join(dir, e.name);
    if (e.isSymbolicLink()) throw new Error('Refusing linked source');
    if (e.isDirectory() && /^[A-Za-z0-9_-]+$/.test(e.name)) copySource(child);
    else if (/^[A-Za-z0-9_-]+\.tsx?$/.test(e.name)) copy(child);
  }
};
copy('../LICENSE', 'LICENSE');
for (const name of ['cloud', 'delta', 'shore', 'tide', 'farms', 'waves']) copy(`public/reels/${name}.svg`);
for (const f of ['package.json', 'package-lock.json', 'tsconfig.json', 'remotion.config.ts', '.gitignore']) copy(f);
for (const f of scripts) copy(`scripts/${f}`);
copySource('src/kit');
copySource('src/films/library');
for (const f of ['index.ts', 'Root.tsx', 'Sheet.tsx', 'logos.ts']) copy(`src/${f}`);
// Copy only catalogued marks and their notices. Never copy a previous film's pictures, footage or sound.
for (const f of ['CREDITS.md', 'LICENSE-svgl.txt', 'logos.json']) copy(`public/logos/${f}`);
const marks = JSON.parse(source('public/logos/logos.json', kit)).logos;
const paths = new Set(Object.values(marks).flatMap((mark) => Object.values(mark.files).map((f) => f.path)));
for (const file of paths) {
  if (!/^logos\/[a-z0-9_.-]+\.svg$/i.test(file)) throw new Error('Invalid mark file');
  copy(`public/${file}`);
}
copy('starter/Film.tsx', 'src/films/main/Film.tsx');
fs.mkdirSync(out, { recursive: true, mode: 0o700 });
for (const [to, from] of plan) {
  fs.mkdirSync(path.dirname(to), { recursive: true, mode: 0o700 });
  fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL);
}
// the reels the kit has (an older kit may lack one): registered beside the film
const REELS = [
  { id: 'library-type', file: 'ReelType', comp: 'ReelType', dur: 'reelTypeDuration' },
  { id: 'library-turns', file: 'ReelTurns', comp: 'ReelTurns', dur: 'reelTurnsDuration' },
  { id: 'library-fx', file: 'ReelFx', comp: 'ReelFx', dur: 'reelFxDuration' },
  { id: 'library-camera', file: 'ReelCamera', comp: 'ReelCamera', dur: 'reelCameraDuration' },
  { id: 'library-ui', file: 'ReelUi', comp: 'ReelUi', dur: 'reelUiDuration' },
  { id: 'library-hosts', file: 'ReelHosts', comp: 'ReelHosts', dur: 'reelHostsDuration' },
  { id: 'library-objects', file: 'ReelObjects', comp: 'ReelObjects', dur: 'reelObjectsDuration' },
  { id: 'library-grounds', file: 'ReelGrounds', comp: 'ReelGrounds', dur: 'reelGroundsDuration' },
  { id: 'library-designs', file: 'ReelDesigns', comp: 'ReelDesigns', dur: 'reelDesignsDuration' },
].filter((r) => fs.existsSync(path.join(out, 'src', 'films', 'library', `${r.file}.tsx`)));
fs.writeFileSync(
  path.join(out, 'src', 'films.ts'),
  [
    '// The films in this project. Each registers as its own composition (and is reachable by the Sheet).',
    "import type React from 'react';",
    "import { Film, duration } from './films/main/Film';",
    ...REELS.map((r) => `import { ${r.comp}, ${r.dur} } from './films/library/${r.file}';`),
    '',
    'export const FILMS: Record<string, { component: React.FC; duration: number; fps: number; width?: number; height?: number }> = {',
    '  // a vertical film: add width: 1080, height: 1920 (and lay the film out for that frame)',
    '  main: { component: Film, duration, fps: 30 },',
    "  // the motion library's reels: every piece of a category, named, in catalogue order (frames.mjs library --strip <Name>)",
    ...REELS.map((r) => `  '${r.id}': { component: ${r.comp}, duration: ${r.dur}, fps: 30 },`),
    '};',
    '',
  ].join('\n'),
);
fs.writeFileSync(path.join(out, 'src', 'sfx.ts'), '// Written by scripts/sfx.mjs get (empty until you fetch sounds).\nexport const sfx = {} as const;\n');
fs.mkdirSync(path.join(out, 'public'), { recursive: true });
const name = projectName || path.basename(out);
const pkg = JSON.parse(fs.readFileSync(path.join(out, 'package.json'), 'utf8'));
pkg.name = (name.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 180) || 'demo') + '-film';
fs.writeFileSync(path.join(out, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
const lockfile = path.join(out, 'package-lock.json');
if (fs.existsSync(lockfile)) {
  const lock = JSON.parse(fs.readFileSync(lockfile, 'utf8'));
  lock.name = pkg.name;
  lock.packages[''].name = pkg.name;
  fs.writeFileSync(lockfile, JSON.stringify(lock, null, 2) + '\n');
}
// the kit's version, so `frames.mjs check` can say when the skill's kit has moved on since this copy
const kv = stampKit(kit, out);
console.log(`film project: ${out} (kit ${kv.version}, ${kv.date})`);
if (install && !noInstall) {
  if (!fs.existsSync(lockfile)) {
    console.error('Cannot install dependencies without the kit lockfile.');
    process.exit(1);
  }
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const r = spawnSync(npm, ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: out, timeout: 600000, stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) process.exit(r.status ?? 1);
} else {
  console.log('dependencies: not installed by default (review package.json/package-lock.json, then run npm ci --ignore-scripts in the project or pass --install when authorized)');
}
console.log('first: find in the library (node scripts/frames.mjs library [--category turn] [--purpose join]; --show <Name> gives its props, --strip <Name> its frames; render --film library-<type|turns|fx|camera|ui|hosts|objects|grounds|designs> to see a reel move)');
console.log('next: BRIEF.md, BEATS.md (one row per beat, tagged by composition), then src/films/main/Film.tsx and: node scripts/frames.mjs sheet');
