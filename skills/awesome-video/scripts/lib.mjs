// Shared helpers: find a browser, open a composition, run ffmpeg.
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';

export function args(argv = process.argv.slice(2)) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const m = /^--([\w-]+)(?:=(.*))?$/.exec(argv[i]);
    if (!m) { o._.push(argv[i]); continue; }
    if (m[2] !== undefined) o[m[1]] = m[2];
    else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) o[m[1]] = argv[++i];
    else o[m[1]] = true;
  }
  return o;
}
export const die = m => { console.error('error: ' + m); process.exit(1); };
export function run(cmd, a, o = {}) {
  const r = spawnSync(cmd, a, { encoding: 'utf8', maxBuffer: 1 << 28, ...o });
  if (r.error) die(`${cmd} could not start: ${r.error.message}`);
  if (r.status !== 0 && !o.soft) die(`${cmd} failed:\n${(r.stderr || '').split('\n').slice(-12).join('\n')}`);
  return r;
}
export function playwright(project) {
  try { return createRequire(join(resolve(project), 'x.js'))('playwright-core'); }
  catch { die(`playwright-core is not installed in ${resolve(project)}. Run: npm install`); }
}
export async function browser(pw) {
  const tries = [];
  if (process.env.CHROME_PATH) tries.push({ executablePath: process.env.CHROME_PATH });
  tries.push({}, { channel: 'chrome' }, { channel: 'msedge' });
  for (const p of ['/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'])
    if (existsSync(p)) tries.push({ executablePath: p });
  for (const t of tries) {
    try { return await pw.chromium.launch({ headless: true, args: ['--force-color-profile=srgb', '--font-render-hinting=none', '--hide-scrollbars'], ...t }); } catch { /* next */ }
  }
  die('No Chromium browser found. Run: npx playwright-core install chromium   (or set CHROME_PATH)');
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };
export function serve(dir) { // local only; keeps fetch() and fonts working, unlike file://
  const root = resolve(dir);
  const s = createServer((q, r) => {
    let p; try { p = resolve(root, '.' + decodeURIComponent(new URL(q.url, 'http://x').pathname)); } catch { r.writeHead(400).end(); return; }
    if (p !== root && !p.startsWith(root + sep)) { r.writeHead(403).end(); return; }
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
    if (!existsSync(p)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': MIME[extname(p).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' }).end(readFileSync(p));
  });
  return new Promise(ok => s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() })));
}
export async function open(b, url, scale = 1) {
  const page = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: scale });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(url + '?render', { waitUntil: 'load' });
  const ok = await page.waitForFunction(() => window.__video, null, { timeout: 15000 }).catch(() => null);
  if (!ok) die('The page never called video.ready().\n' + errors.join('\n'));
  const failed = await page.evaluate(() => window.__video.loaded.then(() => null, e => e.message));
  if (failed) die(failed);
  const info = await page.evaluate(() => { const v = window.__video; return { width: v.width, height: v.height, fps: v.fps, duration: v.duration, cues: v.cues, lines: v.lines.map(l => ({ start: l.start, end: l.end, text: l.text })), scenes: v.scenes.map(s => ({ name: s.name, start: s.start, dur: s.dur, end: s.end, intent: s.intent })) }; });
  await page.setViewportSize({ width: info.width, height: info.height });
  await page.addStyleTag({ content: 'html,body{margin:0!important;overflow:hidden!important}*,*::before,*::after{transition:none!important;animation-play-state:paused!important}' });
  return { page, info, errors };
}
export const ts = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
