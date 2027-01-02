#!/usr/bin/env node
// sfx.mjs: select candidates offline. Check rights and approve each import, including any network access.
//   roles | list [role] [--all] | pick <role> [n] [--seed s]    pick prints IDs without importing anything
//   get <id> --file <local audio>     one approved original, Mixkit WAV or Kenney OGG
//   get <kenney-id> --allow-network   one effect from its listed CC0 archive
//   shortlist [--mood "warm, quiet"] [--vibe v] [--energy 3] [--bpm 100-125] [--for "ai product"] [--seed s]
//   music <id> --file <local mp3> [--as bed]      one approved original from the shortlist
//   music <incompetech-id> --allow-network [--as bed]    one CC BY track, include its full credit
//   music local --file <local audio> --as <name> --page <public https URL> --licence <id> [--credit "..."]
//   analyze public/music/bed.mp3    estimate tempo and find changes in loudness
//   fit public/music/bed.mp3 --hit 104 --len 284 [--enter 8] [--cuts 12,44,182] [--fps 30]
//   credits [--film main]    draft from literal references. Check dynamic references and usage manually.
// Never publish public/ or the project sources. Mixkit is for adults. Verify each item's terms for your medium.
import { exclusive, fresh, input, local, source, scratch } from './scope.mjs';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const film = process.cwd();
const cat = JSON.parse(source('sfx-catalogue.json', here));
const shortlist = JSON.parse(source('music-shortlist.json', here));
const LICENCE_URLS = {
  'mixkit-sfx': 'https://mixkit.co/license/#sfxFree',
  'mixkit-music-free': 'https://mixkit.co/license/#musicFree',
  'mixkit-music': 'https://mixkit.co/license/#musicFree',
  'cc-by-4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'cc0': 'https://creativecommons.org/publicdomain/zero/1.0/',
  'pixabay': 'https://pixabay.com/service/license-summary/',
  'kenney-cc0': 'https://creativecommons.org/publicdomain/zero/1.0/',
  ...Object.fromEntries(Object.entries(shortlist.licences ?? {}).map(([k, v]) => [k, v.url])),
};
const allSounds = cat.sounds;
// hidden entries are only sources of a transform (a hit that is reversed into a swell), never cast on their own
const sounds = allSounds.filter((x) => !x.hidden);
const rank = { strong: 0, plausible: 1, weak: 2 };
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const verdict = (s) => s.ear?.verdict ?? 'plausible';

const [cmd, ...raw] = process.argv.slice(2);
const spec = new Map(Object.entries({
  roles: [0, 0], list: [0, 1, 'all'], pick: [1, 2, 'seed'], get: [1, 1, 'file', 'allow-network'],
  shortlist: [0, 0, 'mood', 'vibe', 'energy', 'bpm', 'for', 'seed'],
  music: [1, 1, 'file', 'as', 'page', 'licence', 'credit', 'allow-network'],
  analyze: [1, 1], fit: [1, 1, 'hit', 'len', 'enter', 'cuts', 'fps'], credits: [0, 0, 'film'],
}));
const [min, max, ...allowed] = spec.get(cmd) ?? [0, 0];
const opts = new Map(), args = [cmd];
for (let i = 0; i < raw.length; i++) {
  if (!raw[i].startsWith('--')) { args.push(raw[i]); continue; }
  const key = raw[i].slice(2);
  if (!allowed.includes(key) || opts.has(key)) throw new Error('Unexpected or repeated flag');
  if (key === 'all' || key === 'allow-network') { opts.set(key, true); continue; }
  if (!raw[++i]?.trim() || raw[i].startsWith('--') || raw[i].length > 2048) throw new Error('Missing or invalid flag value');
  opts.set(key, raw[i]);
}
if (args.length - 1 < min || args.length - 1 > max) throw new Error('Wrong argument count. Run sfx.mjs for usage');
const flag = (name, dflt) => opts.get(name) ?? dflt;
const formats = new Map(Object.entries({ '.mp3': 'mp3', '.wav': 'wav', '.ogg': 'ogg', '.flac': 'flac', '.m4a': 'mov' }));
const MAX_BYTES = 64 * 1024 * 1024;
function safeName(name) {
  if (!/^[a-z0-9][a-z0-9_-]{0,80}$/i.test(name ?? '') || name in Object.prototype || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(name)) throw new Error('Choose a short, plain name');
  return name;
}
function audioFile(file) {
  const full = input(file, film, MAX_BYTES);
  const format = formats.get(path.extname(full).toLowerCase());
  if (!format) throw new Error('Expected local MP3, WAV, OGG, FLAC or M4A audio');
  return ['-protocol_whitelist', 'file', '-f', format, '-i', full];
}

// A track's tempo and beat phase, measured from the file itself: autocorrelation of the onset envelope finds the tempo,
// then a comb over the whole track refines it (a grid that is 1 % off drifts half a beat in 25 s).
function measureTrack(file) {
  const SR = 4000;
  const r = spawnSync('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', ...audioFile(file),
    '-map', '0:a:0', '-t', '601', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'],
    { maxBuffer: 10 * 1024 * 1024, timeout: 60000, killSignal: 'SIGKILL' });
  if (r.error || r.status !== 0 || !r.stdout?.length || r.stdout.length % 4) throw new Error('ffmpeg could not decode this local track');
  const x = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4);
  if (x.length < 4 * SR || x.length > 600 * SR || x.some((v) => !Number.isFinite(v) || Math.abs(v) > 16)) throw new Error('Expected 4 to 600 seconds of finite audio samples');
  const hop = 40; // 10 ms
  const n = Math.floor(x.length / hop);
  const e = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < hop; k++) { const v = x[i * hop + k]; s += v * v; } e[i] = Math.sqrt(s / hop); }
  const on = new Float32Array(n);
  for (let i = 1; i < n; i++) on[i] = Math.max(0, Math.log1p(e[i] * 50) - Math.log1p(e[i - 1] * 50));
  const lags = new Map();
  const score = (lag) => { if (lags.has(lag)) return lags.get(lag); let s = 0; for (let i = 0; i + lag < n; i++) s += on[i] * on[i + lag]; lags.set(lag, s); return s; };
  let best = 0, bestLag = 0;
  for (let bpm = 70; bpm <= 180; bpm += 0.1) {
    const lag = 6000 / bpm; // hops per beat (100 hops a second)
    const l0 = Math.floor(lag), fr = lag - l0;
    const s = score(l0) * (1 - fr) + score(l0 + 1) * fr + 0.5 * (score(Math.round(lag * 2)) + score(Math.round(lag * 4)));
    if (s > best) { best = s; bestLag = bpm; }
  }
  if (!(best > 0) || !bestLag) throw new Error('No repeated onsets. Check for silence or place cues manually');
  let bpm = bestLag;
  while (bpm < 85) bpm *= 2;
  while (bpm > 170) bpm /= 2;
  // refine: the tempo and phase whose beat grid, laid over the whole track, collects the most onsets
  const wide = new Float32Array(n);
  for (let i = 1; i < n - 1; i++) wide[i] = on[i - 1] + on[i] + on[i + 1];
  const comb = (b) => {
    const bh = 6000 / b;
    let top = -1, ph = 0;
    for (let q = 0; q < bh; q += 1) { let s = 0; for (let t = q; t < n; t += bh) s += wide[Math.round(t)] || 0; if (s > top) { top = s; ph = q; } }
    return { top, ph };
  };
  let fine = bpm, fineTop = -1, bestPh = 0;
  for (let b = bpm * 0.985; b <= bpm * 1.015; b += 0.01) { const c = comb(b); if (c.top > fineTop) { fineTop = c.top; fine = b; bestPh = c.ph; } }
  if (!(fineTop > 0)) throw new Error('No usable beat grid');
  bpm = Math.round(fine * 100) / 100;
  const secs = Math.floor(n / 100);
  const lvl = [];
  for (let s = 0; s < secs; s++) { let m = 0; for (let i = s * 100; i < (s + 1) * 100; i++) m += e[i] * e[i]; lvl.push(10 * Math.log10(m / 100 + 1e-10)); }
  return { x, SR, n, e, on, bpm, beatHops: 6000 / bpm, bestPh, secs, lvl, peak: Math.max(...lvl) };
}
function readJson(file, fallback) {
  const full = local(file);
  return fs.existsSync(full) ? JSON.parse(source(full)) : fallback;
}
function indexAt(file, dir) {
  const idx = readJson(file, {});
  if (fs.existsSync(local(file)) && JSON.stringify(idx) === '{}') throw new Error('Preserve unrelated empty JSON');
  if (!idx || Array.isArray(idx) || typeof idx !== 'object') throw new Error('Invalid audio index');
  for (const [id, entry] of Object.entries(idx)) {
    const ext = path.extname(entry.src);
    if (!formats.has(ext) || entry.src !== `${dir}/${safeName(id)}${ext}` || !entry.licence || !entry.page) throw new Error('Unexpected index entry');
    input(`public/${entry.src}`, film, MAX_BYTES);
  }
  return idx;
}
function save(file, index, script) {
  const data = JSON.stringify(index, null, 2);
  if (Buffer.byteLength(data) > 2 ** 21) throw new Error('Audio index too large');
  scratch(path.dirname(file), (dir) => {
    const staged = path.join(dir, 'index.json');
    fs.writeFileSync(staged, data, exclusive);
    if (script) {
      const ts = path.join(dir, 'sfx.ts');
      fs.writeFileSync(ts, script, exclusive);
      fs.renameSync(ts, local('src/sfx.ts'));
    }
    fs.renameSync(staged, local(file));
  });
}
async function loadAudio(ext, url, member) {
  if (Boolean(flag('file')) === Boolean(flag('allow-network'))) throw new Error('Choose exactly one approved local --file or supported --allow-network');
  if (flag('file')) {
    if (!formats.has(ext) || path.extname(flag('file')).toLowerCase() !== ext) throw new Error('Check the original audio format');
    return fs.readFileSync(input(flag('file'), film, MAX_BYTES));
  }
  const known = member
    ? /^https:\/\/opengameart\.org\/sites\/default\/files\/(RPGsounds_Kenney|kenney_interfaceSounds)\.zip$/
    : /^https:\/\/incompetech\.com\/music\/royalty-free\/mp3-royaltyfree\/(?:[a-zA-Z0-9]|%20)+\.mp3$/;
  if (!known.test(url ?? '')) throw new Error('Use an approved local original for this item');
  const res = await fetch(url, { signal: AbortSignal.timeout(30000), redirect: 'error', credentials: 'omit' });
  if (!res.ok || !res.body || Number(res.headers.get('content-length')) > MAX_BYTES) throw new Error('Cannot fetch a bounded recording');
  const chunks = [];
  let size = 0;
  for await (const chunk of res.body) {
    if ((size += chunk.length) > MAX_BYTES) throw new Error('Response too large');
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  return member ? unzipMember(bytes, member) : bytes;
}

function importAudio(out, bytes) {
  if (bytes.length < 64 || bytes.length > MAX_BYTES) throw new Error('Check audio size');
  scratch(path.dirname(out), (dir) => {
    const tmp = path.join(dir, path.basename(out));
    fs.writeFileSync(tmp, bytes, exclusive);
    const test = spawnSync('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', ...audioFile(tmp),
      '-map', '0:a:0', '-t', '1', '-ac', '1', '-ar', '4000', '-f', 's16le', '-'],
      { maxBuffer: 1024 * 1024, timeout: 15000, killSignal: 'SIGKILL' });
    if (test.error || test.status !== 0 || !test.stdout?.length) throw new Error('Unable to decode the audio header');
    fs.copyFileSync(tmp, out, fs.constants.COPYFILE_EXCL);
  });
}

/** One file out of a zip (stored or deflated), read from its central directory: no unzip tool needed. */
function unzipMember(zipBuf, member) {
  const eocd = zipBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0 || eocd + 22 > zipBuf.length || zipBuf.readUInt32LE(eocd + 4) !== 0) throw new Error('not a zip file');
  const count = zipBuf.readUInt16LE(eocd + 10);
  if (count > 4096) throw new Error('Too many ZIP members');
  let p = zipBuf.readUInt32LE(eocd + 16);
  for (let i = 0; i < count; i++) {
    if (p + 46 > eocd || zipBuf.readUInt32LE(p) !== 0x02014b50) throw new Error('Bad ZIP directory');
    const method = zipBuf.readUInt16LE(p + 10);
    const csize = zipBuf.readUInt32LE(p + 20);
    const nlen = zipBuf.readUInt16LE(p + 28);
    const elen = zipBuf.readUInt16LE(p + 30);
    const clen = zipBuf.readUInt16LE(p + 32);
    const local = zipBuf.readUInt32LE(p + 42);
    const name = zipBuf.toString('utf8', p + 46, p + 46 + nlen);
    if (name === member || name.endsWith(`/${member}`)) {
      const size = zipBuf.readUInt32LE(p + 24);
      if (![0, 8].includes(method) || size > 4 * 1024 * 1024 || !size || local + 30 > eocd || zipBuf.readUInt32LE(local) !== 0x04034b50) throw new Error('Unsafe ZIP entry');
      const lnlen = zipBuf.readUInt16LE(local + 26);
      const lelen = zipBuf.readUInt16LE(local + 28);
      const data = zipBuf.subarray(local + 30 + lnlen + lelen, local + 30 + lnlen + lelen + csize);
      if (data.length !== csize || zipBuf.toString('utf8', local + 30, local + 30 + lnlen) !== name) throw new Error('ZIP member mismatch');
      const ogg = method === 0 ? Buffer.from(data) : zlib.inflateRawSync(data, { maxOutputLength: size });
      if (ogg.length !== size || ogg.toString('ascii', 0, 4) !== 'OggS' || zlib.crc32(ogg) !== zipBuf.readUInt32LE(p + 16)) throw new Error('Damaged OGG member');
      return ogg;
    }
    p += 46 + nlen + elen + clen;
  }
  throw new Error(`${member} is not in the archive`);
}

function asTS(index) {
  const entries = Object.entries(index).map(([id, {src, leadMs}]) => {
    if (!Number.isFinite(leadMs) || leadMs < 0 || leadMs > 600000) throw new Error('Invalid cue offset');
    return [id, {src, leadMs}];
  });
  return `// Written by scripts/sfx.mjs get. Keep this generated file private.\nexport const sfx = ${JSON.stringify(Object.fromEntries(entries), null, 2)} as const;\n`;
}
async function get(id) {
  safeName(id);
  const s = sounds.find((x) => x.id === id);
  if (!s) throw new Error('Unknown or rejected sound ID. Check the list');
  const ext = s.licence === 'kenney-cc0' ? '.ogg' : '.wav';
  const file = `${id}${ext}`;
  const indexPath = local('public/sfx/sfx.json');
  const index = indexAt(indexPath, 'sfx');
  if (Object.hasOwn(index, id)) throw new Error('Sound already indexed');
  const ts = local('src/sfx.ts');
  const initial = '// Written by scripts/sfx.mjs get (empty until you fetch sounds).\nexport const sfx = {} as const;\n';
  if (!fs.statSync(local('src')).isDirectory()) throw new Error('Expected a film project');
  if (fs.existsSync(ts)) {
    const text = source(ts).replace(/\r\n/g, '\n');
    if (text !== asTS(index) && (Object.keys(index).length || text !== initial)) throw new Error('Preserve modified or legacy src/sfx.ts. Reconcile with the index first');
  }
  const out = fresh(`public/sfx/${file}`);
  const bytes = await loadAudio(ext, s.archive_url, s.member);
  // Raw recordings retain their original lead-in. lead_ms describes the trimmed audition only.
  index[id] = {
    src: `sfx/${file}`, leadMs: Math.round(s.align === 'peak' ? s.peak_ms : s.onset_ms),
    align: s.align, durS: s.dur_s, title: s.title, role: s.role, licence: s.licence, page: s.page,
  };
  const script = asTS(index);
  importAudio(out, bytes);
  save(indexPath, index, script);
  console.log(`Imported ${id}. Check the attack by ear. Use <Sfx at={frame} {...sfx['${id}']} />`);
}

if (cmd === 'roles') {
  const by = {};
  for (const s of sounds) (by[s.role] ??= []).push(s);
  for (const [r, list] of Object.entries(by)) {
    const good = list.filter((s) => verdict(s) !== 'weak').length;
    const ex = list.find((s) => verdict(s) === 'strong') ?? list.find((s) => verdict(s) !== 'weak') ?? list[0];
    console.log(`${r.padEnd(14)} ${String(good).padStart(2)} good / ${list.length}   e.g. ${ex.title} (${ex.id})`);
  }
} else if (cmd === 'list') {
  const role = args[1] && !args[1].startsWith('--') ? args[1] : null;
  const all = flag('all');
  const list = sounds
    .filter((s) => (!role || s.role === role) && (all || verdict(s) !== 'weak'))
    .sort((a, b) => rank[verdict(a)] - rank[verdict(b)]);
  for (const s of list) console.log(`${s.id.padEnd(14)} ${s.role.padEnd(13)} ${verdict(s).padEnd(9)} ${String(s.dur_s).padEnd(6)}s  ${s.title}  [${(s.tags || []).slice(0, 4).join(', ')}]`);
  // interface sounds sit under the film's big moments: the loudest event of a film is the music, never a click
  if (!role || /^(click|tick|key|typing)/.test(role)) console.log("\nInterface clicks, ticks and keys peak at least 6 dB under the film's loudest moment: start a click at volume db(-14) (0.2) and a key at db(-18), then measure the audio alone (frames.mjs audio) before the final.");
  if (!list.length) process.exitCode = 1;
  if (!list.length && role) console.log(`no sounds left in ${role}: the role is empty on purpose (see the catalogue's rejected list and references/sound-design.md); a cloth swish, a paper slide or the music carries it`);
} else if (cmd === 'get') {
  await get(args[1]);
} else if (cmd === 'pick') {
  const role = args[1];
  const n = Number(args[2] && !args[2].startsWith('--') ? args[2] : 1);
  if (!Number.isInteger(n) || n < 1 || n > sounds.length) throw new Error('Specify a positive bounded count');
  const seed = flag('seed', path.basename(film));
  const list = sounds.filter((s) => s.role === role && verdict(s) !== 'weak');
  if (!list.length) throw new Error(`no good sounds for role ${role}${sounds.some((s) => s.role === role) ? '' : ': the palette has none on purpose (bells, chimes, tones, swells, risers and trailer hits are rejected; see references/sound-design.md). Use a dry sound or let the music carry it'}`);
  const start = hash(seed) % list.length;
  const ids = Array.from({ length: Math.min(n, list.length) }, (_, i) => list[(start + i) % list.length].id);
  console.log(ids.join('\n'));
} else if (cmd === 'shortlist') {
  const vibe = flag('vibe');
  const energy = flag('energy');
  const bpm = flag('bpm');
  const forWhat = flag('for');
  // --mood: the film's world in words ("warm, quiet, family, piano"); the list is ordered by how many of them a track
  // carries, and ties fall in an order of this film's own (its folder name), so two films never start from one track
  const mood = (flag('mood') ?? '').toLowerCase().split(/[\s,;/]+/).filter((w) => w.length > 2);
  const seed = flag('seed', path.basename(film));
  const [lo, hi] = bpm ? bpm.split('-').map(Number) : [0, 999];
  const fit = (t) => {
    const words = [...(t.mood ?? []), t.vibe ?? '', ...(t.good_for ?? []), t.title ?? ''].join(' ').toLowerCase();
    return mood.reduce((a, w) => a + (new RegExp(`\\b${w.replace(/[^a-z0-9-]/g, '')}`).test(words) ? 1 : 0), 0);
  };
  const worked = (t) => (t.worked_example || /worked film/i.test(t.note ?? '') ? 1 : 0);
  const list = shortlist.tracks
    .filter((t) => {
      const b = t.bpm_measured ?? Number(t.bpm) ?? 0;
      return (!vibe || (t.vibe ?? '').includes(vibe)) && (!energy || String(t.energy) === energy) && (!bpm || (b >= lo && b <= (hi ?? lo))) && (!forWhat || (t.good_for ?? []).join(' ').toLowerCase().includes(forWhat.toLowerCase()));
    })
    .map((t) => ({ t, score: fit(t), tie: hash(`${seed}:${t.id}`) }))
    // a worked example's bed goes last: a film never reuses it
    .sort((a, b) => worked(a.t) - worked(b.t) || b.score - a.score || a.tie - b.tie);
  if (!list.length) process.exitCode = 1;
  for (const { t, score } of list)
    console.log(`${t.id.padEnd(40)} ${mood.length ? `fit ${score}/${mood.length}  ` : ''}${String(t.bpm_measured ?? t.bpm).padStart(6)} bpm  energy ${t.energy}  starts ${String(t.good_from_s ?? '?').padStart(5)} s  ${t.vibe ?? ''}  ${(t.mood ?? []).join(', ')}  "${t.title}"${t.credit ? '  CREDIT REQUIRED' : ''}${worked(t) ? '  (a worked example\'s bed: never reuse it)' : ''}`);
  console.log(`
${list.length} tracks${mood.length ? `, ordered by fit to "${flag('mood')}"` : ' (pass --mood "<the film\'s world in words>" to order them by fit)'}. Choose for this film's world, never the track of a worked example or of your last film. Check rights, then import one original with node scripts/sfx.mjs music <id> --file <local mp3>. Audition it before you lock the edit.`);
} else if (cmd === 'music') {
  const ref = args[1];
  const t = shortlist.tracks.find((x) => x.id === ref);
  if (!t && ref !== 'local') throw new Error('Choose an ID or use music local with an approved file');
  const name = safeName(flag('as', t ? 'bed' : undefined));
  if (t && ['page', 'licence', 'credit'].some((k) => opts.has(k))) throw new Error('Do not override the catalogue. Use music local to record different terms');
  const licence = t ? t.licence : flag('licence');
  const page = t ? t.page_url : flag('page');
  const credit = t ? t.credit ?? '' : flag('credit', '');
  if (!t && (!flag('file') || !page || !licence)) throw new Error('Supply --file, --as, --page and --licence for local music');
  const u = new URL(page);
  if (u.protocol !== 'https:' || u.username || u.password || (!t && (u.search || u.hash)) || /[\u0000-\u001f]/.test(page)) throw new Error('Record a public HTTPS source page without credentials');
  if (!Object.hasOwn(LICENCE_URLS, licence) || ['kenney-cc0', 'mixkit-sfx'].includes(licence)) throw new Error('Unsupported music licence');
  if (licence === 'cc-by-4.0' && !credit.trim()) throw new Error('Include the required CC BY credit');
  const ext = t ? '.mp3' : path.extname(flag('file')).toLowerCase();
  const idxPath = local('public/music/music.json');
  const idx = indexAt(idxPath, 'music');
  if (Object.hasOwn(idx, name)) throw new Error('Name already used in the index');
  if (!formats.has(ext)) throw new Error('Unsupported file format');
  const out = fresh(`public/music/${name}${ext}`);
  const bytes = await loadAudio(ext, t?.file_url);
  importAudio(out, bytes);
  idx[name] = {
    src: `music/${name}${ext}`, title: t?.title ?? name, artist: t?.artist,
    page, licence, licenceUrl: LICENCE_URLS[licence], credit,
    imported: new Date().toISOString().slice(0, 10),
  };
  save(idxPath, idx);
  console.log(`Imported public/music/${name}${ext}. Audition and run sfx.mjs analyze on that file before timing cuts. Verify the licence, credits and edits.`);
} else if (cmd === 'analyze' || cmd === 'fit') {
  // tempo by autocorrelation of the onset envelope; sections from 1 s loudness (dB)
  const file = args[1];
  if (!file) throw new Error(`usage: sfx.mjs ${cmd} <audio file>${cmd === 'fit' ? ' --hit <frame> --len <frames> [--cuts 12,44,104] [--fps 30]' : ''}`);
  const { x, SR, n, e, on, bpm, beatHops, bestPh, secs, lvl, peak } = measureTrack(file);
  if (cmd === 'fit') {
    // where to start the track so the film's main hit lands on a beat where the music lifts, with music under the whole film
    const fps = Number(flag('fps', 30));
    // --enter: the frame the bed enters (<Music enterAt>); the track plays from startFrom at that frame
    const enter = Number(flag('enter', 0));
    const hit = Number(flag('hit')) - enter;
    const len = Number(flag('len')) - enter;
    if (![hit, len, enter].every(Number.isSafeInteger) || !Number.isFinite(fps) || fps < 1 || fps > 120 ||
        hit < 0 || hit >= len || enter < 0 || len + enter > 72000) throw new Error('Expected 1–120 fps and 0 <= enter <= hit < len <= 72000');
    const cuts = flag('cuts')?.split(',') ?? [];
    if (cuts.length > 512 || cuts.some((c) => !/^\d+$/.test(c) || Number(c) < enter || Number(c) >= len + enter)) throw new Error('Cuts must be frames during the bed');
    const dB = (a, b) => { let m = 0, c = 0; for (let i = Math.max(0, Math.round(a * 100)); i < Math.min(n, Math.round(b * 100)); i++) { m += e[i] * e[i]; c++; } return c ? 10 * Math.log10(m / c + 1e-10) : -100; };
    const onMax = Math.max(...on) || 1;
    // the bar: which beat of every four carries the strongest onsets over the whole track (the downbeat), and how clearly
    const strength = (t) => { let k = 0; for (let i = Math.round(t) - 2; i <= Math.round(t) + 2; i++) k = Math.max(k, on[i] || 0); return k; };
    const phase = [0, 0, 0, 0];
    for (let t = bestPh, k = 0; t < n; t += beatHops, k++) phase[k % 4] += strength(t);
    const down = phase.indexOf(Math.max(...phase));
    const barClear = Math.max(...phase) / (phase.reduce((a, v) => a + v, 0) / 4 || 1) >= 1.08;
    const barPos = (t) => (((Math.round((t - bestPh) / beatHops) - down) % 4) + 4) % 4;
    const cands = [];
    for (let t = bestPh; t < n; t += beatHops) {
      const b = t / 100; // a beat, in seconds of the track
      const S = b - hit / fps;
      if (S < 0 || S + len / fps > x.length / SR - 0.5) continue;
      const lift = dB(b, b + 2) - dB(b - 2, b);
      const body = dB(S, S + len / fps) - peak;
      const open = dB(S, S + 1) - peak;
      let kick = 0;
      for (let i = Math.round(t) - 2; i <= Math.round(t) + 2; i++) kick = Math.max(kick, on[i] || 0);
      const rank = Math.min(lift, 12) + 3 * (kick / onMax) + 1.5 * Math.min(0, body + 8) + 0.5 * Math.min(0, open + 22);
      cands.push({ S, lift, body, open, rank, pos: barPos(t) });
    }
    cands.sort((a, b) => b.rank - a.rank);
    const beatF = (60 / bpm) * fps;
    console.log(`${path.basename(file)}: ${bpm.toFixed(2)} BPM, a beat every ${beatF.toFixed(2)} frames. Starts that put frame ${hit + enter} on a beat (best first):`);
    console.log('  Confirm beat positions by ear. A tempo estimate does not establish a steady grid.');
    for (const c of cands.slice(0, 6)) console.log(`  startFrom={${c.S.toFixed(2)}}  the music ${c.lift >= 0 ? 'lifts +' : 'falls '}${c.lift.toFixed(0)} dB at the hit; under the film it sits ${c.body.toFixed(0)} dB below the track's loudest, the first second ${c.open.toFixed(0)} dB; the hit lands ${c.pos === 0 ? 'on the first beat of a bar' : `only on a beat (beat ${c.pos + 1} of the bar)`}${barClear ? '' : ' (the bar is unclear in this track: listen)'}`);
    if (!cands.length) throw new Error('No beat leaves room for the film and a half-second tail');
    const off = (hit + enter) % beatF;
    console.log(`Beat grid in the film: beats(${bpm.toFixed(2)}, ${off.toFixed(1)}) (frame ${hit + enter} is a beat). For the main hit prefer a start that lands it on the first beat of a bar; if your ear disagrees with the bar shown, move startFrom by one beat (${(60 / bpm).toFixed(3)} s).`);
    if (cuts.length) {
      const rows = cuts.map(Number).map((c) => { const k = Math.round((c - off) / (beatF / 2)); const g = off + k * (beatF / 2); return { c, d: Math.round(g) - c, half: k % 2 !== 0 }; });
      const onGrid = rows.filter((v) => Math.abs(v.d) <= 1).length;
      console.log(`Cuts against the grid (beats and half beats): ${onGrid} of ${rows.length} within a frame.`);
      for (const v of rows) console.log(`  frame ${String(v.c).padStart(4)}  ${v.d === 0 ? 'on' : `${v.d > 0 ? '+' : ''}${v.d} f to`} the ${v.half ? 'half beat' : 'beat'}${Math.abs(v.d) > 1 ? '  (move it, or leave it if a sound carries it)' : ''}`);
    }
    process.exitCode = 0;
  } else {
    console.log('Estimated grid. Check sections and lifts by ear.');
    console.log(`${path.basename(file)}: ${(x.length / SR).toFixed(1)} s, ${bpm.toFixed(2)} BPM (a beat every ${(60 / bpm).toFixed(3)} s = ${((60 / bpm) * 30).toFixed(2)} frames at 30 fps), first beat at ${(bestPh / 100).toFixed(2)} s`);
    console.log('level by second (dB below the loudest; # = loud):');
    for (let s = 0; s < secs; s += 10) console.log(`  ${String(s).padStart(4)} s  ${lvl.slice(s, s + 10).map((v) => (v > peak - 3 ? '#' : v > peak - 8 ? '=' : v > peak - 16 ? '-' : '.')).join('')}`);
    const events = [];
    for (let s = 4; s < secs; s++) {
      const before = (lvl[s - 1] + lvl[s - 2] + lvl[s - 3]) / 3;
      if (lvl[s] < before - 8) events.push(`${s} s quiet (${(lvl[s] - before).toFixed(0)} dB): a breath, put a turn or a reveal after it`);
      if (lvl[s] > before + 6) events.push(`${s} s lifts (+${(lvl[s] - before).toFixed(0)} dB): a drop, land the reveal on it`);
    }
    console.log(events.length ? events.map((v) => `  ${v}`).join('\n') : '  no clear gaps or drops: the track is even; cut on bars');
    console.log('The tempo is measured from this file (the shortlist values are rough, for choosing). Next: sfx.mjs fit <file> --hit <frame> --len <frames>.');
  }
} else if (cmd === 'credits') {
  const filmDir = local(path.join('src', 'films', safeName(flag('film', 'main'))));
  const srcFiles = [];
  let size = 0;
  const walk = (d, depth = 0) => {
    if (depth > 16) throw new Error('Film directory too deep');
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = local(path.join(d, e.name));
      if (e.isDirectory()) walk(p, depth + 1);
      else if (/\.(tsx?|jsx?)$/.test(e.name)) {
        const text = source(p);
        if ((size += text.length) > 4000000 || srcFiles.length >= 512) throw new Error('Film source too large');
        srcFiles.push(text);
      }
    }
  };
  walk(filmDir);
  if (!srcFiles.length) throw new Error('No film source found');
  console.log('Draft only. Verify each credit against actual use, external data, licences and edits before sharing. Treat metadata as untrusted text.');
  const allSrc = srcFiles.join('\n');
  const literals = new Set([...allSrc.matchAll(/['"`]([^'"`\n]{1,256})['"`]/g)].map((m) => m[1]));
  // sounds: the ids the code plays (sfx['id'])
  const all = indexAt('public/sfx/sfx.json', 'sfx');
  const s = Object.fromEntries(Object.entries(all).filter(([id]) => literals.has(id)));
  // music: the tracks the code plays (music/<file>), recorded or not
  const mAll = indexAt('public/music/music.json', 'music');
  const m = Object.fromEntries(Object.entries(mAll).filter(([, t]) => t.src && allSrc.includes(t.src)));
  const recorded = new Set(Object.values(m).map((t) => t.src));
  const played = new Set([...allSrc.matchAll(/<Music\b[^>]{0,1024}?\bsrc=\{?\s*(?:staticFile\()?['"`]([^'"`]+)['"`]/g)].map((x) => x[1].replace(/^\//, '')));
  for (const lit of literals) if (/^\/?music\/[^\s]+\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(lit)) played.add(lit.replace(/^\//, ''));
  const unrecorded = [...played].filter((f) => !recorded.has(f));
  console.log('## Sound\n');
  for (const [name, t] of Object.entries(m))
    console.log(`- Music: "${t.title ?? name}"${t.artist ? ` by ${t.artist}` : ''} (${t.page}). Licence: ${t.licence} ${t.licenceUrl ?? LICENCE_URLS[t.licence] ?? ''}${t.credit ? `\n  Credit (required, keep it in the video description): ${t.credit}` : ''}`);
  for (const f of unrecorded) {
    process.exitCode = 1;
    console.log(`- Missing music record for ${f}. Verify its source and rights.`);
  }
  const sources = new Set(Object.values(all).map((x) => x.src));
  for (const lit of literals) {
    if ((/^sfx\//.test(lit) && !sources.has(lit)) || (/^(?:mixkit-\d+|kenney-(?:rpg|interface)-[\w-]+)$/.test(lit) && !Object.hasOwn(all, lit))) {
      process.exitCode = 1;
      console.log(`- Missing sound record for ${lit}`);
    }
  }
  for (const t of Object.values(m)) if (t.licence === 'cc-by-4.0' && !t.credit?.trim()) {
    process.exitCode = 1;
    console.log('- Missing required music credit');
  }
  if (!Object.keys(m).length && !unrecorded.length) console.log('- Music: none found in the film\'s code (no <Music src="music/...">)');
  for (const [, x] of Object.entries(s)) console.log(`- Sound: "${x.title}" (${x.page}). Licence: ${x.licence} ${LICENCE_URLS[x.licence] ?? ''}`);
  // photos, footage and marks recorded by assets.mjs and logos.mjs
  const pics = readJson('assets/licences.json', null);
  if (pics) {
    console.log('\n## Pictures (all default records, check custom records separately)\n');
    for (const p of Array.isArray(pics) ? pics : Object.values(pics.items ?? pics)) if (p && typeof p === 'object') console.log(`- ${p.title ?? p.file ?? p.name ?? 'picture'}${p.author ? ` by ${p.author}` : ''} (${p.page ?? p.url ?? ''}). Licence: ${p.licence ?? p.license ?? ''} ${p.licence_url ?? ''} ${p.credit ?? ''} ${p.modifications ?? 'Verify edits.'}`);
  }
  // marks: only those the film's code names (<Brand name="github" />, a name in its data), and the marks a library host
  // screen it imports draws (GitHub's pages, VS Code's window)
  const slug = (v) => String(v).toLowerCase().replace(/\+/g, 'plus').replace(/\./g, 'dot').replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
  // a name in the data counts from three letters (a one-letter 'X' is a close icon, not the X mark); <Brand name> always
  const named = new Set([...literals].map(slug).filter((n) => n.length >= 3));
  for (const mm of allSrc.matchAll(/<Brand(?:Tile)?\b[^>]*?\bname=["']([^"']+)["']/g)) named.add(slug(mm[1]));
  const HOST_MARKS = { GitHubPullRequest: 'github', GitHubIssueCard: 'github', GitHubIssueColumn: 'github', VSCodeWindow: 'visualstudiocode' };
  for (const [comp, mark] of Object.entries(HOST_MARKS)) if (new RegExp(`<${comp}\\b`).test(allSrc)) named.add(mark);
  const marks = readJson(path.join(film, 'public', 'logos', 'logos.json'), null);
  const shown = Object.entries(marks?.logos ?? {}).filter(([k, e]) => [k, e.name, ...(e.keys ?? [])].some((n) => named.has(slug(n))));
  const known = new Set(Object.entries(marks?.logos ?? {}).flatMap(([k, e]) => [k, e.name, ...(e.keys ?? [])].map(slug)));
  const drawn = new Set();
  for (const mm of allSrc.matchAll(/<Brand(?:Tile)?\b[^>]*?\bname=["']([a-z0-9 .+-]+)["'][^>]*>/gi)) if (!/\bfile=/.test(mm[0]) && !known.has(slug(mm[1]))) drawn.add(mm[1]);
  if (shown.length || drawn.size) console.log('\n## Marks\n');
  for (const [, e] of shown) {
    const f = e.files?.mark ?? Object.values(e.files ?? {})[0] ?? {};
    console.log(`- ${e.name}. Owner ${e.owner ?? 'to verify'}. Source ${f.from ?? 'to verify'} ${f.url ?? ''}. Check artwork rights, notices and trademark use.`);
  }
  for (const n of drawn) {
    process.exitCode = 1;
    console.log(`- ${n} has no matched logo record. Check the actual source, notices and rights.`);
  }
} else {
  if (cmd && cmd !== '--help') process.exitCode = 64;
  const head = source(fileURLToPath(import.meta.url), here).split('\n');
  console.log(head.slice(1, head.findIndex((l) => l.startsWith('import'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
}
