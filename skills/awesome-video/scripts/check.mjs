#!/usr/bin/env node
// Look for the faults that viewers notice, in the page and in the finished file.
//   node check.mjs [project] [--video build/video.mp4] [--step 0.2] [--lufs -14] [--json]
// Writes build/sheet.png (three frames per scene, labelled), build/strip.png (four frames a second,
// when there is a rendered file) and build/check.json.
// Exit code 1 means at least one FAIL. A WARN is a question for your eyes, not a verdict.
// Mark intentional exceptions in the HTML: data-allow="small safe overlap contrast read size colour", or data-decor for texture.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { args, browser, open, playwright, run, serve, ts } from './lib.mjs';

const a = args(), dir = resolve(a._[0] || '.'), build = join(dir, 'build');
const srv = await serve(dir), b = await browser(playwright(dir)), { page, info, errors } = await open(b, srv.url);
const out = [], seen = new Set();
const say = (level, rule, t, msg) => { const k = rule + '|' + msg.replace(/\d+/g, '#'); if (seen.has(k)) return; seen.add(k); out.push({ level, rule, t: t === null ? null : +t.toFixed(2), msg }); };
errors.forEach(e => say('FAIL', 'page-error', null, e));

const W = info.width, H = info.height, short = Math.min(W, H), tall = H > W;
// Phones show a 1080-wide vertical video at about a third of its size, so it needs larger type.
const minPx = Math.floor(short * (tall ? .033 : .026));
const safe = tall ? { l: W * .055, r: W * .055, t: H * .11, b: H * .17 } : { l: W * .04, r: W * .04, t: H * .04, b: H * .04 };
await page.addStyleTag({ content: '*{pointer-events:auto!important}' });

// Runs in the page: every readable piece of text at time t.
const texts = t => page.evaluate(async t => {
  await window.__video.seek(t);
  const allowed = e => { let s = ''; for (; e; e = e.parentElement) s += ' ' + ((e.dataset || {}).allow || ''); return s; }; // a mark holds for everything inside it
  // SVG letters are sized in viewBox units; a camera move is not part of the size.
  const view = e => { const s = e instanceof SVGElement && e.ownerSVGElement, v = s && s.viewBox.baseVal; if (!v || !v.width || !v.height) return 1; const x = s.clientWidth / v.width, y = s.clientHeight / v.height; return (/slice/.test(s.getAttribute('preserveAspectRatio')) ? Math.max(x, y) : Math.min(x, y)) || 1; };
  const host = e => { while (e.parentElement && e.parentElement.id !== 'stage' && (e.classList.contains('word') || e.classList.contains('char') || getComputedStyle(e).display === 'inline')) e = e.parentElement; return e; };
  const groups = new Map(), walk = document.createTreeWalker(document.querySelector('#stage'), NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    if (!n.textContent.trim()) continue;
    const e = n.parentElement; if (e.closest('[data-decor],script,style,defs')) continue;
    let o = 1; for (let p = e; p && p.id !== 'stage'; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden') { o = 0; break; } o *= +c.opacity; }
    if (o < .5) continue;
    const r = document.createRange(); r.selectNodeContents(n); const box = r.getBoundingClientRect(); if (box.width < 1 || box.height < 1) continue;
    // A line box is taller than its letters; trim it so that tight leading is not called a collision.
    const q = { left: box.left, right: box.right, top: box.top + box.height * .13, bottom: box.bottom - box.height * .17, width: box.width, height: box.height };
    const h = host(e); if (!groups.has(h)) groups.set(h, { l: 1e9, t: 1e9, r: -1e9, b: -1e9, text: '', n: 0, hit: 0, px: 1e9, big: 0, sizes: [], inks: [] });
    const g = groups.get(h), cs = getComputedStyle(e), k = e.offsetHeight ? e.getBoundingClientRect().height / e.offsetHeight : 1;
    g.l = Math.min(g.l, q.left); g.t = Math.min(g.t, q.top); g.r = Math.max(g.r, q.right); g.b = Math.max(g.b, q.bottom); g.text += n.textContent; g.n++;
    const size = parseFloat(cs.fontSize) * view(e), px = size * (k > 0 && Math.abs(k - 1) > .03 ? k : 1); g.px = Math.min(g.px, px); g.big = Math.max(g.big, px);
    const ok = allowed(e), ink = e instanceof SVGElement ? cs.fill : cs.webkitTextFillColor;
    g.sizes.push(/size/.test(ok) ? null : size); g.inks.push(/colou?r/.test(ok) || /^(none|url)/.test(ink) ? null : ink);
    // Is it really visible here, or behind something solid? (Hit testing respects clip-path.)
    const x = (Math.max(0, q.left) + Math.min(innerWidth, q.right)) / 2, y = (Math.max(0, q.top) + Math.min(innerHeight, q.bottom)) / 2;
    for (const top of document.elementsFromPoint(x, y)) {
      if (top === e || h.contains(top)) { g.hit++; break; }
      const c = getComputedStyle(top), alpha = /(?:rgba\(.*,|\/)\s*([\d.]+)\)$/.exec(c.backgroundColor);
      if (top.contains(h) || /^(IMG|CANVAS|VIDEO)$/.test(top.tagName) || (top instanceof SVGGeometryElement && c.fill !== 'none') || c.backgroundImage !== 'none' || (!(top instanceof SVGElement) && (!alpha || +alpha[1] > .5))) { if (+c.opacity > .5 && !('decor' in top.dataset)) break; }
    }
  }
  let id = 0; const list = [];
  for (const [e, g] of groups) {
    if (!g.hit || g.r < 0 || g.l > innerWidth || g.b < 0 || g.t > innerHeight) continue; // hidden behind something else, or off screen
    if (!e.dataset.vid) e.dataset.vid = Math.random().toString(36).slice(2) + id++;
    const allow = allowed(e), sc = window.__video.scenes.filter(s => s.el.contains(e))[0];
    list.push({ id: e.dataset.vid, tag: (sc ? '#' + sc.name + ' ' : '') + '"' + g.text.trim().replace(/\s+/g, ' ').slice(0, 44) + '"', key: g.text.trim(), words: g.text.trim().split(/\s+/).length, allow, caption: !!e.closest('.captions'), scene: sc ? sc.name : '', ...g });
  }
  return list;
}, t);

// The film's own numbers: every --type-* and --color-* declared on :root.
const system = await page.evaluate(() => {
  const names = new Set(), scan = rules => { for (const r of rules) { try { if (r.styleSheet) scan(r.styleSheet.cssRules); else if (r.cssRules) scan(r.cssRules); } catch { /* from another origin */ } if (r.style && /(^|,)\s*(:root|html)\s*(,|$)/.test(r.selectorText || '')) for (const n of r.style) if (/^--(type|colou?r)-/.test(n)) names.add(n); } };
  for (const s of document.styleSheets) try { scan(s.cssRules); } catch { /* a sheet from another origin */ }
  const probe = document.querySelector('#stage').appendChild(document.createElement('i')), sizes = [], inks = [], unread = [];
  for (const n of names) {
    probe.style.cssText = ''; const p = n.startsWith('--type-') ? 'fontSize' : 'color'; probe.style[p] = `var(${n})`;
    const raw = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); if (!CSS.supports(p === 'color' ? 'color' : 'font-size', raw)) { unread.push(n); continue; }
    if (p === 'color') inks.push(getComputedStyle(probe).color); else sizes.push(parseFloat(getComputedStyle(probe).fontSize));
  }
  probe.remove(); return { sizes, inks, unread };
});
// Any CSS colour to [r, g, b, a]. The browser draws the rarer syntaxes; some browsers add noise to that, so read the plain ones directly.
const rgba = list => page.evaluate(list => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', { willReadFrequently: true }); return list.map(v => { const n = (v.match(/[\d.]+/g) || []).map(Number), a = Math.round((n[3] === undefined ? 1 : n[3]) * 255); if (/^rgba?\(/.test(v)) return [n[0], n[1], n[2], a]; if (/^color\(srgb [\d.]+ [\d.]+ [\d.]+( \/ [\d.]+)?\)$/.test(v)) return [...n.slice(0, 3).map(c => Math.round(c * 255)), a]; x.clearRect(0, 0, 1, 1); x.fillStyle = '#000'; x.fillStyle = v; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; }); }, list);
const usedSizes = new Map(), usedInks = new Map();

const step = +(a.step || .2), life = new Map(); let prev = new Map();
for (let t = 0; t < info.duration; t += step) {
  const now = await texts(t), cur = new Map(now.map(x => [x.id, x]));
  for (const x of now) {
    const p = prev.get(x.id), still = p && Math.hypot(p.l - x.l, p.t - x.t) < 14 && Math.abs(p.r - p.l - x.r + x.l) < 14;
    if (!still) continue;
    if (!x.caption) {
      // Each piece of text is compared with itself, so a colour on its way from one value to another does not count.
      x.sizes.forEach((v, i) => { if (v !== null && p.sizes[i] === v && !usedSizes.has(v)) usedSizes.set(v, { t, tag: x.tag }); });
      x.inks.forEach((v, i) => { if (v !== null && p.inks[i] === v && !usedInks.has(v)) usedInks.set(v, { t, tag: x.tag }); });
    }
    const L = life.get(x.id) || { ...x, held: 0, at: t }; L.held += step; L.words = Math.max(L.words, x.words); life.set(x.id, L);
    if (x.px < minPx && !x.allow.includes('small')) say('FAIL', 'small-text', t, `${x.tag} is ${Math.round(x.px)}px; the minimum at this size is ${Math.round(minPx)}px`);
    if ((x.l < -2 || x.r > W + 2 || x.t < -2 || x.b > H + 2) && !x.allow.includes('safe')) say('FAIL', 'cut-off', t, `${x.tag} runs off the frame`);
    else if ((x.l < safe.l - 1 || x.r > W - safe.r + 1 || x.t < safe.t - x.big * .25 || x.b > H - safe.b + x.big * .25) && !x.allow.includes('safe')) say('WARN', 'safe-zone', t, `${x.tag} enters the outer margin${tall ? ', where app buttons cover it' : ''}`);
    for (const y of now) if (x.id < y.id && prev.has(y.id) && !x.allow.includes('overlap') && !y.allow.includes('overlap')) {
      const q = prev.get(y.id); if (Math.hypot(q.l - y.l, q.t - y.t) >= 14) continue;
      const m = Math.min(x.px, y.px) * .22, ox = Math.min(x.r, y.r) - Math.max(x.l, y.l), oy = Math.min(x.b, y.b) - Math.max(x.t, y.t);
      if (ox > m && oy > m * 1.6) say('FAIL', 'overlap', t, `${x.tag} collides with ${y.tag}`);
    }
  }
  prev = cur;
}
for (const L of life.values()) { // subtitle practice: about 3 words a second, plus time to find the text
  const need = L.caption ? 0 : .4 + L.words * .27;
  if (L.held + step < need && !L.allow.includes('read')) say(L.held + step < need * .6 ? 'FAIL' : 'WARN', 'reading-time', L.at, `${L.tag} holds still for ${L.held.toFixed(1)}s; ${L.words} words need about ${need.toFixed(1)}s`);
}

// Solid areas that keep one colour for at least two of three moments in a scene, and cover 0.5% of the frame.
if (system.inks.length) for (const s of info.scenes) {
  const n = new Map();
  for (const p of [.3, .55, .8]) for (const [id, v, tag] of await page.evaluate(async t => {
    await window.__video.seek(t); const list = [];
    for (const e of document.querySelectorAll('#stage, #stage *')) {
      if (e.closest('[data-decor],defs,.captions,script,style') || e.closest('[data-allow*="color"],[data-allow*="colour"]') || (e.id === 'stage' && /^(#000|rgb\(0, 0, 0\))$/.test(e.style.background))) continue; // the last one is stage.js's own default
      const c = getComputedStyle(e), v = e instanceof SVGLineElement || (e instanceof SVGGeometryElement && c.fillOpacity < .05) ? 'none' : e instanceof SVGGeometryElement ? c.fill : e instanceof SVGElement ? 'none' : c.backgroundColor; if (v === 'none' || v.startsWith('url')) continue;
      const r = e.getBoundingClientRect(), w = Math.min(innerWidth, r.right) - Math.max(0, r.left), h = Math.min(innerHeight, r.bottom) - Math.max(0, r.top); if (w <= 0 || h <= 0 || w * h < innerWidth * innerHeight * .005) continue;
      let o = 1; for (let p = e; p; p = p.parentElement) { const q = getComputedStyle(p); o = q.display === 'none' || q.visibility === 'hidden' ? 0 : o * q.opacity; } if (o < .5) continue;
      if (!e.dataset.fid) e.dataset.fid = Math.random().toString(36).slice(2);
      const sc = window.__video.scenes.find(s => s.el.contains(e)); list.push([e.dataset.fid, v, (sc ? '#' + sc.name + ' ' : '') + e.tagName.toLowerCase() + (e.classList[0] ? '.' + e.classList[0] : e.id ? '#' + e.id : '')]);
    }
    return list;
  }, s.start + s.dur * p)) { const k = id + v; n.set(k, (n.get(k) || 0) + 1); if (n.get(k) === 2 && !usedInks.has(v)) usedInks.set(v, { t: s.start + s.dur * p, tag }); }
}
const some = l => l.slice(0, 5).join(', ') + (l.length > 5 ? ` and ${l.length - 5} more` : '');
if (system.sizes.length) {
  const off = [...usedSizes].filter(([v]) => !system.sizes.some(s => Math.abs(s - v) < .6)).sort((x, y) => x[0] - y[0]);
  if (off.length) say('WARN', 'off-scale', off[0][1].t, `${off.length} text size${off.length > 1 ? 's are' : ' is'} not a --type-* value: ${some(off.map(([v, u]) => `${+v.toFixed(1)}px ${u.tag}`))}`);
} else {
  const all = [...usedSizes.keys()].sort((x, y) => x - y), near = all.flatMap((v, i) => i && v / all[i - 1] < 1.12 && v - all[i - 1] >= .6 ? [`${+all[i - 1].toFixed(1)} and ${+v.toFixed(1)} px`] : []);
  if (near.length) say('WARN', 'near-sizes', null, `the film uses ${all.length} text sizes, and some are almost the same: ${some(near)}. Fix a short list as --type-* in :root`);
}
if (system.inks.length) {
  const keys = [...usedInks.keys()], vals = await rgba(keys), list = await rgba(system.inks), hex = c => '#' + c.slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join('');
  const off = new Map(); keys.forEach((k, i) => { const c = vals[i]; if (c[3] > 12 && !list.some(l => Math.abs(l[0] - c[0]) + Math.abs(l[1] - c[1]) + Math.abs(l[2] - c[2]) <= (c[3] < 255 ? 24 : 6)) && !off.has(hex(c))) off.set(hex(c), usedInks.get(k)); });
  if (off.size) say('WARN', 'off-palette', [...off.values()][0].t, `${off.size} colour${off.size > 1 ? 's are' : ' is'} not a --color-* value: ${some([...off].map(([h, u]) => `${h} ${u.tag}`))}${system.unread.length ? `. Not readable as a colour or size: ${some(system.unread)}` : ''}`);
}

// Contrast is measured on real pixels: the same frame with and without its text.
const load = png => page.evaluate(async d => { const i = new Image(); i.src = d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); return (window.__px = window.__px || []).push(x.getImageData(0, 0, c.width, c.height)) - 1; }, 'data:image/png;base64,' + png.toString('base64'));
const shots = [];
for (const s of info.scenes) {
  for (const p of [.18, .55, .9]) { const t = s.start + s.dur * p; await page.evaluate(t => window.__video.seek(t), t); shots.push({ scene: s.name, t, img: await page.screenshot({ type: 'jpeg', quality: 80 }) }); }
  const t = s.start + s.dur * .62, list = (await texts(t)).filter(x => !x.allow.includes('contrast') && x.r > 0 && x.l < W && x.b > 0 && x.t < H);
  if (!list.length) continue;
  const A = await load(await page.screenshot({ type: 'png' }));
  const st = await page.addStyleTag({ content: '#stage *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}#stage text{fill:transparent!important}' });
  const B = await load(await page.screenshot({ type: 'png' })); await st.evaluate(e => e.remove());
  const res = await page.evaluate(([A, B, list]) => {
    const p = window.__px[A], q = window.__px[B], lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, lum = (d, i) => .2126 * lin(d[i]) + .7152 * lin(d[i + 1]) + .0722 * lin(d[i + 2]);
    const r = list.map(x => { const v = []; for (let y = Math.max(0, x.t | 0); y < Math.min(p.height, x.b); y += 2) for (let z = Math.max(0, x.l | 0); z < Math.min(p.width, x.r); z += 2) { const i = (y * p.width + z) * 4, d = Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]); if (d > 24) { const m = lum(p.data, i), n = lum(q.data, i); v.push((Math.max(m, n) + .05) / (Math.min(m, n) + .05)); } } v.sort((a, b) => b - a); return v.length > 20 ? v[Math.floor(v.length * .3)] : null; });
    window.__px = []; return r;
  }, [A, B, list]);
  res.forEach((c, i) => { const x = list[i], need = x.px >= short * .06 ? 3 : 4.5; if (c !== null && c < need) say(c < need * .7 ? 'FAIL' : 'WARN', 'contrast', t, `${x.tag} has ${c.toFixed(1)}:1 against its background; it needs ${need}:1`); });
}

// The same time must give the same picture, whichever way the playhead arrived. Canvas and blur can
// differ by a shade between runs, so only a change that a viewer could see counts.
async function differs(a, b) {
  const A = await load(a), B = await load(b);
  return page.evaluate(([A, B]) => { const p = window.__px[A].data, q = window.__px[B].data; let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 24) n++; window.__px = []; return n > 40; }, [A, B]);
}
for (const s of info.scenes) { const t = s.start + s.dur * .4, grab = async from => { await page.evaluate(async ([f, t]) => { await window.__video.seek(f); await window.__video.seek(t); }, [from, t]); return page.screenshot({ type: 'png' }); }; const one = await grab(0), two = await grab(info.duration - .01); if (!one.equals(two) && await differs(one, two)) say('FAIL', 'not-seekable', t, `#${s.name} depends on how the playhead got there: remove state, timers or Math.random()`); }

// Seams, and what this script cannot see.
info.scenes.forEach((s, i) => { const before = Math.max(0, ...info.scenes.slice(0, i).map(x => x.end)); if (i && s.start - before > .02) say('FAIL', 'gap', before, `nothing is on screen for ${(s.start - before).toFixed(2)}s before #${s.name}`); });
if (await page.evaluate(() => !!document.querySelector('#stage canvas'))) say('WARN', 'canvas', null, 'text and shapes drawn on a canvas are invisible to these checks; look at them yourself');

// Shape of the edit.
const cuts = info.scenes.map(s => s.dur), mean = cuts.reduce((x, y) => x + y, 0) / cuts.length;
if (cuts.length > 3 && Math.sqrt(cuts.reduce((x, y) => x + (y - mean) ** 2, 0) / cuts.length) / mean < .12) say('WARN', 'even-pacing', null, `all scenes last about ${mean.toFixed(1)}s; vary them so that the edit has a rhythm`);
if (!(await texts(Math.min(.8, info.duration / 2))).length && info.scenes.length > 1) say('WARN', 'slow-hook', .8, 'there is no readable text at 0.8s; make sure that the opening picture earns attention alone');

await page.setViewportSize({ width: 1500, height: 900 });
await page.setContent(`<style>body{margin:0;background:#111;color:#eee;font:15px ui-monospace,monospace;padding:18px;display:grid;grid-template-columns:repeat(${tall ? 6 : 3},1fr);gap:16px 12px}img{width:100%;display:block}p{margin:5px 0 0}</style>` + shots.map(s => `<div><img src="data:image/jpeg;base64,${s.img.toString('base64')}"><p>${s.scene}  ${ts(s.t)}</p></div>`).join(''));
await page.waitForFunction(() => Array.from(document.images).every(i => i.complete)); await page.screenshot({ path: join(build, 'sheet.png'), fullPage: true });
await b.close(); srv.close();

const file = resolve(dir, a.video || 'build/video.mp4'); let media = null;
if (existsSync(file)) {
  const p = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).stdout), v = p.streams.find(s => s.codec_type === 'video'), au = p.streams.find(s => s.codec_type === 'audio');
  media = { size: `${v.width}x${v.height}`, fps: v.r_frame_rate, codec: v.codec_name, pix: v.pix_fmt, duration: +p.format.duration, megabytes: +(p.format.size / 1e6).toFixed(1) };
  // Four frames a second from the real file: this is where bad transitions show.
  const cols = tall ? 16 : 10, rows = Math.ceil(media.duration * 4 / cols);
  run('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-vf', `fps=4,scale=${tall ? 120 : 200}:-2,tile=${cols}x${rows}:padding=3`, '-frames:v', '1', join(build, 'strip.png')]);
  if (v.pix_fmt !== 'yuv420p') say('FAIL', 'pixel-format', null, `${v.pix_fmt} will not play everywhere; use yuv420p`);
  if (v.color_space !== 'bt709') say('WARN', 'colour-tags', null, 'the file is not tagged bt709, so colours may shift');
  if (Math.abs(media.duration - info.duration) > .15) say('FAIL', 'stale-render', null, `the file is ${media.duration.toFixed(2)}s but the timeline is ${info.duration.toFixed(2)}s; render again`);
  const e = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vf', 'freezedetect=n=0.0004:d=1.6,blackdetect=d=0.25:pix_th=0.04', '-an', '-f', 'null', '-']).stderr;
  for (const m of e.matchAll(/freeze_start: ([\d.]+)[\s\S]*?freeze_duration: ([\d.]+)/g)) say(+m[2] > 3 ? 'FAIL' : 'WARN', 'frozen', +m[1], `nothing moves for ${(+m[2]).toFixed(1)}s`);
  for (const m of e.matchAll(/black_start:([\d.]+).*?black_duration:([\d.]+)/g)) if (+m[1] + +m[2] < media.duration - .1) say('WARN', 'black', +m[1], `${(+m[2]).toFixed(1)}s of black`);
  if (!au) say('WARN', 'no-audio', null, 'the file has no sound');
  else {
    const l = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'silencedetect=n=-50dB:d=1.2,ebur128=peak=true', '-f', 'null', '-']).stderr, sum = l.split('Summary:').pop();
    media.lufs = +/I:\s+(-?[\d.]+)/.exec(sum)?.[1]; media.truePeak = +/Peak:\s+(-?[\d.]+)/.exec(sum)?.[1]; const want = +(a.lufs || -14);
    if (Math.abs(media.lufs - want) > 1) say('FAIL', 'loudness', null, `${media.lufs} LUFS; the target is ${want}`);
    if (media.truePeak > -.9) say('FAIL', 'true-peak', null, `${media.truePeak} dBTP will distort after upload; stay under -1`);
    for (const m of l.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_duration: ([\d.]+)/g)) if (+m[1] + +m[2] < media.duration - .2) say('WARN', 'silence', +m[1], `${(+m[2]).toFixed(1)}s of silence`);
  }
}
const order = { FAIL: 0, WARN: 1 }; out.sort((x, y) => order[x.level] - order[y.level] || (x.t ?? -1) - (y.t ?? -1));
const fails = out.filter(x => x.level === 'FAIL').length;
writeFileSync(join(build, 'check.json'), JSON.stringify({ fails, warnings: out.length - fails, media, scenes: info.scenes.length, duration: info.duration, findings: out }, null, 1));
if (a.json) console.log(readFileSync(join(build, 'check.json'), 'utf8'));
else { out.forEach(x => console.log(`${x.level}  ${x.t === null ? '   -  ' : ts(x.t).padStart(6)}  ${x.rule.padEnd(13)} ${x.msg}`)); console.log(`\n${fails} failed, ${out.length - fails} to look at.${media ? '  ' + JSON.stringify(media) : '  No rendered file yet.'}\nNow open ${join(build, 'sheet.png')}${media ? ' and strip.png' : ''} and look.`); }
process.exit(fails ? 1 : 0);
