#!/usr/bin/env node
// Build the soundtrack from the timeline: music bed, sound effects and voice, mixed to a loudness target.
//   node sound.mjs [project] [--lufs -14] [--stems]
// Reads build/timeline.json (scene times and v.sfx cues), sound.json (the music plan)
// and build/voice.json (from voice.py). Everything is synthesised here, so there is nothing to license.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { args, die, run } from './lib.mjs';

const a = args(), dir = resolve(a._[0] || '.'), build = join(dir, 'build'), R = 48000, TAU = Math.PI * 2;
const read = (p, d) => existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : d;
const tl = read(join(build, 'timeline.json')); if (!tl) die('No build/timeline.json. Run: node render.mjs --timeline');
const plan = read(join(dir, 'sound.json'), {}), voice = read(join(build, 'voice.json'), []);
const N = Math.ceil(tl.duration * R);
const bus = () => [new Float32Array(N), new Float32Array(N)];
const music = bus(), fx = bus(), vox = bus();

let seed = 7; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2147483648 - 1; };
const hz = m => 440 * 2 ** ((m - 69) / 12);
// fn(i, t) returns a sample, or [left, right].
function put(to, at, dur, gain, pan, fn) {
  const s = Math.round(at * R), n = Math.round(dur * R), l = Math.cos((pan + 1) * Math.PI / 4) * gain, r = Math.sin((pan + 1) * Math.PI / 4) * gain, edge = Math.min(n / 2, .004 * R);
  for (let i = 0; i < n; i++) { const v = fn(i, i / R), k = s + i; if (k < 0 || k >= N) continue; const e = Math.min(1, i / 24, (n - i) / edge); to[0][k] += (v.length ? v[0] : v) * l * e; to[1][k] += (v.length ? v[1] : v) * r * e; }
}
function filter() { let lo = 0, bp = 0; return (x, f, q = .7) => { const g = 2 * Math.sin(Math.PI * Math.min(f, R / 6.5) / R); lo += g * bp; const hi = x - lo - bp / q; bp += g * hi; return { lo, bp, hi }; }; }

// ---------- sound effects ----------
const FX = {
  whoosh(at, o) { const d = o.dur || .55, f = filter(), g = filter(); put(fx, at - d * .6, d, .34 * o.gain, o.pan || 0, (i, t) => { const p = t / d, env = Math.sin(Math.PI * p ** .8) ** 2, c = 300 + 3600 * Math.sin(Math.PI * p) ** 1.6; return [f(rnd(), c, 1.1).bp * env, g(rnd(), c * 1.07, 1.1).bp * env]; }); },
  tick(at, o) { const f = o.note ? hz(o.note) : 2100; put(fx, at, .05, .16 * o.gain, o.pan || 0, (i, t) => Math.sin(TAU * f * t) * Math.exp(-t * 130) + rnd() * .35 * Math.exp(-t * 700)); },
  pop(at, o) { let ph = 0; const f = o.note ? hz(o.note) : 420; put(fx, at, .16, .3 * o.gain, o.pan || 0, (i, t) => { ph += TAU * (f + f * 1.3 * (1 - Math.exp(-t * 60))) / R; return Math.sin(ph) * Math.exp(-t * 34); }); },
  thud(at, o) { let ph = 0; const f = filter(); put(fx, at, .5, .72 * o.gain, 0, (i, t) => { ph += TAU * (46 + 110 * Math.exp(-t * 34)) / R; return Math.tanh(1.5 * Math.sin(ph)) * Math.exp(-t * 9) + f(rnd(), 900).lo * .5 * Math.exp(-t * 60); }); },
  key(at, o) { const f = filter(), c = 1700 + 500 * rnd(); put(fx, at, .045, .22 * o.gain, .2 * rnd(), (i, t) => f(rnd(), c, 2).bp * Math.exp(-t * 170) + Math.sin(TAU * 190 * t) * .4 * Math.exp(-t * 110)); },
  riser(at, o) { const d = o.dur || 1.5, f = filter(); let ph = 0; put(fx, at - d, d, .2 * o.gain, 0, (i, t) => { const p = t / d; ph += TAU * (110 + 330 * p * p) / R; return (f(rnd(), 400 + 6000 * p * p, 1.4).bp * .9 + Math.sin(ph) * .25) * p ** 2.4; }); },
  chime(at, o) { const m = o.note || 76; [0, 7, 12].forEach((s, j) => put(fx, at + j * .055, 1.4, .1 * o.gain, (j - 1) * .4, (i, t) => (Math.sin(TAU * hz(m + s) * t) + .3 * Math.sin(TAU * hz(m + s) * 2.76 * t) * Math.exp(-t * 9)) * Math.exp(-t * 4.2))); },
  buzz(at, o) { put(fx, at, .34, .15 * o.gain, 0, (i, t) => Math.tanh(3 * Math.sin(TAU * 92 * t) + 2 * Math.sin(TAU * 98 * t)) * Math.exp(-t * 6)); },
};
const cues = [...tl.cues, ...(plan.sfx || [])];
for (const c of cues) { if (!FX[c.kind]) die(`Unknown sound "${c.kind}". Known: ${Object.keys(FX).join(', ')}`); FX[c.kind](c.t, { gain: 1, ...c }); }

// ---------- music ----------
// {bpm, key: "A", mode: "minor", chords: ["i","VI","III","VII"], sections: [{at, layers: ["pad","bass","kick","hat","clap","arp"]}]}
if (plan.bpm) {
  const beat = 60 / plan.bpm, bar = beat * 4, offset = plan.offset || 0, minor = plan.mode !== 'major';
  const root = { C: 0, 'C#': 1, Db: 1, D: 2, Eb: 3, 'D#': 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, Ab: 8, 'G#': 8, A: 9, Bb: 10, 'A#': 10, B: 11 }[plan.key || 'A'];
  if (root === undefined) die('sound.json: unknown key ' + plan.key);
  const scale = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11], roman = { i: 0, ii: 1, iii: 2, iv: 3, v: 4, vi: 5, vii: 6 };
  const degree = d => scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  const chords = (plan.chords || (minor ? ['i', 'VI', 'III', 'VII'] : ['I', 'V', 'vi', 'IV'])).map(c => { const d = roman[c.toLowerCase()]; if (d === undefined) die('sound.json: unknown chord ' + c); return d; });
  const sections = (plan.sections || [{ at: 0, layers: ['pad', 'bass', 'kick', 'hat'] }]).slice().sort((x, y) => x.at - y.at);
  const on = (t, l) => { let s = null; for (const x of sections) if (t >= x.at - .02) s = x; return s ? s.layers.includes(l) : false; };
  const kicks = [], tail = tl.duration;
  for (let b = 0, t = offset; t < tail; t = offset + ++b * beat) {
    if (on(t, 'kick')) { kicks.push(t); let ph = 0; put(music, t, .32, .52, 0, (i, s) => { ph += TAU * (48 + 130 * Math.exp(-s * 42)) / R; return Math.sin(ph) * Math.exp(-s * 13) + rnd() * .1 * Math.exp(-s * 320); }); }
    if (on(t, 'clap') && b % 2) { const f = filter(); put(music, t, .2, .22, .06, (i, s) => f(rnd(), 1700, 1.3).bp * (Math.exp(-s * 26) + .6 * Math.exp(-Math.abs(s - .012) * 420))); }
    if (on(t, 'hat')) for (let h = 0; h < 4; h++) { const f = filter(); put(music, t + h * beat / 4, .05, [.05, .025, .085, .03][h], .25, (i, s) => f(rnd(), 7000).hi * Math.exp(-s * 95)); }
  }
  const pump = t => { let k = 9; for (const x of kicks) if (x <= t) k = t - x; else break; return .45 + .55 * Math.min(1, k / (beat * .6)); };
  for (let b = 0, t = offset; t < tail; t = offset + ++b * bar) {
    const d = chords[b % chords.length], tones = [0, 2, 4, 6].map(x => 48 + root + degree(d + x)).map(m => m > 62 + root % 5 ? m - 12 : m);
    if (on(t, 'pad')) tones.forEach((m, j) => {
      const f = filter(), g = filter(), q = hz(m), dur = bar * 1.12, det = [0, .0035, -.004].map(x => q * (1 + x)), ph = det.map(() => (rnd() + 1) / 2);
      let duck = 1; put(music, t, dur, .055, (j - 1.5) * .3, (i, s) => { let x = 0; det.forEach((h, k) => { ph[k] = (ph[k] + h / R) % 1; x += 2 * ph[k] - 1; }); if (i % 64 === 0) duck = pump(t + s); const env = Math.min(1, s / .35, (dur - s) / .5) * duck, c = 500 + 700 * Math.sin(Math.PI * s / dur); return [f(x, c).lo * env, g(x, c * 1.12).lo * env]; });
    });
    if (on(t, 'bass')) [0, 1.5, 2.5, 3].forEach((q, j) => { const h = hz(36 + root + degree(d) - (root > 6 ? 12 : 0)), len = beat * (j === 2 ? .45 : .8); let duck = 1; put(music, t + q * beat, len, .3, 0, (i, s) => { if (i % 64 === 0) duck = pump(t + q * beat + s); return Math.tanh(1.6 * (Math.sin(TAU * h * s) + .25 * Math.sin(TAU * 2 * h * s))) * Math.min(1, s / .008) * Math.exp(-s * 2) * duck; }); });
    for (let q = 0; q < 16; q++) { const at = t + q * beat / 4; if (!on(at, 'arp') || [3, 7, 10, 14].includes(q)) continue; const h = hz(tones[(q * 3 + b) % 4] + 12 + (q % 8 > 4 ? 12 : 0)); for (const [dl, g] of [[0, .07], [beat * .75, .028], [beat * 1.5, .012]]) put(music, at + dl, .3, g, Math.sin(q * 2.4) * .55, (i, s) => (Math.sin(TAU * h * s) + .35 * Math.sin(TAU * 2 * h * s)) * Math.exp(-s * 15)); }
  }
}
if (plan.file) { // your own licensed track instead of, or under, the synthesised bed
  const r = run('ffmpeg', ['-loglevel', 'error', '-ss', String(plan.fileStart || 0), '-i', resolve(dir, plan.file), '-t', String(tl.duration), '-ar', String(R), '-ac', '2', '-f', 'f32le', '-'], { encoding: 'buffer' });
  const f = new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length & ~7)));
  for (let i = 0; i < f.length / 2 && i < N; i++) { music[0][i] += f[2 * i]; music[1][i] += f[2 * i + 1]; }
}
const fi = (plan.fadeIn ?? .05) * R, fo = (plan.fadeOut ?? 1.6) * R;
for (let i = 0; i < N; i++) { const g = Math.min(1, i / Math.max(1, fi), (N - i) / Math.max(1, fo)); music[0][i] *= g; music[1][i] *= g; }

// ---------- voice ----------
for (const l of voice) {
  // Remove rumble, tame peaks, and lift presence a little; TTS is usually dull and uneven.
  const r = run('ffmpeg', ['-loglevel', 'error', '-i', join(build, l.file), '-af', 'highpass=f=75,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=1.5,equalizer=f=3200:t=q:w=1:g=1.5', '-ar', String(R), '-ac', '1', '-f', 'f32le', '-'], { encoding: 'buffer' });
  const f = new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length & ~3))), s = Math.round(l.start * R);
  if (s + f.length > N + R * .05) console.warn(`warning: line "${l.id}" runs past the end of the video`);
  for (let i = 0; i < f.length && s + i < N; i++) { vox[0][s + i] += f[i]; vox[1][s + i] += f[i]; }
}

// ---------- mix ----------
const rms = b => { let e = 0, n = 0; for (let i = 0; i < N; i += 960) { let p = 0; for (let k = i; k < Math.min(N, i + 960); k++) p += b[0][k] ** 2 + b[1][k] ** 2; p /= 1920; if (p > 1e-6) { e += p; n++; } } return n ? Math.sqrt(e / n) : 0; };
const scaleTo = (b, db) => { const r = rms(b); if (!r) return; const g = 10 ** (db / 20) / r; for (const c of b) for (let i = 0; i < N; i++) c[i] *= g; };
const talk = voice.length > 0;
scaleTo(vox, -19); scaleTo(music, (talk ? -27 : -19) + (plan.musicGain || 0));
if (talk) { // duck: fast down, slow up, looking 60 ms ahead so the first syllable is clear
  const depth = 10 ** ((plan.duck ?? -7) / 20), look = Math.round(.06 * R); let g = 1; const spans = voice.map(l => [l.start * R - look, l.end * R]);
  for (let i = 0; i < N; i++) { const w = spans.some(([x, y]) => i >= x && i < y) ? depth : 1; g += (w - g) * (w < g ? .0009 : .00005); music[0][i] *= g; music[1][i] *= g; }
}
function wav(file, b) {
  const buf = Buffer.alloc(44 + N * 8); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 8, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(3, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(R, 24); buf.writeUInt32LE(R * 8, 28); buf.writeUInt16LE(8, 32); buf.writeUInt16LE(32, 34); buf.write('data', 36); buf.writeUInt32LE(N * 8, 40);
  for (let i = 0; i < N; i++) { buf.writeFloatLE(b[0][i], 44 + i * 8); buf.writeFloatLE(b[1][i], 48 + i * 8); } writeFileSync(file, buf);
}
mkdirSync(build, { recursive: true });
const sum = bus(), fxg = 10 ** ((plan.sfxGain || 0) / 20) * (talk ? .55 : .8);
for (const c of [0, 1]) for (let i = 0; i < N; i++) sum[c][i] = music[c][i] + fx[c][i] * fxg + vox[c][i];
if (a.stems) { wav(join(build, 'stem-music.wav'), music); wav(join(build, 'stem-sfx.wav'), fx); wav(join(build, 'stem-voice.wav'), vox); }
const raw = join(build, 'mix-raw.wav'); wav(raw, sum);

// Two passes: measure, then a linear gain into a true-peak limiter. One-pass loudnorm pumps.
const I = +(a.lufs ?? plan.lufs ?? -14), TP = +(plan.truePeak ?? -1.5);
const measure = f => { const e = run('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr.split('Summary:').pop(); return { i: +/I:\s+(-?[\d.]+|-inf)/.exec(e)[1], tp: +/Peak:\s+(-?[\d.]+|-inf)/.exec(e)[1] }; };
const m = measure(raw), out = join(build, 'mix.wav');
if (!Number.isFinite(m.i)) die('The mix is silent: add cues, a music plan or a voice.');
let gain = I - m.i, r;
for (let k = 0; k < 3; k++) { // the limiter takes a little loudness away, so correct for it
  run('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-af', `volume=${gain}dB,aresample=192000,alimiter=limit=${10 ** (TP / 20)}:attack=3:release=80:level=false,aresample=48000`, '-c:a', 'pcm_s24le', out]);
  r = measure(out); if (Math.abs(r.i - I) < .3) break; gain += I - r.i;
}
console.log(`${out}  ${r.i} LUFS, ${r.tp} dBTP, ${cues.length} cues, ${voice.length} voice lines`);
