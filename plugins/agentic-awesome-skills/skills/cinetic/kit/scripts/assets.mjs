#!/usr/bin/env node
/**
 * assets.mjs: select and grade approved project media. Use --help for the commands.
 * Local recipes are historical suggestions. Review the current item, permission to edit, delivery channels,
 * people, trademarks and credits before acquiring any file. Keep source records private.
 * Remote commands require --allow-network and an explicit --source. Use generic, non-confidential queries.
 * Search filters use metadata only. Inspect the actual media for faces, text, watermarks and rights.
 *
 * Grade. `natural` is the default and the film's look: every picture keeps its own colour and range; black
 * level and contrast move a quarter of the way toward the set's (never stretched past x1.3) and only the
 * strongest colours are held back a little, so the accent stays free for live data. `matte`, `silver` and
 * `night` (the median luma to about 0.18, warm colours drained) are whole-film looks too; `tint`, `duotone`
 * and `deep` are device looks for one shot (a whole film in one wash reads as a filter). --strength is how far
 * toward the look (0 = the picture as it is, 1 = the look); --chroma scales the colour after it.
 * After grading, the set is measured (`check` runs the same on any set): the share of neutral pixels (OKLCH
 * C < .03) must be at least 30 %, and no picture may show a banned colour region (purple/violet or neon: the film's banned-hue test) on 0.5 % of a frame, or grade exits 3 with what to change
 * (natural tones, skin of every shade, hair, wood, sand, never count: they are the world's colour, not designed);
 * frames more than half saturated, the pictures' own share of the accent's hue, a set under the film's
 * saturated floor (4.5 %), pictures that do not match the set are reported as notes.
 *
 * Needs Node 22+ (built-in fetch); ffmpeg and ffprobe for sheet, grade, probe and --trim.
 * Exit codes: 0 done, 1 nothing usable / a step failed, 2 bad arguments, 3 the graded set is a colour wash.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { local, input as localInput, fresh as createPath, source as readSource, exclusive } from './scope.mjs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseFragment } from 'parse5';

export const UA = 'cinetic-assets/1.2 (film imagery search; +https://github.com/Leonxlnx/cinetic)';
const AIC_HEADERS = { 'AIC-User-Agent': UA };
const CHECKED = '2026-10-24';

// ------------------------------------------------------------------------------------------------ licences
/**
 * Every licence the tool knows. `credit` = the licence asks for a credit; `refuse` = never usable in a film
 * (with the reason); `seen` = the licence as read on its own page (a short quote, kept in the record).
 */
export const LICENCES = {
  cc0: { name: 'CC0 1.0 (public domain dedication)', url: 'https://creativecommons.org/publicdomain/zero/1.0/', credit: false,
    seen: { quote: 'You can copy, modify, distribute and perform the work, even for commercial purposes, all without asking permission.', url: 'https://creativecommons.org/publicdomain/zero/1.0/' } },
  pd: { name: 'public domain', url: 'https://creativecommons.org/publicdomain/mark/1.0/', credit: false,
    seen: { quote: 'This work has been identified as being free of known restrictions under copyright law.', url: 'https://creativecommons.org/publicdomain/mark/1.0/' } },
  pexels: { name: 'Pexels License', url: 'https://www.pexels.com/license/', credit: true,
    limits: 'identifiable people never in a bad light; no unaltered resale; no endorsement or trademark use',
    seen: { quote: 'All photos and videos on Pexels are free to use. Attribution is not required.', url: 'https://www.pexels.com/license/' } },
  pixabay: { name: 'Pixabay Content License', url: 'https://pixabay.com/service/license-summary/', credit: false,
    limits: 'no standalone resale; recognisable people, logos and brands need their own clearance',
    seen: { quote: 'Use Content without having to attribute the author (although giving credit is always appreciated by our community!)', url: 'https://pixabay.com/service/license-summary/' } },
  nasa: { name: 'NASA media guidelines', url: 'https://www.nasa.gov/nasa-brand-center/images-and-media/', credit: true,
    limits: 'Verify authorship, endorsement restrictions, commercial and personnel limitations before use' },
  by: { name: 'CC BY', url: 'https://creativecommons.org/licenses/by/4.0/', credit: true },
  'by-sa': { name: 'CC BY-SA', credit: true, refuse: 'share-alike: a graded or combined film would have to carry the same licence' },
  'by-nc': { name: 'CC BY-NC', credit: true, refuse: 'non-commercial only: a launch or product film is commercial' },
  'by-nd': { name: 'CC BY-ND', credit: true, refuse: 'no derivatives: grading, cropping or cutting it is not allowed' },
  'by-nc-sa': { name: 'CC BY-NC-SA', credit: true, refuse: 'non-commercial and share-alike' },
  'by-nc-nd': { name: 'CC BY-NC-ND', credit: true, refuse: 'non-commercial, no derivatives' },
  'mixkit-restricted': { name: 'Mixkit Stock Video Restricted License', credit: false, refuse: 'personal projects only: never advertising, a company\'s posts or a film' },
  unknown: { name: 'unknown licence', credit: true, refuse: 'no licence a film can rely on' },
};
// Metadata is a shortlist filter. Distribution always requires a separate rights check.
export const NO_CREDIT = ['cc0', 'pd', 'pixabay'];

export function licenceAllowed(id, { allowCredit = false } = {}) {
  const L = Object.hasOwn(LICENCES, id) ? LICENCES[id] : LICENCES.unknown;
  if (L.refuse) return { ok: false, why: L.refuse };
  if (L.credit && !allowCredit) return { ok: false, why: 'review credits first and pass --allow-credit' };
  return { ok: true, why: 'metadata only, review the original terms and credit' };
}

/** A Creative Commons code (cc0, pdm, by, by-sa-4.0, cc-by-nc ...) to a licence id. */
export function ccLicence(code) {
  const s = String(code || '').toLowerCase().trim().replace(/^cc[-_ ]?/, '').replace(/[ _]/g, '-');
  if (!s) return 'unknown';
  if (/^(?:0|zero)(?:-1\.0)?$/.test(s) || s === 'cc0') return 'cc0';
  if (/^(pdm|pd|public-?domain)(?:-1\.0)?$/.test(s)) return 'pd';
  const m = s.match(/^by(-nc)?(-sa|-nd)?(?:-[\d.]+)?$/);
  if (m) return `by${m[1] || ''}${m[2] || ''}`;
  return 'unknown';
}

/** Wikimedia Commons extmetadata (License, LicenseShortName, Restrictions) to { id, notes }. */
export function commonsLicence(meta = {}) {
  const l = String(meta.License || '').toLowerCase();
  const s = String(meta.LicenseShortName || '').toLowerCase();
  const notes = [];
  if (meta.Restrictions) notes.push(`restrictions named on the page (${text(meta.Restrictions)}): read it before use`);
  let id = 'unknown';
  if (/^cc0|^cc-zero/.test(l) || /^cc0|cc zero/.test(s)) id = 'cc0';
  else if (/no (known )?(copyright )?restrictions/.test(s) || /no restrictions/.test(l)) {
    id = 'unknown';
    notes.push('"no known copyright restrictions" is a statement, not a licence: refused');
  } else if (/^pd\b|^pd-/.test(l) || /public domain/.test(s)) {
    id = 'pd';
    if (/^pd-us|pd-usgov/.test(l)) notes.push('public domain in the United States (a US government or pre-1930 work)');
  } else {
    const cc = l.match(/^cc-(by(?:-nc)?(?:-sa|-nd)?)(?:-|$)/) || s.match(/^cc (by(?:-nc)?(?:-sa|-nd)?)\b/);
    if (cc) id = cc[1];
  }
  if (meta.Restrictions || /(?:\bby[- ](?:nc|nd|sa)\b)/.test(l + ' ' + s)) id = 'unknown';
  return { id, notes };
}

/** A search result is never a determination of commercial clearance. */
export function nasaLicence(d = {}) {
  const text = [d.description, d.photographer, d.secondary_creator, d.title, d.description_508].filter(Boolean).join(' ');
  if (/©|\(c\)\s*\d{4}|copyright|all rights reserved/i.test(text)) return { id: 'unknown', notes: ['the record names a copyright holder other than NASA: refused'] };
  const notes = ['Check third-party rights, acknowledge NASA, avoid endorsement, and exclude NASA personnel and marks from promotions'];
  if (/astronaut|crew member|portrait|\bcrew\b/i.test([d.title, ...(d.keywords || [])].join(' '))) notes.push('shows people: identifiable people need their own clearance in a commercial film');
  return { id: 'nasa', notes };
}

// ------------------------------------------------------------------------------------------------ helpers
export const short = (s, n) => { const t = String(s ?? ''); return t.length > n ? `${t.slice(0, n - 1).replace(/[\s,;:.-]+$/, '')}…` : t; };
const noQuery = (u) => (u ? String(u).split('?')[0] : u);
export function text(v) {
  if (v === undefined || v === null) return '';
  const pending = [parseFragment(String(v))];
  const parts = [];
  while (pending.length) {
    const node = pending.pop();
    if (node.nodeName === '#text') parts.push(node.value);
    else if (node.tagName !== 'style' && node.tagName !== 'script' && node.childNodes) {
      for (let i = node.childNodes.length - 1; i >= 0; i--) pending.push(node.childNodes[i]);
    }
  }
  return parts.join(' ').replace(/[\x00-\x1f\x7f]/g, ' ').replace(/[​-‍﻿]/g, '').replace(/\s+/g, ' ').trim();
}
export function slug(s, words = 7) {
  return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .split('-').slice(0, words).join('-').slice(0, 60).replace(/-+$/, '');
}
export const shapeOf = (w, h) => (!w || !h ? null : w / h >= 1.15 ? 'landscape' : w / h <= 0.87 ? 'portrait' : 'square');
const size = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const clock = (s) => (s || s === 0 ? `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}` : '');
async function mapLimit(items, n, fn) {
  const out = new Array(items.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (next < items.length) { const k = next++; out[k] = await fn(items[k], k); } }));
  return out;
}
const QWORDS_SKIP = new Set(['the', 'a', 'an', 'of', 'in', 'on', 'at', 'and', 'or', 'for', 'with', 'from', 'to', 'by']);
export const queryWords = (q) => String(q).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w && !QWORDS_SKIP.has(w));
/** How many of the query's words a record's own text carries (a plural also matches its singular). */
export function wordHits(words, about) {
  const hay = String(about).toLowerCase();
  return words.filter((w) => hay.includes(w) || (w.length > 4 && hay.includes(w.replace(/(es|s)$/, '')))).length;
}
/** Does a record's own text carry the query (all words, or all but one of three or more)? */
export function onSubject(words, about) {
  if (!words.length) return true;
  return wordHits(words, about) >= (words.length >= 3 ? words.length - 1 : words.length);
}

// A request only reaches hosts belonging to sources named by the operator. Redirects fail closed.
const permission = new AsyncLocalStorage();
const hosts = {
  openverse: ['api.openverse.org', 'upload.wikimedia.org', 'live.staticflickr.com', 'images.metmuseum.org'],
  commons: ['commons.wikimedia.org', 'upload.wikimedia.org'],
  nasa: ['images-api.nasa.gov', 'images-assets.nasa.gov'],
  met: ['collectionapi.metmuseum.org', 'images.metmuseum.org'],
  aic: ['api.artic.edu', 'www.artic.edu'],
  pexels: ['api.pexels.com', 'images.pexels.com', 'videos.pexels.com'],
  pixabay: ['pixabay.com', 'cdn.pixabay.com'],
};
const allow = (args) => {
  if (args['allow-network'] !== true || !args.source) throw new Usage('Remote media requires --allow-network and --source <approved provider>');
  const sources = [...new Set(String(args.source).toLowerCase().split(',').map((s) => s.trim()))];
  if (!sources.length || sources.length > 4 || sources.some((s) => !Object.hasOwn(hosts, s))) throw new Usage('Name up to four supported API sources. Check stock sites manually');
  return sources;
};
const network = async (value, options = {}) => {
  const state = permission.getStore();
  if (!state?.sources?.length || ++state.requests > 160) throw new Error('Remote request not approved or request limit reached');
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash ||
      !state.sources.some((s) => hosts[s].includes(url.hostname))) throw new Error('Remote address outside selected providers');
  if (options.headers?.Authorization && url.hostname !== 'api.pexels.com') throw new Error('Authorization blocked');
  if (url.searchParams.has('key') && (url.hostname !== 'pixabay.com' || !url.pathname.startsWith('/api/'))) throw new Error('API key blocked');
  return fetch(url, { ...options, redirect: 'error' });
};
const readBytes = async (r, cap) => {
  const parts = [];
  let size = 0;
  for await (const chunk of r.body) {
    size += chunk.length;
    if (size > cap) throw new Error('Response exceeds size limit');
    parts.push(chunk);
  }
  return Buffer.concat(parts);
};
export const redact = (s) => String(s).replace(/https?:\/\/\S+|(?:authorization|client-id|bearer)[\s:]+\S+/gi, '[redacted]').replace(/[\x00-\x1f\x7f]/g, ' ');
async function getJson(url, { ms = 25000, headers = {} } = {}) {
  const r = await network(url, { headers: { 'User-Agent': UA, Accept: 'application/json', ...headers }, signal: AbortSignal.timeout(ms) });
  if (!r.ok) { await r.body?.cancel(); throw new Error(`HTTP ${r.status}`); }
  const bytes = await readBytes(r, 8 << 20);
  try { return JSON.parse(bytes.toString('utf8')); } catch { throw new Error('Invalid API response'); }
}

// ------------------------------------------------------------------------------------------------ files
const IMAGE_TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif' };
const VIDEO_TYPES = { mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' };
/** The real type of a file from its first bytes: { ext, media } or null. */
export function sniff(b) {
  if (!b || b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', media: 'image' };
  if (b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG') return { ext: 'png', media: 'image' };
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return { ext: 'webp', media: 'image' };
  if (b.toString('ascii', 0, 3) === 'GIF') return { ext: 'gif', media: 'image' };
  if (b.toString('ascii', 4, 8) === 'ftyp') {
    const brand = b.toString('ascii', 8, 12);
    if (/^avi[fs]/.test(brand)) return { ext: 'avif', media: 'image' };
    if (brand === 'qt  ') return { ext: 'mov', media: 'video' };
    return { ext: 'mp4', media: 'video' };
  }
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { ext: 'webm', media: 'video' };
  return null;
}
/** Width and height from the head of a JPEG, PNG, GIF or WebP. */
export function dims(b) {
  if (!b || b.length < 26) return {};
  if (b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG') return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.toString('ascii', 0, 3) === 'GIF') return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' && b.length >= 30) {
    const f = b.toString('ascii', 12, 16);
    if (f === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (f === 'VP8L') { const bits = b.readUInt32LE(21); return { w: 1 + (bits & 0x3fff), h: 1 + ((bits >>> 14) & 0x3fff) }; }
    if (f === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) { i += 2; continue; }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return {};
}
const imageHeaders = (url) => ({ 'User-Agent': UA, Accept: 'image/avif,image/webp,image/*,video/*,*/*;q=0.8', ...(/artic\.edu\//.test(url) ? AIC_HEADERS : {}) });
/** Range-read the head of a file: does it load, its real type, size and pixel dimensions. */
async function probeUrl(url, ms = 15000) {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await network(url, { headers: { ...imageHeaders(url), Range: 'bytes=0-262143' }, signal: ac.signal });
    if (!r.ok) { r.body?.cancel().catch(() => {}); return { ok: false, why: `HTTP ${r.status}` }; }
    const reader = r.body.getReader(); const chunks = []; let n = 0;
    while (n < 262144) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); n += value.length; }
    reader.cancel().catch(() => {});
    const head = Buffer.concat(chunks);
    const kind = sniff(head);
    if (!kind) return { ok: false, why: 'not an image or video file' };
    const bytes = r.status === 206 ? Number((r.headers.get('content-range') || '').split('/')[1]) || null : Number(r.headers.get('content-length')) || null;
    return { ok: true, ...kind, bytes, ...(kind.media === 'image' ? dims(head) : {}) };
  } catch (e) { return { ok: false, why: e.name === 'AbortError' ? 'timed out' : 'could not load' }; }
  finally { clearTimeout(t); }
}

// ------------------------------------------------------------------------------------------------ items
/** One candidate, the same shape from every source. */
export function item(source, id, fields = {}) {
  return { ref: `${source}:${id}`, source, provider: SOURCES[source]?.name ?? source, kind: 'photo', title: '', author: '', authorUrl: null, page: null,
    thumb: null, image: null, width: null, height: null, bytes: null, duration: null, fps: null, licence: 'unknown', licenceVersion: null, notes: [], tags: [], ...fields };
}
export const SOURCES = {
  openverse: { name: 'Openverse', kinds: ['photo', 'texture', 'art'], keyless: true },
  commons: { name: 'Wikimedia Commons', kinds: ['photo', 'texture', 'video'], keyless: true },
  nasa: { name: 'NASA Image and Video Library', kinds: ['photo', 'texture', 'video'], keyless: true },
  aic: { name: 'Art Institute of Chicago', kinds: ['art'], keyless: true },
  met: { name: 'The Metropolitan Museum of Art', kinds: ['art'], keyless: true },
  pexels: { name: 'Pexels', kinds: ['photo', 'texture', 'video'], env: 'PEXELS_API_KEY' },
  pixabay: { name: 'Pixabay', kinds: ['photo', 'texture', 'video'], env: 'PIXABAY_API_KEY' },
};
const OPENVERSE_PROVIDERS = { flickr: 'Flickr', wikimedia: 'Wikimedia Commons', stocksnap: 'StockSnap', wordpress: 'WordPress Photo Directory', rawpixel: 'rawpixel',
  met: 'The Metropolitan Museum of Art', nypl: 'New York Public Library', clevelandmuseum: 'Cleveland Museum of Art', brooklynmuseum: 'Brooklyn Museum',
  smithsonian: 'Smithsonian', sciencemuseum: 'Science Museum Group', europeana: 'Europeana', nappy: 'Nappy', geographorguk: 'Geograph' };
const hasKey = (src) => !SOURCES[src].env || Boolean(process.env[SOURCES[src].env]);
const key = (src) => process.env[SOURCES[src].env] || '';

// ---------- Openverse
export function openverseUrl(q, o) {
  const lic = (o.allowCredit ? ['cc0', 'pdm', 'by'] : ['cc0', 'pdm']).join(',');
  const p = new URLSearchParams({ q, license: lic, page_size: String(Math.min(20, Math.max(12, o.limit * 3))), mature: 'false' }); // anonymous calls take at most 20
  p.set('category', o.kind === 'art' ? 'digitized_artwork,illustration' : 'photograph');
  if (o.orientation) p.set('aspect_ratio', { landscape: 'wide', portrait: 'tall', square: 'square' }[o.orientation]);
  if (o.minWidth >= 1000) p.set('size', 'large');
  return `https://api.openverse.org/v1/images/?${p}`;
}
export function parseOpenverse(j, o = {}) {
  return (j?.results || []).map((r) => {
    const via = String(r.source || r.provider || '');
    return item('openverse', r.id, {
      kind: o.kind || 'photo', provider: `Openverse / ${OPENVERSE_PROVIDERS[via] || (via.startsWith('smithsonian') ? 'Smithsonian' : via.replace(/_/g, ' ') || 'Openverse')}`,
      title: text(r.title).replace(/^File:/, '').replace(/\.(jpe?g|png|tiff?|gif|webp)$/i, '') || 'Untitled', author: text(r.creator), authorUrl: r.creator_url || null,
      page: r.foreign_landing_url || r.detail_url || null, thumb: r.thumbnail || null, image: r.url || null, width: r.width || null, height: r.height || null,
      bytes: r.filesize || null, licence: ccLicence(r.license), licenceVersion: r.license_version || null, tags: (r.tags || []).map((t) => t.name).slice(0, 12),
    });
  }).filter((it) => it.image);
}
async function searchOpenverse(q, o) {
  const items = parseOpenverse(await getJson(openverseUrl(q, o), { ms: 40000 }), o);
  if (o.sources.includes('commons')) await commonsSizes(items.filter((it) => /upload\.wikimedia\.org/.test(it.image || '')), o.width);
  return items;
}
// Openverse points at Wikimedia originals (often huge or TIFF): use a web-sized rendition instead.
async function commonsSizes(items, width) {
  if (!items.length) return;
  const title = (it) => { let n = noQuery(it.image).split('/').pop(); try { n = decodeURIComponent(n); } catch { /* keep */ } return `File:${n.replace(/_/g, ' ')}`; };
  const j = await getJson(commonsApi({ titles: items.map(title).join('|'), prop: 'imageinfo', iiprop: 'url|size|mime', iiurlwidth: String(width) })).catch(() => null);
  const pages = new Map((j?.query?.pages || []).map((pg) => [pg.title, pg.imageinfo?.[0]]));
  const norm = new Map((j?.query?.normalized || []).map((x) => [x.from, x.to]));
  for (const it of items) { const ii = pages.get(norm.get(title(it)) || title(it)); if (ii?.thumburl) { it.image = noQuery(ii.thumburl); it.thumb = commonsThumb(ii.thumburl); } }
}

// ---------- Wikimedia Commons
export function commonsApi(params) { return `https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', ...params })}`; }
const COMMONS_META = 'ObjectName|Artist|LicenseShortName|License|LicenseUrl|Restrictions|DateTimeOriginal|ImageDescription';
/** Licence templates a credit-free file carries: one search each (most files on Commons are share-alike). */
export const COMMONS_TEMPLATES = ['Cc-zero', 'PD-self', 'PD-USGov', 'PD-old'];
export function commonsUrl(q, o, template = null) {
  const video = o.kind === 'video';
  let s = `${q} filetype:${video ? 'video' : 'bitmap'}`;
  if (!video && o.minWidth > 1) s += ` filew:>${o.minWidth - 1}`;
  if (template) s += ` hastemplate:${template}`;
  return commonsApi({ generator: 'search', gsrnamespace: '6', gsrsearch: s, gsrlimit: template ? '20' : '40', prop: video ? 'imageinfo|videoinfo' : 'imageinfo',
    iiprop: 'url|size|mime|extmetadata', iiurlwidth: String(video ? 1280 : o.width || 2400), iiextmetadatafilter: COMMONS_META, iiextmetadatalanguage: 'en', ...(video ? { viprop: 'derivatives' } : {}) });
}
/**
 * A Commons ref is the page id search prints (commons:12345) or the file's title, as a film often knows a
 * famous file by name (commons:File:Waves_009.jpg, commons:"File:Waves 009.jpg"; underscores or spaces).
 */
export function commonsRefParam(id) {
  const v = decodeURIComponent(String(id)).trim();
  if (/^\d+$/.test(v)) return { pageids: v };
  const t = v.replace(/^(file|image):/i, '').replace(/_/g, ' ').trim();
  if (!t || t.includes('|')) throw new Usage('a Commons ref is commons:<page id> or commons:File:<name>');
  return { titles: `File:${t}` };
}
/** Commons serves fixed thumbnail steps; 500 px is one of them (the sheet's preview size). */
export const commonsThumb = (u) => {
  if (!u) return null;
  const v = noQuery(u);
  if (/\/\d+px-[^/]+$/.test(v)) return v.replace(/\/(\d+)px-([^/]+)$/, '/500px-$2');
  const m = v.match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/([0-9a-f]\/[0-9a-f]{2})\/([^/]+\.(?:jpe?g|png|webp|gif))$/i);
  return m ? `${m[1]}/thumb/${m[2]}/${m[3]}/500px-${m[3]}` : v; // an original: its 500 px thumbnail
};
export function parseCommons(j, o = {}) {
  const pages = (j?.query?.pages || []).slice().sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  return pages.map((pg) => {
    const ii = pg?.imageinfo?.[0]; if (!ii) return null;
    const m = (k) => text(ii.extmetadata?.[k]?.value);
    const lic = commonsLicence({ License: m('License'), LicenseShortName: m('LicenseShortName'), Restrictions: m('Restrictions') });
    const video = /^video\//.test(ii.mime || '') || o.kind === 'video';
    const it = item('commons', pg.pageid, {
      kind: video ? 'video' : o.kind || 'photo', title: m('ObjectName').replace(/\s*\b(?:title|label) QS:.*$/s, '').replace(/^"|"$/g, '') || String(pg.title || '').replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, ''),
      licenceVersion: m('LicenseUrl').match(/\/licenses\/by\/(\d\.\d)\//)?.[1] || null,
      licenceUrl: m('LicenseUrl'), author: m('Artist'), page: ii.descriptionurl || null, width: ii.width || null, height: ii.height || null, bytes: ii.size || null,
      duration: Number(ii.duration) || null, licence: lic.id, notes: lic.notes,
    });
    if (video) {
      const ders = (pg.videoinfo?.[0]?.derivatives || []).map((d) => ({ url: noQuery(d.src), type: String(d.type || '').split(';')[0], w: Number(d.width) || null, h: Number(d.height) || null }));
      const pick = pickRendition(ders.filter((d) => /video\/(mp4|webm)/.test(d.type)), o.res || 1080);
      if (!pick) return null;
      Object.assign(it, { image: pick.url, renditions: ders, thumb: ii.thumburl ? noQuery(ii.thumburl) : null });
    } else {
      const tw = Number(String(ii.thumburl || '').match(/\/(\d+)px-[^/]+$/)?.[1]) || 0;
      it.image = ii.thumburl && tw && tw < (ii.width || 0) ? noQuery(ii.thumburl) : noQuery(ii.url);
      it.thumb = commonsThumb(ii.thumburl || ii.url);
    }
    return it;
  }).filter(Boolean);
}
/** Of a list of renditions, the largest whose short side is at most `res` (else the smallest). */
export function pickRendition(list, res = 1080) {
  const side = (r) => (r.w && r.h ? Math.min(r.w, r.h) : Infinity);
  const fit = list.filter((r) => r.url && side(r) <= res).sort((a, b) => side(b) - side(a));
  return fit[0] || list.filter((r) => r.url).sort((a, b) => side(a) - side(b))[0] || null;
}
async function searchCommons(q, o) {
  const temps = o.allowCredit ? [null] : COMMONS_TEMPLATES;
  const all = await Promise.all(temps.map((t) => getJson(commonsUrl(q, o, t)).then((j) => parseCommons(j, o)).catch(() => [])));
  const seen = new Set();
  return interleave(all, 40).map(({ n, ...it }) => it).filter((it) => !seen.has(it.ref) && seen.add(it.ref));
}

// ---------- NASA
export const nasaSearchUrl = (q, o) => `https://images-api.nasa.gov/search?${new URLSearchParams({ q, media_type: o.kind === 'video' ? 'video' : 'image', page_size: String(Math.min(100, o.limit * 4 + 8)) })}`;
export function parseNasaSearch(j, o = {}) {
  const words = queryWords(o.query || '');
  return (j?.collection?.items || []).map((x) => {
    const d = x?.data?.[0]; if (!d?.nasa_id) return null;
    if (!onSubject(words, [d.title, d.description, ...(d.keywords || [])].join(' '))) return null;
    const lic = nasaLicence(d);
    return item('nasa', encodeURIComponent(d.nasa_id), {
      kind: d.media_type === 'video' ? 'video' : o.kind === 'video' ? 'video' : o.kind || 'photo', title: text(d.title) || d.nasa_id,
      author: text(d.photographer || d.secondary_creator) || `NASA${d.center ? ` ${d.center}` : ''}`, page: `https://images.nasa.gov/details/${encodeURIComponent(d.nasa_id)}`,
      thumb: (x.links || []).find((l) => /thumb|preview/.test(`${l.rel} ${l.href}`))?.href || x.links?.[0]?.href || null, manifest: x.href || null,
      licence: lic.id, notes: lic.notes, tags: (d.keywords || []).slice(0, 12), date: String(d.date_created || '').slice(0, 10) || null,
    });
  }).filter(Boolean);
}
const nasaHref = (u) => (u ? encodeURI(String(u).replace(/^http:/, 'https:')).replace(/%25([0-9a-f]{2})/gi, '%$1') : null);
/** A NASA asset manifest (a list of file URLs) to the renditions of one item. */
export function parseNasaManifest(files, kind = 'photo') {
  const list = (Array.isArray(files) ? files : (files?.collection?.items || []).map((f) => f.href)).map(String);
  const find = (s) => nasaHref(list.find((f) => f.endsWith(s)));
  if (kind === 'video') {
    const r = [['~orig.mp4', null, null], ['~large.mp4', 1920, 1080], ['~medium.mp4', 1280, 720], ['~small.mp4', 640, 360], ['~mobile.mp4', 320, 180]]
      .map(([s, w, h]) => ({ url: find(s), type: 'video/mp4', w, h, orig: s === '~orig.mp4' })).filter((x) => x.url);
    return { renditions: r, poster: find('~large.jpg') || find('~medium.jpg') || find('~thumb.jpg') };
  }
  return { orig: find('~orig.jpg') || find('~orig.png'), large: find('~large.jpg'), medium: find('~medium.jpg'), small: find('~small.jpg'), thumb: find('~thumb.jpg') };
}
async function searchNasa(q, o) {
  const items = parseNasaSearch(await getJson(nasaSearchUrl(q, o)), { ...o, query: q }).slice(0, o.limit * 2 + 4);
  await mapLimit(items, 6, async (it) => {
    const m = await getJson(nasaHref(it.manifest), { ms: 15000 }).catch(() => null);
    if (!m) return;
    const r = parseNasaManifest(m, it.kind);
    if (it.kind === 'video') { const pick = pickRendition(r.renditions.filter((x) => !x.orig), o.res || 1080); if (pick) Object.assign(it, { image: pick.url, renditions: r.renditions, thumb: r.poster || it.thumb, width: pick.w, height: pick.h }); }
    else { it.image = (o.width > 1600 ? r.orig : null) || r.large || r.medium; it.original = r.orig; it.thumb = r.small || r.thumb || it.thumb; }
  });
  return items.filter((it) => it.image);
}

// ---------- Art Institute of Chicago
const AIC_FIELDS = ['id', 'title', 'artist_title', 'artist_display', 'date_display', 'image_id', 'thumbnail', 'medium_display', 'artwork_type_title', 'is_public_domain'];
export function aicUrl(q, o) {
  const words = queryWords(q);
  return `https://api.artic.edu/api/v1/artworks/search?params=${encodeURIComponent(JSON.stringify({
    query: { bool: { must: [{ multi_match: { query: words.join(' ') || q, type: 'cross_fields', operator: 'and', fields: ['title^3', 'subject_titles^2', 'term_titles^2', 'classification_titles', 'medium_display', 'artist_title', 'place_of_origin'] } }],
      filter: [{ term: { is_public_domain: true } }, { exists: { field: 'image_id' } }] } }, fields: AIC_FIELDS, limit: Math.min(40, o.limit * 3) }))}`;
}
export function parseAic(j, o = {}) {
  const iiif = j?.config?.iiif_url || 'https://www.artic.edu/iiif/2';
  return (j?.data || []).map((d) => {
    if (!d?.image_id || d.is_public_domain !== true) return null;
    const W = d.thumbnail?.width || null; const H = d.thumbnail?.height || null;
    const cap = W ? Math.min(W, 3000) : 3000; const w = Math.min(o.width || 2400, cap);
    return item('aic', d.id, { kind: 'art', title: text(d.title) || 'Untitled', author: text(d.artist_title) || text(String(d.artist_display || '').split('\n')[0]),
      page: `https://www.artic.edu/artworks/${d.id}`, thumb: `${iiif}/${d.image_id}/full/400,/0/default.jpg`, image: `${iiif}/${d.image_id}/full/${w},/0/default.jpg`,
      width: W && H ? w : null, height: W && H ? Math.round((H * w) / W) : null, full: W && H ? [W, H] : null, licence: 'cc0', tags: [text(d.artwork_type_title), text(d.medium_display)].filter(Boolean) });
  }).filter(Boolean);
}
async function searchAic(q, o) { return parseAic(await getJson(aicUrl(q, o), { headers: AIC_HEADERS }), o); }
/**
 * AIC's IIIF server renders a width it has ready and answers any other with a redirect to its 843 px default, so a
 * plain fetch saves 843 px whatever the record says. The widths to try, largest first: the asked width within the
 * original, AIC's 1686 px large size, 843. Pure.
 */
export const aicWidths = (asked, original = null) => {
  const top = Math.max(1, Math.round(Math.min(asked, original || asked)));
  return [...new Set([top, 1686, 843])].filter((w) => w <= top).sort((a, b) => b - a);
};
/**
 * The largest width AIC serves for an item, asked without following its redirect; sets the item's image, width and
 * height to it and returns the width (null when no answer came: the item is left as it was). `f` is fetch.
 */
export async function aicServe(it, asked, f = network) {
  const base = String(it.image || '').replace(/\/full\/[^/]+\/0\/default\.jpg$/, '');
  const [W, H] = it.full || [null, null];
  for (const w of aicWidths(asked, W)) {
    const url = `${base}/full/${w},/0/default.jpg`;
    const r = await f(url, { headers: imageHeaders(url), redirect: 'manual', signal: AbortSignal.timeout(30000) }).catch(() => null);
    if (r?.body) r.body.cancel().catch(() => {});
    if (r && r.status >= 200 && r.status < 300) {
      Object.assign(it, { image: url, width: w, height: W && H ? Math.round((H * w) / W) : it.height });
      return w;
    }
  }
  return null;
}

// ---------- The Met
export const metSearchUrl = (q, o) => `https://collectionapi.metmuseum.org/public/collection/v1.1/search?${new URLSearchParams({ q, hasImages: 'true', limit: String(Math.min(40, o.limit * 4 + 8)), offset: '0' })}`;
export const metObjectUrl = (id) => `https://collectionapi.metmuseum.org/public/collection/v1/objects/${encodeURIComponent(id)}`;
export function parseMetObject(x, o = {}) {
  if (!x || x.isPublicDomain !== true || !x.primaryImage) return null;
  const words = queryWords(o.query || '');
  const about = [x.title, x.objectName, x.medium, x.classification, x.culture, x.period, x.artistDisplayName, x.department, ...(x.tags || []).map((t) => t.term)].filter(Boolean).join(' ');
  if (o.query && !onSubject(words, about)) return null;
  const fix = (u) => (u ? encodeURI(u).replace(/%25([0-9a-f]{2})/gi, '%$1') : null);
  return item('met', x.objectID, { kind: 'art', title: text(x.title) || text(x.objectName) || 'Untitled', author: text(x.artistDisplayName) || (x.culture ? `${text(x.culture)} maker` : ''),
    page: x.objectURL || null, thumb: fix(x.primaryImageSmall) || fix(x.primaryImage), image: fix(x.primaryImage), licence: 'cc0', tags: (x.tags || []).map((t) => t.term).slice(0, 12) });
}
async function searchMet(q, o) {
  const s = await getJson(metSearchUrl(q, o));
  const ids = (s.objectIDs || []).slice(0, o.limit * 4 + 8);
  const objs = await mapLimit(ids, 8, (id) => getJson(metObjectUrl(id), { ms: 15000 }).catch(() => null));
  return objs.map((x) => parseMetObject(x, { ...o, query: q })).filter(Boolean);
}

// Offline parser for previously saved metadata. It grants no download or use rights.
/**
 * A Mixkit item page: its licence (free or restricted) with the page's own licence line, its length and its
 * renditions. The files are named as the page names its 720p file (the contentUrl): newer clips live under
 * active_storage/video_items/<id>/<stamp>/<id>-video-<p>.mp4, older ones under videos/<id>/<id>-<p>.mp4, so an address
 * built from the id alone is refused (HTTP 403). `known`: another file of the clip (the grid's preview) when the page
 * names none; with neither there is no rendition. `page`: the item page's address, kept with the licence line.
 */
export function parseMixkitItem(html, id, { known = null, page = null } = {}) {
  const h = String(html);
  const notice = (h.match(/"copyrightNotice":"([^"]*)"/) || [])[1] || '';
  const link = (h.match(/href="\/license\/#(video[A-Za-z]+)"/) || [])[1] || '';
  let licence = 'unknown';
  if (/restricted/i.test(notice) || link === 'videoRestricted') licence = 'mixkit-restricted';
  else if (/^free$/i.test(notice) || link === 'videoFree' || /Mixkit Stock Video Free License/.test(h)) licence = 'mixkit-video';
  const dur = (h.match(/"duration":"PT(\d+)M(\d+)S"/) || []);
  const res = [...h.matchAll(/download-resolution">\s*(\d+)\s*x\s*(\d+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  const big = [...res].sort((x, y) => y[0] * y[1] - x[0] * x[1])[0] || [1920, 1080];
  const portrait = big[1] > big[0];
  const longest = Math.max(0, ...res.map(([x, y]) => Math.max(x, y)));
  const sizes = [...new Set([720, ...[...h.matchAll(/type=(\d{3,4})p/g)].map((m) => Number(m[1])), ...(longest >= 1920 ? [1080] : []), ...(longest >= 3840 ? [2160] : [])])]
    .filter((p) => p >= 360 && p <= 2160).sort((x, y) => x - y);
  const renditionBase = (url) => {
    const match = /^(https:\/\/assets\.mixkit\.co\/[^"?#\s]*?\/(\d+)(?:-video)?-)\d{3,4}\.mp4$/.exec(url);
    return match?.[2] === String(id) ? match[1] : null;
  };
  const declaredUrls = [...h.matchAll(/"contentUrl":"([^"]+)"/g)];
  const base = declaredUrls.map(([, url]) => renditionBase(url)).find(Boolean) || renditionBase(known);
  // the long side the page lists for a size (its 4K is 4096 wide), else 16:9 (it labels the 720p file 1080x720)
  const long = (p) => Math.max(...(res.find(([x, y]) => Math.min(x, y) === p && Math.max(x, y) >= Math.round((p * 16) / 9)) || [Math.round((p * 16) / 9)]));
  const renditions = base ? sizes.map((p) => ({ url: `${base}${p}.mp4`, type: 'video/mp4', w: portrait ? p : long(p), h: portrait ? long(p) : p })) : [];
  // The fragment parser handles quoted attributes in the text around the download link.
  const line = text(h.match(/<p[^>]*download-copy[^>]*>([\s\S]*?)<\/p>/)?.[1]).replace(/^Free Download\s*/i, '');
  const seen = licence === 'unknown' ? null : { quote: short(line, 220) || [notice && `copyrightNotice "${notice}"`, link && `licence link /license/#${link}`].filter(Boolean).join(', '),
    url: page, date: new Date().toISOString().slice(0, 10) };
  return { licence, seen, duration: dur.length ? Number(dur[1]) * 60 + Number(dur[2]) : null, renditions, title: text((h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || '') };
}
// ---------- keyed sources (only with their key in the environment)
export const pexelsUrl = (q, o) => (o.kind === 'video'
  ? `https://api.pexels.com/videos/search?${new URLSearchParams({ query: q, per_page: String(Math.min(40, o.limit * 2)), ...(o.orientation ? { orientation: o.orientation } : {}), size: 'large' })}`
  : `https://api.pexels.com/v1/search?${new URLSearchParams({ query: q, per_page: String(Math.min(40, o.limit * 2)), ...(o.orientation ? { orientation: o.orientation } : {}), ...(o.colour ? { color: o.colour.native } : {}), size: o.minWidth >= 1600 ? 'large' : 'medium' })}`);
export function parsePexels(j, o = {}) {
  if (o.kind === 'video') {
    return (j?.videos || []).map((v) => {
      const files = (v.video_files || []).filter((f) => f.file_type === 'video/mp4').map((f) => ({ url: f.link, type: 'video/mp4', w: f.width, h: f.height, fps: f.fps }));
      const pick = pickRendition(files, o.res || 1080);
      return pick && item('pexels', v.id, { kind: 'video', title: slug(String(v.url || '').split('/').filter(Boolean).pop() || `pexels ${v.id}`).replace(/-\d+$/, '').replace(/-/g, ' '),
        author: v.user?.name || '', authorUrl: v.user?.url || null, page: v.url, thumb: v.image, image: pick.url, renditions: files, width: pick.w, height: pick.h, fps: pick.fps || null, duration: v.duration || null, licence: 'pexels' });
    }).filter(Boolean);
  }
  return (j?.photos || []).map((p) => {
    const w = o.width || 2400;
    const image = p.src?.original ? `${noQuery(p.src.original)}?auto=compress&cs=tinysrgb&w=${w}` : p.src?.large2x;
    return item('pexels', p.id, { kind: o.kind || 'photo', title: p.alt || `pexels ${p.id}`, author: p.photographer || '', authorUrl: p.photographer_url || null, page: p.url,
      thumb: p.src?.medium || p.src?.small, image, width: p.width, height: p.height, licence: 'pexels', colour: p.avg_color || null });
  });
}
async function searchPexels(q, o) { return parsePexels(await getJson(pexelsUrl(q, o), { headers: { Authorization: key('pexels') } }), o); }

export const pixabayUrl = (q, o, k = '') => (o.kind === 'video'
  ? `https://pixabay.com/api/videos/?${new URLSearchParams({ key: k, q, per_page: String(Math.min(50, Math.max(3, o.limit * 2))), safesearch: 'true' })}`
  : `https://pixabay.com/api/?${new URLSearchParams({ key: k, q, image_type: 'photo', per_page: String(Math.min(50, Math.max(3, o.limit * 2))), safesearch: 'true', min_width: String(o.minWidth || 0),
    ...(o.orientation === 'landscape' ? { orientation: 'horizontal' } : o.orientation === 'portrait' ? { orientation: 'vertical' } : {}), ...(o.colour?.pixabay ? { colors: o.colour.pixabay } : {}) })}`);
export function parsePixabay(j, o = {}) {
  if (o.kind === 'video') {
    return (j?.hits || []).map((h) => {
      const files = ['large', 'medium', 'small', 'tiny'].map((k) => h.videos?.[k]).filter((v) => v?.url).map((v) => ({ url: v.url, type: 'video/mp4', w: v.width, h: v.height, bytes: v.size }));
      const pick = pickRendition(files, o.res || 1080);
      return pick && item('pixabay', h.id, { kind: 'video', title: h.tags || `pixabay ${h.id}`, author: h.user || '', page: h.pageURL, thumb: h.videos?.medium?.thumbnail || h.videos?.small?.thumbnail || null,
        image: pick.url, renditions: files, width: pick.w, height: pick.h, bytes: pick.bytes || null, duration: h.duration || null, licence: 'pixabay' });
    }).filter(Boolean);
  }
  return (j?.hits || []).map((h) => item('pixabay', h.id, { kind: o.kind || 'photo', title: h.tags || `pixabay ${h.id}`, author: h.user || '', page: h.pageURL, thumb: h.webformatURL || h.previewURL,
    image: h.largeImageURL || h.webformatURL, width: h.imageWidth, height: h.imageHeight, licence: 'pixabay' }));
}
async function searchPixabay(q, o) { return parsePixabay(await getJson(pixabayUrl(q, o, key('pixabay'))), o); }

const RUNNERS = { openverse: searchOpenverse, commons: searchCommons, nasa: searchNasa, aic: searchAic, met: searchMet, pexels: searchPexels, pixabay: searchPixabay };

// ------------------------------------------------------------------------------------------------ colour
const HUES = { red: 25, yellow: 100, green: 145, teal: 190, cyan: 200, blue: 250, pink: 355 };
/** A --colour value to native filters and a target for thumbnail scoring. */
export function colourOf(v) {
  if (!v) return null;
  const s = String(v).toLowerCase().trim();
  if (['mono', 'bw', 'black_and_white', 'grey', 'gray', 'greyscale', 'grayscale'].includes(s)) return { name: 'mono', mono: true, native: 'gray', unsplash: 'black_and_white', pixabay: 'grayscale' };
  if (/^#?[0-9a-f]{6}$/.test(s)) { const hex = s.startsWith('#') ? s : `#${s}`; const [, C, h] = hexToOklch(hex); return { name: hex, hue: h, chroma: C, native: hex.slice(1), unsplash: nearestNamed(h), pixabay: nearestPixabay(h) }; }
  if (Object.hasOwn(HUES, s)) return { name: s, hue: HUES[s], native: s, unsplash: s === 'cyan' ? 'teal' : s, pixabay: s === 'teal' || s === 'cyan' ? 'turquoise' : s };
  throw new Error(`--colour ${v}: use mono, red, yellow, green, teal, cyan, blue, pink or a #hex`);
}
const nearestNamed = (h) => Object.entries({ red: 25, yellow: 100, green: 145, teal: 190, blue: 250 }).sort((a, b) => hueDist(a[1], h) - hueDist(b[1], h))[0][0];
const nearestPixabay = (h) => ({ red: 'red', yellow: 'yellow', green: 'green', teal: 'turquoise', blue: 'blue' })[nearestNamed(h)];
const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
/** Share of an RGB pixel grid that carries the colour (or reads as mono). */
export function colourScore(rgb, target) {
  let hit = 0; let n = 0;
  for (let i = 0; i + 2 < rgb.length; i += 3) {
    const [, C, h] = rgbToOklch(rgb[i], rgb[i + 1], rgb[i + 2]); n++;
    if (target.mono ? C < 0.035 : C >= 0.04 && hueDist(h, target.hue) <= 35) hit++;
  }
  return n ? hit / n : 0;
}

// sRGB <-> OKLab / OKLCH (for grades and colour scoring)
const toLin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const toGam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
export function rgbToOklab(r, g, b) {
  const R = toLin(r); const G = toLin(g); const B = toLin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function rgbToOklch(r, g, b) { const [L, a, bb] = rgbToOklab(r, g, b); return [L, Math.hypot(a, bb), ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360]; }
export function oklabToRgb(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3; const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3; const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const R = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s; const G = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s; const B = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return [R, G, B].map((c) => toGam(c));
}
/** OKLCH to sRGB 0..1, chroma reduced until it fits the gamut. */
export function oklchToRgb(L, C, h) {
  for (let c = C; c >= 0; c -= 0.002) {
    const rgb = oklabToRgb(L, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180));
    if (rgb.every((v) => v >= -0.0005 && v <= 1.0005)) return rgb.map((v) => Math.min(1, Math.max(0, v)));
  }
  return oklabToRgb(L, 0, 0).map((v) => Math.min(1, Math.max(0, v)));
}
export function hexToOklch(hex) { const n = parseInt(String(hex).replace('#', ''), 16); return rgbToOklch((n >> 16) & 255, (n >> 8) & 255, n & 255); }
export const rgbHex = (rgb) => `#${rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;

// ------------------------------------------------------------------------------------------------ search
export function parseArgs(argv) {
  const VALUED = new Set(['kind', 'source', 'orientation', 'min-width', 'colour', 'color', 'limit', 'out', 'pick', 'cols', 'cell', 'to', 'from', 'name', 'width', 'res', 'trim', 'max-mb',
    'record', 'look', 'accent', 'split-hue', 'focus', 'aspect', 'grain', 'speed', 'suffix', 'strength', 'chroma', 'scan', 'fit']);
  const FLAGS = new Set(['allow-network', 'allow-credit', 'json', 'no-check', 'dry-run', 'help', 'scrub', 'brand-supplied', 'arc', 'no-text', 'people', 'no-people', 'clean', 'run', 'verify']);
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') { args.help = true; continue; }
    if (!a.startsWith('--')) { args._.push(a); continue; }
    const eq = a.indexOf('=');
    const k = a.slice(2, eq === -1 ? undefined : eq);
    if (Object.hasOwn(args, k === 'color' ? 'colour' : k)) throw new Usage('Repeated argument');
    if (VALUED.has(k)) {
      const v = eq === -1 ? argv[++i] : a.slice(eq + 1);
      if (v === undefined || v === '' || (eq === -1 && v.startsWith('--'))) throw new Usage(`--${k} needs a value`);
      args[k === 'color' ? 'colour' : k] = v;
    } else if (FLAGS.has(k) && eq === -1) args[k] = true;
    else throw new Usage(`unknown option --${k}`);
  }
  return args;
}
export class Usage extends Error {}
const num = (args, k, def, lo, hi) => {
  if (args[k] === undefined) return def;
  const n = Number(args[k]);
  if (!Number.isFinite(n) || n < lo || n > hi) throw new Usage(`--${k} must be a number from ${lo} to ${hi}`);
  return n;
};

/**
 * Search options from the arguments (kind, sources, filters). A named source without a search for the kind is
 * skipped with a note in `skipped` (--kind art --source met,aic,commons searches the museums); only when no named
 * source is left is it a usage error.
 */
export function searchOptions(args, env = process.env) {
  const kind = String(args.kind || 'photo').toLowerCase();
  if (!['photo', 'video', 'texture', 'art'].includes(kind)) throw new Usage('--kind is photo, video, texture or art');
  const orientation = args.orientation ? ({ landscape: 'landscape', wide: 'landscape', portrait: 'portrait', tall: 'portrait', square: 'square' }[String(args.orientation).toLowerCase()]) : null;
  if (args.orientation && !orientation) throw new Usage('--orientation is landscape, portrait or square');
  const usable = allow(args);
  let sources = usable; const skipped = [];
  if (args.source && args.source !== 'all') {
    const named = usable;
    for (const s of named) if (!SOURCES[s]) throw new Usage(`unknown source ${s}: ${Object.keys(SOURCES).join(', ')}`);
    sources = named.filter((s) => SOURCES[s].kinds.includes(kind));
    for (const s of named) if (!sources.includes(s)) skipped.push(`${SOURCES[s].name} has no ${kind} search (it serves ${SOURCES[s].kinds.join(', ')})`);
    if (!sources.length) throw new Usage(skipped.join('; '));
    for (const s of sources) if (SOURCES[s].env && !env[SOURCES[s].env]) throw new Usage(`${SOURCES[s].name} needs ${SOURCES[s].env} in the environment`);
  }
  return { kind, sources, skipped, orientation, minWidth: num(args, 'min-width', kind === 'video' ? 1280 : 1600, 0, 20000), limit: Math.round(num(args, 'limit', 8, 1, 30)),
    width: Math.round(num(args, 'width', 2400, 400, 4000)), res: Math.round(num(args, 'res', 1080, 240, 2160)), allowCredit: Boolean(args['allow-credit']),
    colour: colourOf(args.colour), check: !args['no-check'], ...vetOptions(args) };
}
/**
 * The vet's options from the arguments: people (true keep only pictures with people, false drop them, null either),
 * clean (filter metadata for likely text), fit (a w/h a crop must keep at --min-width px). Inspect visually.
 */
export function vetOptions(args) {
  if (args.people && args['no-people']) throw new Usage('--people and --no-people: choose one');
  let fit = null;
  if (args.fit !== undefined) {
    const [a, b] = String(args.fit).split(/[:/x]/).map(Number);
    if (!(Number.isFinite(a) && Number.isFinite(b) && a > 0 && b > 0)) throw new Usage('--fit is w:h (4:5, 16:9, 1:1): the shape the picture is cropped to');
    fit = a / b;
  }
  return { people: args.people ? true : args['no-people'] ? false : null, clean: Boolean(args.clean), fit };
}
/** Words in a record that say people are in the picture (its title, description and tags). */
export const PEOPLE_WORDS = /\b(person|people|persons|man|men|woman|women|girl|girls|boy|boys|child|children|kid|kids|baby|portrait|selfie|face|faces|model|couple|family|friends|team|crowd|businessman|businesswoman|student|students|worker|workers|chef|barista|athlete|dancer|doctor|nurse|teacher|hands?|smiling|smile|lady|guy|teen|teenager|mother|father)\b/i;
/** Words that say a picture carries text, a sign, a logo or a watermark. */
export const TEXT_WORDS = /\b(text|sign|signs|signage|logo|logos|watermark|typography|lettering|letters|quote|poster|billboard|label|menu|neon sign|headline|newspaper|screen ?shot)\b/i;
const recordWords = (it) => [it.title, it.description, ...(it.tags || [])].filter(Boolean).join(' ');
export const peopleWords = (it) => PEOPLE_WORDS.test(recordWords(it));
export const textWords = (it) => TEXT_WORDS.test(recordWords(it));
/** The width a picture keeps after a crop to the shape `fit` (w/h). Pure. */
export const fitWidth = (w, h, fit) => Math.min(w, h * fit);
/** A texture search asks for the surface itself. */
export const searchQuery = (q, kind) => (kind === 'texture' && !/\b(texture|macro|surface|pattern|close[- ]?up|detail)\b/i.test(q) ? `${q} texture` : q);

/** Keep what a film may use: licence, size, shape; one picture per near-duplicate title. Returns { keep, skipped }. */
export function filterItems(items, o) {
  const skipped = { licence: 0, small: 0, shape: 0, alike: 0, ai: 0, fit: 0, reasons: {} };
  const titles = new Map(); const seen = new Set();
  const keep = items.filter((it) => {
    const lic = licenceAllowed(it.licence, o);
    if (!lic.ok) { skipped.licence++; const r = `${LICENCES[it.licence]?.name || it.licence}: ${lic.why}`; skipped.reasons[r] = (skipped.reasons[r] || 0) + 1; return false; }
    const k = String(it.image || it.ref).toLowerCase().split('?')[0];
    if (seen.has(k)) return false; seen.add(k);
    if (it.ai) { skipped.ai++; return false; } // generated, not photographed or filmed
    if (it.width && it.width < o.minWidth) { skipped.small++; return false; }
    if (o.fit && it.width && it.height && fitWidth(it.width, it.height, o.fit) < o.minWidth) { skipped.fit++; return false; }
    if (o.orientation && it.width && it.height && shapeOf(it.width, it.height) !== o.orientation) { skipped.shape++; return false; }
    const t = String(it.title).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 32);
    const n = (titles.get(t) || 0) + 1; titles.set(t, n);
    if (t && n > 2) { skipped.alike++; return false; }
    return true;
  });
  return { keep, skipped };
}
/** Interleave the sources (one from each in turn) so a sheet shows the range, and number them from 1. */
export function interleave(groups, limit) {
  const lists = groups.map((g) => g.slice(0, limit)); const out = [];
  for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (i < l.length) out.push(l[i]);
  return out.map((it, k) => ({ n: k + 1, ...it }));
}

/** What to do when a search shows nothing, from what happened: no source answered, everything found was dropped, or
 * nothing matched. */
export function emptyHint(o, report) {
  const rs = o.sources.map((s) => [s, report[s] || { found: 0, skipped: {} }]);
  const errs = rs.filter(([, r]) => r.error).map(([s, r]) => `${SOURCES[s]?.name || s}: ${r.error}`);
  if (errs.length && errs.length === rs.length) return `Nothing usable: no source answered (${errs.join('; ')}). Wait a minute and search again, or name another --source.`;
  if (rs.some(([, r]) => r.found)) {
    const sk = {}; for (const [, r] of rs) for (const [k, v] of Object.entries(r.skipped || {})) if (typeof v === 'number') sk[k] = (sk[k] || 0) + v;
    const tips = [(sk.small || sk.fit) && 'a smaller --min-width', sk.fit && 'another --fit', sk.shape && 'no --orientation',
      (sk.people || sk.text) && 'no --people, --no-people or --clean', sk.dead && 'searching again later (files did not load)',
      (sk.licence || sk.alike || sk.ai) && 'another --source or other words'].filter(Boolean);
    return `Nothing usable: everything found was dropped (the counts above say why). Try ${tips.join(', ') || 'other words'}.`;
  }
  return `Nothing found${errs.length ? ` (${errs.join('; ')})` : ''}. Name the subject's own things ("basalt", "tide pool", "kiln"), use fewer words, or another --kind.`;
}
/**
 * One search, gathered: every source of `o` asked at once, each answer filtered (licence, size, shape), the stills'
 * files checked, and, with a colour, thumbnails ranked by it. Returns { q, groups, report,
 * vetNote }: one list per source, in the source's order, and what was dropped and why.
 */
async function gatherSearch(query, o, out) {
  const q = searchQuery(query, o.kind);
  const results = await Promise.all(o.sources.map(async (s) => {
    try { return { s, items: await RUNNERS[s](q, o) }; }
    catch (e) { return { s, items: [], error: redact(e.message) }; }
  }));
  const groups = []; const report = {};
  for (const r of results) {
    const { keep, skipped } = filterItems(r.items, o);
    report[r.s] = { found: r.items.length, kept: keep.length, skipped, error: r.error || null };
    groups.push(keep.slice(0, o.limit + 3));
  }
  if (o.check) {
    await mapLimit(groups.flat().filter((it) => it.kind !== 'video' && (!it.width || ['nasa', 'openverse', 'aic'].includes(it.source))), 6, async (it) => {
      if (it.source === 'aic') { it.checked = await aicServe(it, o.width) ? 'ok' : 'no available rendition'; return; } // the width AIC really serves (it redirects others to 843 px)
      const p = await probeUrl(it.image, 12000); it.checked = p.ok ? 'ok' : p.why;
      if (p.ok && p.w) { it.width = p.w; it.height = p.h; }
      if (p.ok && p.bytes) it.bytes = p.bytes;
    });
    for (const g of groups) for (let i = g.length - 1; i >= 0; i--) {
      const it = g[i];
      if (it.checked && it.checked !== 'ok') { report[it.source].skipped.dead = (report[it.source].skipped.dead || 0) + 1; g.splice(i, 1); }
      else if (it.width && it.width < o.minWidth) { report[it.source].skipped.small++; g.splice(i, 1); }
    }
  }
  const vetNote = await vetGroups(groups, report, o);
  if (o.colour && ffmpegOk()) {
    const tmp = fs.mkdtempSync(path.join(path.dirname(out), '_cinetic_'));
    try {
      await mapLimit(groups.flat().filter((it) => it.thumb), 4, async (it) => {
        const f = await fetchThumb(it, tmp);
        if (f) it.colourScore = Number(colourScore(pixelGrid(f, 24), o.colour).toFixed(3));
      });
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    for (const g of groups) g.sort((a, b) => (b.colourScore ?? 0) - (a.colourScore ?? 0));
  }
  return { q, groups, report, vetNote };
}
/** What each source of a search showed and dropped, one line each. */
function printReport(o, report, items) {
  for (const s of o.sources) {
    const r = report[s]; const sk = r.skipped;
    const dropped = [sk.licence && `${sk.licence} licence`, sk.ai && `${sk.ai} AI-generated`, sk.small && `${sk.small} too small`, sk.fit && `${sk.fit} too small at the --fit shape`, sk.shape && `${sk.shape} other shape`, sk.alike && `${sk.alike} alike`, sk.dead && `${sk.dead} did not load`, sk.people && `${sk.people} ${o.people ? 'without' : 'with'} people`, sk.text && `${sk.text} with text or a logo`].filter(Boolean);
    console.log(`  ${SOURCES[s].name.padEnd(32)} ${r.error ? `could not search (${r.error})` : `${items.filter((it) => it.source === s).length} shown of ${r.found}${dropped.length ? ` (dropped: ${dropped.join(', ')})` : ''}`}`);
  }
}
/** The numbered list of a results file's items (ref, size, length, licence, title, flags, notes). */
function printItems(items) {
  const noteCount = {}; for (const it of items) for (const n of it.notes || []) noteCount[n] = (noteCount[n] || 0) + 1;
  const shared = Object.keys(noteCount).filter((n) => noteCount[n] > 2);
  for (const it of items) {
    const px = it.width && it.height ? `${it.width}x${it.height}` : 'size ?';
    const extra = it.kind === 'video' ? ` ${it.duration ? `${Math.round(it.duration)}s` : ''}` : '';
    const flags = [it.people && (it.faces ? `${it.faces} face${it.faces > 1 ? 's' : ''}` : 'people'), it.textLines && 'text?', it.soft && 'soft'].filter(Boolean).join(', ');
    console.log(`#${String(it.n).padEnd(3)} ${it.ref.padEnd(Math.min(48, Math.max(...items.map((x) => x.ref.length))))} ${px.padEnd(10)}${extra.padEnd(5)} ${(it.licence).padEnd(13)} ${short(it.title, 60)}${it.colourScore !== undefined ? `  [colour ${it.colourScore}]` : ''}${flags ? `  [${flags}]` : ''}`);
    if (it.author && ['pexels', 'pixabay'].includes(it.source)) console.log(`     by ${short(it.author, 50)} on ${SOURCES[it.source].name}`);
    if (it.shows) console.log(`     shows: ${it.shows}`);
    for (const n of it.notes || []) if (!shared.includes(n)) console.log(`     note: ${n}`);
  }
  for (const n of shared) console.log(`note (${noteCount[n]} items): ${n}`);
}
const privateJson = (p) => {
  const file = local(p);
  if (!/\.json$/i.test(file) || path.relative(process.cwd(), file).split(path.sep).some((k) => ['public','src','scripts','node_modules','.git'].includes(k.toLowerCase()))) throw new Usage('Store this JSON in a private project folder');
  return file;
};
const resultFile = (file) => createPath(privateJson(file));
async function cmdSearch(args) {
  const query = args._.join(' ').trim();
  if (!query || query.length > 240) throw new Usage('search needs a query, e.g. search "basalt cliff"');
  const o = searchOptions(args);
  for (const n of o.skipped) console.error(`note: ${n}; skipped, searching ${o.sources.map((s) => SOURCES[s].name).join(', ')}`);
  const out = resultFile(args.out || path.join('out', 'assets', `${slug(query, 5) || 'search'}-${o.kind}.json`));
  const { q, groups, report, vetNote } = await gatherSearch(query, o, out);
  const items = interleave(groups, o.limit);
  const doc = { query, searched: q, kind: o.kind, created: new Date().toISOString(), options: { sources: o.sources, orientation: o.orientation, minWidth: o.minWidth, limit: o.limit, allowCredit: o.allowCredit, colour: o.colour?.name || null, people: o.people, clean: o.clean, fit: o.fit, vet: 'metadata only' }, report, items };
  fs.writeFileSync(out, JSON.stringify(doc, null, 1), exclusive);
  if (args.json) { console.log(JSON.stringify(doc, null, 1)); return items.length ? 0 : 1; }
  console.log(`ASSETS · ${o.kind} · "${q}" · verify rights before use · at least ${o.minWidth}px${o.orientation ? ` · ${o.orientation}` : ''}${o.fit ? ` · fits ${args.fit}` : ''}${o.colour ? ` · colour ${o.colour.name}` : ''}${o.people === true ? ' · people' : o.people === false ? ' · no people' : ''}${o.clean ? ' · clean' : ''}`);
  if (vetNote) console.log(`  (${vetNote})`);
  printReport(o, report, items);
  const keyed = Object.keys(SOURCES).filter((s) => SOURCES[s].env && SOURCES[s].kinds.includes(o.kind) && !hasKey(s));
  if (keyed.length) console.log(`  (more with a key: ${keyed.map((s) => SOURCES[s].env).join(', ')})`);
  console.log('');
  printItems(items);
  console.log('');
  console.log(`Saved ${path.relative(process.cwd(), out) || out}`);
  if (!items.length) { console.log(emptyHint(o, report)); return 1; }
  console.log('Inspect the results and original terms. Use sheet or get with --allow-network and the same --source. Quote #n and specify --from for get.');
  return 0;
}

// ------------------------------------------------------------------------------------------------ vet
/** Under this Laplacian variance (480 px thumbnail) a picture reads soft: shown last and marked on the sheet. */
export const VET = { soft: 45 };
/**
 * One item's vet from its record and its thumbnail read (or null): people (words, or a frontal face), faces,
 * textLines (steady text-like lines, or text words in the record), soft. Pure.
 */
export function vetItem(it, read) {
  const lines = read ? steadyText([read.lines || []]).length : 0;
  return { people: peopleWords(it) || Boolean(read?.faces), faces: read?.faces ?? null, textLines: lines + (textWords(it) ? 1 : 0), soft: read ? read.lap < VET.soft : false, detail: read?.lap ?? null };
}
/** Keep an item under the vet options? (people true/false/null, clean). Pure. */
export const vetKeeps = (v, o) => !((o.people === true && !v.people) || (o.people === false && v.people) || (o.clean && v.textLines > 0));
// Metadata-only screening. No implicit installation or execution of Python helpers.
async function vetGroups(groups, report, o) {
  const note = 'Metadata only. Check actual people, labels, watermarks, sharpness and rights visually.';
  for (const g of groups) {
    for (let i = g.length - 1; i >= 0; i--) {
      const it = g[i]; const v = vetItem(it, null);
      Object.assign(it, v);
      if (!vetKeeps(v, o)) {
        const sk = report[it.source].skipped;
        if (o.clean && v.textLines > 0) sk.text = (sk.text || 0) + 1; else sk.people = (sk.people || 0) + 1;
        g.splice(i, 1);
      }
    }
    g.sort((a, b) => Number(a.soft) - Number(b.soft)); // stable: soft pictures sink, the order is otherwise the source's
  }
  return note;
}

// ------------------------------------------------------------------------------------------------ sheet
/**
 * Contact-sheet geometry: n cells of cellW x round(cellW / aspect) in `cols` columns, a label strip under
 * each, a gutter around everything. Pure (tested).
 */
export function sheetLayout(n, { cols = 4, cellW = 400, aspect = 16 / 9, gutter = 12, label = 30 } = {}) {
  const c = Math.max(1, Math.min(cols, n || 1));
  const rows = Math.max(1, Math.ceil((n || 0) / c));
  const cellH = Math.round(cellW / aspect);
  const W = gutter + c * (cellW + gutter); const H = gutter + rows * (cellH + label + gutter);
  const cells = Array.from({ length: n }, (_, i) => ({ i, col: i % c, row: Math.floor(i / c), x: gutter + (i % c) * (cellW + gutter), y: gutter + Math.floor(i / c) * (cellH + label + gutter), w: cellW, h: cellH, labelY: gutter + Math.floor(i / c) * (cellH + label + gutter) + cellH + 6 }));
  return { cols: c, rows, cellW, cellH, W: W + (W % 2), H: H + (H % 2), cells };
}
const FONTS = ['C:/Windows/Fonts/arial.ttf', 'C:/Windows/Fonts/segoeui.ttf', '/System/Library/Fonts/Supplemental/Arial.ttf', '/Library/Fonts/Arial.ttf', '/System/Library/Fonts/Helvetica.ttc',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf', '/usr/share/fonts/TTF/DejaVuSans.ttf'];
const labelFont = () => /\bdrawtext\b/.test(spawnSync('ffmpeg', ['-hide_banner', '-filters'], {encoding: 'utf8', timeout: 5000}).stdout || '') && FONTS.find((f) => { try { return path.isAbsolute(f) && fs.statSync(f).isFile(); } catch { return false; } }) || null;
// The selected font comes exclusively from FONTS. Drive letters need filter-level escaping.
const ffEsc = (font) => font.split(':').join('\\:');
const labelText = (s, max = 52) => String(s).replace(/[^A-Za-z0-9 #.x/+-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
let FF = null;
export function ffmpegOk() { if (FF === null) FF = spawnSync('ffmpeg', ['-hide_banner', '-version'], { encoding: 'utf8', timeout: 5000 }).status === 0; return FF; }
// Keep FFmpeg away from playlists, network protocols and filename patterns.
function mediaInput(file) {
  const full = localInput(file);
  const bytes = Buffer.alloc(32);
  const fd = fs.openSync(full, 'r');
  try { fs.readSync(fd, bytes); } finally { fs.closeSync(fd); }
  const kind = sniff(bytes);
  if (!kind) throw new Error('Unsupported or unreadable local media');
  const demux = {mp4: 'mov', mov: 'mov', webm: 'matroska', avif: 'mov', jpg: 'jpeg_pipe', png: 'png_pipe', gif: 'gif', webp: 'webp_pipe'};
  return ['-protocol_whitelist', 'file', '-f', demux[kind.ext], '-i', full];
}
const renderArgs = (argv) => {
  const out = ['-nostdin', '-xerror', '-n'];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '-i') out.push(...mediaInput(argv[++i]));
    else out.push(argv[i]);
  }
  return out;
};
function ff(argv, what) {
  const file = argv.at(-1);
  if (!/\.(?:jpg|jpeg|png|mp4)$/i.test(file) || /[%*?[\]]/.test(file)) throw new Usage('Choose a plain JPG, PNG or MP4 output');
  argv[argv.length - 1] = createPath(file);
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...renderArgs(argv)], { timeout: 180000, killSignal: 'SIGKILL', encoding: 'utf8' });
  if (r.error || r.status !== 0 || !fs.statSync(localInput(file)).size) throw new Error(`${what}: FFmpeg failed or wrote an empty file`);
  return r;
}
/** N times spread across a clip of `dur` seconds (0.3 s margins; one frame = the middle, at most 1 s in). Pure. */
export const scanTimes = (dur, n) => {
  if (n <= 1) return [Math.min(1, dur / 2)];
  const a = Math.min(0.3, dur / 4);
  const b = Math.max(a, dur - a);
  return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
};
/** Mean colours of a w x w grid of an image (via ffmpeg), as a flat RGB byte array. */
export function pixelGrid(file, w = 24) {
  return frameGrid(file, null, w, w);
}
async function fetchThumb(it, dir) {
  const url = it.thumb || it.image; if (!url) return null;
  const digest = crypto.createHash('sha256').update(String(url)).digest('hex');
  const file = local(path.join(dir, `${digest}.img`));
  if (fs.existsSync(file)) return localInput(file, dir, 8 << 20);
  try {
    const r = await network(url, { headers: imageHeaders(url), signal: AbortSignal.timeout(30000) });
    if (!r.ok) return null;
    const b = await readBytes(r, 8 << 20);
    if (!sniff(b) || sniff(b).media !== 'image') return null;
    fs.writeFileSync(file, b, exclusive); return file;
  } catch { return null; }
}
function listLocal(paths) {
  const out = [];
  for (const p of paths) {
    const st = fs.existsSync(local(p)) ? fs.statSync(p) : null;
    if (!st) throw new Usage(`no such file or folder: ${p}`);
    if (st.isDirectory()) for (const f of fs.readdirSync(p).sort()) { if (/\.(jpe?g|png|webp|avif|mp4|webm|mov)$/i.test(f)) out.push(localInput(path.join(p, f))); }
    else out.push(localInput(p));
    if (out.length > 64) throw new Usage('Use at most 64 local media files');
  }
  return out;
}
async function cmdSheet(args) {
  if (args._.length === 1 && /\.json$/i.test(args._[0])) allow(args);
  const parent = local('out');
  fs.mkdirSync(parent, { recursive: true, mode: 0o700 });
  const dir = fs.mkdtempSync(path.join(parent, '_sheet_'));
  try { return await makeSheet(args, dir); }
  finally { fs.rmSync(dir, {recursive: true, force: true}); }
}
async function makeSheet(args, dir) {
  if (!ffmpegOk()) throw new Error('sheet needs ffmpeg on the PATH');
  if (!args._.length) throw new Usage('sheet needs a results file from search, or image/video files or folders');
  const fromResults = args._.length === 1 && /\.json$/i.test(args._[0]);
  let cells = []; let out;
  const cellW = Math.round(num(args, 'cell', 400, 120, 960));
  if (fromResults) {
    const doc = JSON.parse(readSource(privateJson(args._[0])));
    let items = doc.items || [];
    if (args.pick) { const want = new Set(String(args.pick).split(',').map((s) => Number(s.replace('#', '')))); items = items.filter((it) => want.has(it.n)); }
    if (!items.length) throw new Usage('nothing to show (an empty search, or --pick matched none)');
    if (!Array.isArray(items) || items.length > 64 || items.some((it) => !allow(args).includes(it.source))) throw new Usage('Select at most 64 thumbnails from the approved sources');
    if (args.scan) throw new Usage('Use --scan with an approved local video, not with a results file');
    const files = await mapLimit(items, 4, (it) => fetchThumb(it, dir));
    const label = (it) => `#${it.n} ${it.source} ${it.width ? `${it.width}x${it.height}` : ''} ${it.kind === 'video' ? `video ${it.duration ? `${Math.round(it.duration)}s` : ''}` : ''} ${it.licence}${it.people ? ' P' : ''}${it.textLines ? ' T' : ''}${it.soft ? ' soft' : ''}${it.title ? ` ${it.title}` : ''}`; // the title last: the cell clips it
    cells = items.map((it, k) => ({ file: files[k], label: label(it) }));
    out = args.out || `${args._[0].replace(/\.json$/i, '')}.sheet.png`;
  } else {
    const files = listLocal(args._);
    if (!files.length) throw new Usage('no images or videos in those paths');
    // a clip shows one frame, or --scan N frames spread across it (choose the seconds before trimming)
    const scan = Math.round(num(args, 'scan', 1, 1, 12));
    if (files.length * scan > 64) throw new Usage('Use a smaller selection or scan count');
    cells = files.flatMap((f, k) => {
      if (!/\.(mp4|webm|mov)$/i.test(f)) return [{ file: f, label: `${k + 1} ${path.basename(f)}` }];
      const dur = probeFile(f)?.duration || 2;
      return scanTimes(dur, scan).map((t, j) => {
        const tmp = path.join(dir, `frame-${k}-${j}.png`);
        try { ff(['-ss', t.toFixed(2), '-i', f, '-frames:v', '1', '-vf', 'scale=640:-2', tmp], 'frame'); } catch { return { file: null, label: '' }; }
        return { file: tmp, label: `${k + 1} ${path.basename(f).slice(0, 28)} ${t.toFixed(1)}s` };
      });
    });
    out = args.out || path.join(path.dirname(files[0]), 'sheet.png');
  }
  const L = sheetLayout(cells.length, { cols: Math.round(num(args, 'cols', 4, 1, 8)), cellW });
  if (cells.some((c) => !c.file)) throw new Error('One or more media previews are unavailable. Inspect the sources manually');
  if (L.W * L.H > 32000000 || L.H > 16384) throw new Error('Reduce sheet dimensions');
  if (!/\.png$/i.test(out)) throw new Usage('Choose a .png output');
  const font = labelFont();
  const inputs = []; const chains = [`color=c=0x15171a:s=${L.W}x${L.H}:d=1[bg]`]; let last = 'bg'; let k = 0;
  cells.forEach((c, i) => {
    if (!c.file) return;
    inputs.push('-i', c.file);
    const cl = L.cells[i];
    chains.push(`[${k}:v]scale=${cl.w}:${cl.h}:force_original_aspect_ratio=decrease,pad=${cl.w}:${cl.h}:(ow-iw)/2:(oh-ih)/2:color=0x0b0c0e,setsar=1,format=rgb24[c${k}]`);
    chains.push(`[${last}][c${k}]overlay=${cl.x}:${cl.y}[o${k}]`); last = `o${k}`; k++;
  });
  if (font) {
    const draws = cells.map((c, i) => `drawtext=fontfile='${ffEsc(font)}':text='${labelText(c.label, Math.floor(L.cellW / 8.6))}':x=${L.cells[i].x + 2}:y=${L.cells[i].labelY}:fontsize=16:fontcolor=0xd8dade`).join(',');
    chains.push(`[${last}]${draws}[out]`); last = 'out';
  }
  ff([...inputs, '-filter_complex', chains.join(';'), '-map', `[${last}]`, '-frames:v', '1', out], 'sheet');
  console.log(`Sheet ${out} · ${cells.length} cells (${cells.filter((c) => !c.file).length} missing) · ${L.cols} x ${L.rows}${font ? '' : ' · no label font found: cells run left to right, top to bottom'}`);
  console.log('Look at it. Choose for light, depth and one idea, not for the subject alone; refuse stock gestures. Labels: P people, T text or a logo, soft.');
  return 0;
}

// ------------------------------------------------------------------------------------------------ get
/** Where the private licence record of a download folder lives: <film>/assets/licences.json, outside public/. */
export function recordPath(to, override) {
  if (override) return privateJson(override);
  return privateJson('assets/licences.json');
}
/** A file's path inside the nearest public/ folder (what staticFile() takes), or null. */
export function publicPath(file) {
  const parts = path.resolve(file).split(path.sep); const i = parts.lastIndexOf('public');
  return i >= 0 ? parts.slice(i + 1).join('/') : null;
}
export function readRecord(file) {
  const p = privateJson(file);
  if (!fs.existsSync(p)) return { items: [] };
  const doc = JSON.parse(readSource(p));
  if (!Array.isArray(doc.items) || !String(doc.about).startsWith('Private licence record of this film')) throw new Error('Preserve unrelated or invalid JSON and choose a new --record path');
  return doc;
}
/** One record entry (the shape scripts/audio/track.py keeps for music, for imagery). */
export function recordEntry(it, f) {
  const L = LICENCES[it.licence] || LICENCES.unknown;
  const seen = L.seen;
  let licenceUrl = L.url || null;
  if (it.licence === 'by') {
    const version = it.licenceVersion;
    if (!/^(1\.0|2\.0|2\.5|3\.0|4\.0)$/.test(version) || !it.author || !it.page) throw new Error('Missing CC BY version, author or source');
    licenceUrl = `https://creativecommons.org/licenses/by/${version}/`;
    if (it.licenceUrl && it.licenceUrl.replace(/^http:/, 'https:') !== licenceUrl) throw new Error('Review the exact licence manually');
  }
  const credit = L.credit ? `${it.title} by ${it.author || it.provider}, ${it.page}, ${L.name} ${licenceUrl}. ${f.modifications || 'Record final edits before publication.'}` : null;
  return {
    file: f.file, sha256: f.sha256, bytes: f.bytes, kind: it.kind, width: f.width ?? it.width ?? null, height: f.height ?? it.height ?? null,
    ...(it.kind === 'video' ? { duration: f.duration ?? it.duration ?? null, fps: f.fps ?? it.fps ?? null } : {}),
    title: it.title, author: it.author || null, source: SOURCES[it.source]?.name || it.source, provider: it.provider, ref: it.ref, page: it.page, file_url: noQuery(it.image),
    licence: L.name, licence_id: it.licence, licence_url: licenceUrl, credit_required: Boolean(L.credit), credit,
    licence_seen: seen ? { quote: seen.quote, url: seen.url, date: seen.date || CHECKED } : null,
    limits: L.limits || null, notes: it.notes || [], checked: new Date().toISOString().slice(0, 10),
    modifications: f.modifications || null, shown_on_screen: false,
  };
}
export function writeRecord(file, entry) {
  const doc = readRecord(file);
  doc.about = 'Private licence record of this film. Metadata only. Check every source, modification, credit and permission before publication.';
  if (doc.items.some((x) => x.file === entry.file)) throw new Error('Existing rights record. Select a different filename');
  doc.items.push(entry);
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const tmp = fs.mkdtempSync(path.join(path.dirname(file), '_record_'));
  try {
    const data = JSON.stringify(doc, null, 1);
    if (Buffer.byteLength(data) > 2 ** 21) throw new Error('Choose a new private record');
    const next = path.join(tmp, 'next.json');
    fs.writeFileSync(next, data, exclusive);
    fs.renameSync(next, privateJson(file));
  } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
  return doc;
}
/** Split a ref list on the commas that start a new ref (#n, n, or <source>:), so a file title may hold commas. */
export const splitRefs = (s) => String(s).split(/,(?=\s*(?:#?\d+\s*(?:,|$)|[a-z]+:))/).map((x) => x.trim()).filter(Boolean);
/** Resolve "#n" refs against the explicit --from results file, else keep "<source>:<id>". */
export function resolveRefs(list, doc) {
  return list.map((r) => {
    const m = String(r).match(/^#?(\d+)$/);
    if (!m) return { ref: r, hint: doc?.items?.find((it) => it.ref === r) || null };
    const it = doc?.items?.find((x) => x.n === Number(m[1]));
    if (!it) throw new Usage(`#${m[1]} is not in the results${doc ? '' : ' (no results file: pass --from <results.json>)'}`);
    return { ref: it.ref, hint: it };
  });
}
/** Fresh metadata and licence for one ref, read from its source (never trusted from a results file). */
async function lookup(ref, o, hint) {
  const m = String(ref).match(/^([a-z]+):(.+)$/);
  if (!m || !Object.hasOwn(SOURCES, m[1]) || !permission.getStore()?.sources.includes(m[1])) throw new Error(`a ref looks like <source>:<id> (${Object.keys(SOURCES).join(', ')}), as search prints it`);
  const [, src, id] = m;
  if (id.length > 512 || /[\x00-\x1f\x7f]/.test(id) || (['met','aic','pexels','pixabay'].includes(src) && !/^\d+$/.test(id))) throw new Usage('Invalid media reference');
  if (SOURCES[src].env && !hasKey(src)) throw new Error(`${SOURCES[src].name} needs ${SOURCES[src].env} in the environment`);
  let kind = hint?.kind || o.kind || 'photo';
  if (!SOURCES[src].kinds.includes(kind)) kind = SOURCES[src].kinds[0]; // the last search was another kind: a stills site serves stills
  if (src === 'openverse') { const it = parseOpenverse({ results: [await getJson(`https://api.openverse.org/v1/images/${encodeURIComponent(id)}/`, { ms: 40000 })] }, { kind })[0]; if (permission.getStore().sources.includes('commons')) await commonsSizes(it && /upload\.wikimedia/.test(it.image) ? [it] : [], o.width); return it; }
  if (src === 'commons') {
    const j = await getJson(commonsApi({ ...commonsRefParam(id), prop: 'imageinfo|videoinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: String(o.width), iiextmetadatafilter: COMMONS_META, iiextmetadatalanguage: 'en', viprop: 'derivatives' }));
    const pg = j?.query?.pages?.[0]; const video = /^video\//.test(pg?.imageinfo?.[0]?.mime || '');
    return parseCommons({ query: { pages: [pg] } }, { kind: video ? 'video' : kind, width: o.width, res: o.res })[0];
  }
  if (src === 'nasa') {
    const nid = decodeURIComponent(id);
    const j = await getJson(`https://images-api.nasa.gov/search?${new URLSearchParams({ nasa_id: nid })}`);
    const it = parseNasaSearch(j, { kind })[0]; if (!it) return null;
    const man = parseNasaManifest(await getJson(nasaHref(it.manifest)), it.kind);
    if (it.kind === 'video') { const pick = pickRendition(man.renditions.filter((x) => !x.orig), o.res); Object.assign(it, { image: pick?.url, width: pick?.w, height: pick?.h }); }
    else it.image = (o.width > 1600 ? man.orig : null) || man.large || man.medium;
    return it;
  }
  if (src === 'aic') {
    const j = await getJson(`https://api.artic.edu/api/v1/artworks/${encodeURIComponent(id)}?fields=${AIC_FIELDS.join(',')}`, { headers: AIC_HEADERS });
    const it = parseAic({ data: [j.data], config: j.config }, o)[0]; if (!it) return null;
    const w = await aicServe(it, o.width);
    if (w && w < Math.min(o.width, it.full?.[0] || o.width)) it.notes = [...it.notes, `AIC serves this work at ${w} px wide only (asked ${o.width}${it.full ? `, the original is ${it.full[0]}` : ''}): use it small or behind a defocus, or choose another work`];
    return it;
  }
  if (src === 'met') return parseMetObject(await getJson(metObjectUrl(id)), {});
  if (src === 'pexels') {
    const video = kind === 'video';
    const j = await getJson(video ? `https://api.pexels.com/videos/videos/${id}` : `https://api.pexels.com/v1/photos/${id}`, { headers: { Authorization: key('pexels') } });
    return parsePexels(video ? { videos: [j] } : { photos: [j] }, { kind, width: o.width, res: o.res })[0];
  }
  if (src === 'pixabay') {
    const video = kind === 'video';
    const j = await getJson(`https://pixabay.com/api/${video ? 'videos/' : ''}?${new URLSearchParams({ key: key('pixabay'), id })}`);
    return parsePixabay(j, { kind, res: o.res })[0];
  }
  return null;
}
async function download(url, file, capBytes) {
  const r = await network(url, { headers: imageHeaders(url), signal: AbortSignal.timeout(900000) });
  if (!r.ok) throw new Error(`the file did not load (HTTP ${r.status})`);
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(createPath(file), 'wx', 0o600);
  let n = 0;
  const head = [];
  try {
    for await (const chunk of r.body) {
      if (n + chunk.length > capBytes) throw new Error('File exceeds the download limit');
      if (n < 262144) head.push(chunk.subarray(0, 262144 - n));
      n += chunk.length;
      hash.update(chunk);
      fs.writeFileSync(fd, chunk);
    }
  } finally { fs.closeSync(fd); }
  return { bytes: n, sha256: hash.digest('hex'), head: Buffer.concat(head) };
}
export function probeFile(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', ...mediaInput(file)], { encoding: 'utf8', maxBuffer: 8 << 20, timeout: 30000 });
  if (r.error || r.status !== 0 || r.stderr) throw new Error('Failed to probe local media');
  const j = JSON.parse(r.stdout); const v = (j.streams || []).find((s) => s.codec_type === 'video');
  if (!v || !(v.width > 0 && v.height > 0) || v.width * v.height > 48000000 || Math.max(v.width / v.height, v.height / v.width) > 8) throw new Error('Missing or unsupported video dimensions');
  const rate = (s) => { const [a, b] = String(s || '0/1').split('/').map(Number); return b ? a / b : 0; };
  const isStill = /\.(?:png|webp|jpe?g|gif|avif)$/i.test(file) || /^(mjpeg|png|webp|gif|av1|bmp|tiff)$/.test(v.codec_name) && (!j.format?.duration || Number(j.format.duration) < 0.05 || /image2|png_pipe|jpeg_pipe|webp_pipe/.test(j.format?.format_name || ''));
  return { width: v.width, height: v.height, codec: v.codec_name, pix_fmt: v.pix_fmt, still: isStill, duration: isStill ? null : Number(j.format?.duration || v.duration) || null,
    fps: isStill ? null : Number(rate(v.avg_frame_rate || v.r_frame_rate).toFixed(3)) || null, frames: Number(v.nb_frames) || null, bitrate: Number(j.format?.bit_rate) || null, bytes: Number(j.format?.size) || null,
    colour: [v.color_primaries, v.color_transfer, v.color_space].filter(Boolean).join('/') || null, audio: (j.streams || []).some((s) => s.codec_type === 'audio') };
}
/** The source line of a downloaded file for the kit (fx/Pictures PhotoCard, ArcRiver, FootageWindow; fx/Photo, fx/Footage). Pure. */
export const srcLine = (pub, f, media = 'image') => (media === 'video'
  ? `{ src: staticFile(${JSON.stringify(pub)}), w: ${f.width}, h: ${f.height}${f.fps ? `, fps: ${f.fps}` : ''}${f.duration ? `, dur: ${Number(f.duration.toFixed(2))}` : ''} }`
  : `{ src: staticFile(${JSON.stringify(pub)}), w: ${f.width}, h: ${f.height} }   // add focus: [x, y] (0..1) on the subject`);
/** A saved image narrower than the record promised (within the asked width) by more than 10 %: what to say, or null. Pure. */
export function shortfall(saved, promised, asked) {
  const want = promised ? Math.min(promised, asked || promised) : null;
  if (!saved || !want || saved >= want * 0.9) return null;
  return `saved ${saved} px wide, but the record promised ${want} px: the server sent a smaller rendition (use it small or behind a defocus, or choose another)`;
}
const parseTrim = (s) => { if (!s) return null; const [a, b] = String(s).split(',').map(Number); if (!(a >= 0 && a <= 3600 && b > 0 && b <= 240) || String(s).split(',').length !== 2) throw new Usage('--trim is start,seconds (e.g. 3.5,6)'); return { start: a, dur: b }; };
async function cmdGet(args, saved = []) {
  const list = splitRefs(args._.join(','));
  if (!list.length) throw new Usage('get needs a supported API ref or a quoted #n with --from');
  if (!args.to) throw new Usage('get needs --to <film>/public/assets (where the files go)');
  allow(args);
  if (list.length > 12) throw new Usage('Select at most 12 files');
  const doc = args.from ? JSON.parse(readSource(privateJson(args.from))) : null;
  const o = { kind: args.kind || doc?.kind, width: Math.round(num(args, 'width', 2400, 400, 4000)), res: Math.round(num(args, 'res', 1080, 240, 2160)), allowCredit: Boolean(args['allow-credit']) };
  const cap = num(args, 'max-mb', 150, 1, 256) * 1048576; const trim = parseTrim(args.trim);
  const to = local(args.to); const rec = recordPath(to, args.record);
  readRecord(rec);
  fs.mkdirSync(to, { recursive: true, mode: 0o700 });
  let failed = 0; let written = 0;
  fs.mkdirSync(local('out'), { recursive: true, mode: 0o700 });
  for (const { ref, hint: known } of resolveRefs(list, doc)) {
    const work = fs.mkdtempSync(path.join(local('out'), '_asset_'));
    try {
      const hint = known;
      const it = await lookup(ref, o, hint);
      if (!it || !it.image) throw new Error('no usable file on the record (removed, or no rendition)');
      const lic = licenceAllowed(it.licence, o);
      if (!lic.ok) throw new Error(`refused: ${LICENCES[it.licence]?.name || it.licence}: ${lic.why}`);
      if (it.ai) throw new Error('refused: an AI-generated clip, not real footage');
      recordEntry(it, {}); // validate required credits before download
      const stem = slug(args.name && list.length === 1 ? args.name : it.title, 6) || slug(ref.replace(':', '-'), 6);
      const part = path.join(work, 'download.part');
      const d = await download(it.image, part, cap);
      const kind = sniff(d.head);
      if (!kind) { fs.unlinkSync(part); throw new Error('the file is not an image or a video'); }
      if ((it.kind === 'video') !== (kind.media === 'video')) { fs.unlinkSync(part); throw new Error(`expected ${it.kind === 'video' ? 'a video' : 'an image'}, got ${kind.ext}`); }
      let file = path.join(work, `media.${kind.ext}`);
      fs.renameSync(part, file);
      const f = { bytes: d.bytes, sha256: d.sha256, ...(kind.media === 'image' ? (({ w, h }) => ({ width: w, height: h }))(dims(d.head)) : {}) };
      const media = probeFile(file);
      Object.assign(f, { width: media.width, height: media.height, duration: media.duration, fps: media.fps });
      if (trim && kind.media !== 'video') throw new Usage('--trim needs video');
      if (kind.media === 'video') {
        if (trim) {
          const cut = file.replace(/\.[^.]+$/, `.cut.mp4`);
          ff(['-ss', String(trim.start), '-i', file, '-t', String(trim.dur), '-an', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p',
            '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', cut], 'trim');
          fs.unlinkSync(file); file = file.replace(/\.[^.]+$/, '.mp4'); fs.renameSync(cut, file);
          const b = fs.readFileSync(localInput(file, work, cap)); const p2 = probeFile(file);
          if (!p2.duration || Math.abs(p2.duration - trim.dur) > 0.1) throw new Error('Incomplete trim');
          Object.assign(f, { bytes: b.length, sha256: crypto.createHash('sha256').update(b).digest('hex'), duration: p2?.duration ?? trim.dur, fps: p2?.fps ?? f.fps, modifications: `trimmed to ${trim.dur} s from ${trim.start} s, audio removed` });
        }
      }
      const dest = createPath(path.join(to, `${stem}${path.extname(file)}`));
      f.file = path.relative(path.dirname(rec), dest).split(path.sep).join('/');
      const entry = recordEntry(it, f);
      fs.copyFileSync(file, dest, fs.constants.COPYFILE_EXCL);
      try { writeRecord(rec, entry); }
      catch (e) { fs.unlinkSync(dest); throw e; }
      file = dest;
      saved.push(dest);
      written++;
      const small = kind.media === 'image' && f.width && f.width < 1920;
      const short = kind.media === 'image' ? shortfall(f.width, it.width, o.width) : null;
      if (short) console.error(`WARNING  ${ref}: ${short}`);
      console.log(`Saved ${path.relative(process.cwd(), file)} · ${f.width ? `${f.width}x${f.height}` : ''}${f.duration ? ` · ${f.duration.toFixed(1)} s @ ${f.fps} fps` : ''} · ${size(f.bytes)} · ${LICENCES[it.licence].name}${LICENCES[it.licence].credit ? ' (credit line in the record)' : ', verify the original terms'}`);
      console.log(`  use      ${publicPath(file) ? `staticFile(${JSON.stringify(publicPath(file))})` : path.relative(process.cwd(), file)}`);
      if (publicPath(file) && f.width) console.log(`  src      ${srcLine(publicPath(file), f, kind.media)}`);
      if (small) console.log('  note     under 1920 px wide: use it small, as a texture, or behind a defocus; never full frame sharp');
      if (kind.media === 'video' && !trim && f.duration > 12) console.log('  note     a long clip: keep only the seconds you use (--trim start,seconds) to keep the project lean');
      for (const n of it.notes || []) console.log(`  note     ${n}`);
    } catch (e) { failed++; console.error(`Could not get the selected item: ${redact(e.message)}`); }
    finally { fs.rmSync(work, {recursive: true, force: true}); }
  }
  if (written) console.log(`Licence record: ${path.relative(process.cwd(), rec)} (private; nothing here is shown on screen)`);
  return failed ? 1 : 0;
}

// ------------------------------------------------------------------------------------------------ grade
/**
 * Named looks: one grade for a whole set, so stills from different sources read as one shoot. Every look
 * normalises exposure (the 10th and 90th luma percentiles toward `lo` / `hi`, `recentre` of the way, the
 * contrast change held to x0.77-1.3) and colour strength (mean saturation to `sat`; `keep` holds the picture's
 * own, only pulling a mean above `satCap` down a little) first; `median` then puts the median luma there (night);
 * `warm` drains reds and yellows (orange skies, tan wood); then colours: `vib` < 0 is a vibrance ceiling (strong colours
 * lose more than weak ones, so a turquoise bay does not outshout the set), `mode` duotone maps luma between
 * two colours at the accent hue (shadow and highlight as OKLCH L/C), `tint` keeps `keep` of the photo's own
 * colour under a duotone wash, `split` pushes shadows a step toward the split hue (--split-hue, a cool teal-slate
 * by default and never tied to the accent: a red accent must not redden celadon shadows, and the accent stays
 * free for live data), `mono` is a neutral black and white. `device: true` marks a look for one shot, never a
 * whole film.
 */
export const LOOKS = {
  natural: { about: 'the default: each picture keeps its own colour and range; black level and contrast a quarter of the way toward the whole set (never stretched past x1.3), only the strongest colours held back a little, a faint cool shadow', lo: 0.07, hi: 0.86, recentre: 0.25, keep: true, satCap: 0.36, vib: -0.1, mode: 'split', split: 0.02, grain: 0.18 },
  matte: { about: 'editorial matte: lifted blacks, rolled highlights, colour at 55 %, shadows a step toward the split hue (cool by default)', lo: 0.12, hi: 0.84, black: 0.06, white: 0.94, sat: 0.55, vib: -0.25, mode: 'split', split: 0.05, grain: 0.25 },
  silver: { about: 'neutral black and white, a firm curve and stronger grain (archives, a quiet film, the pieces of a collage)', lo: 0.05, hi: 0.9, sat: 0, mode: 'mono', grain: 0.4 },
  night: { about: 'low key: the median luma to about 0.18 (a daylight picture reads as night, a dark one is not crushed), warm colours (orange skies, tan wood) drained, shadows a step toward the split hue (cool by default)', lo: 0.03, hi: 0.72, sat: 0.6, vib: -0.25, mode: 'split', split: 0.07, median: 0.18, warm: -0.8, grain: 0.3 },
  tint: { device: true, about: 'a device look for one shot: 30 % of the photo\'s own colour under a one-hue wash at the accent hue', lo: 0.08, hi: 0.88, sat: 0.3, mode: 'tint', keep: 0.3, shadow: [0.2, 0.06], mid: [0.55, 0.085], highlight: [0.95, 0.025], grain: 0.25 },
  duotone: { device: true, about: 'a device look for one shot: deep accent-hued shadows to a pale tinted white', lo: 0.06, hi: 0.9, sat: 0, mode: 'duotone', shadow: [0.2, 0.08], mid: [0.55, 0.075], highlight: [0.96, 0.03], grain: 0.3 },
  deep: { device: true, about: 'a device look for one shot: the photo becomes a colour field, shadows at L .14, highlights at the accent lifted to L .82', lo: 0.05, hi: 0.86, sat: 0, mode: 'duotone', shadow: [0.14, 0.05], mid: [0.46, 0.1], highlight: [0.82, 0.1], grain: 0.3 },
};
/** The picture check's thresholds (OKLCH chroma): neutral below, saturated at or above (the look audit's line). */
export const PICTURE = { neutralC: 0.03, saturatedC: 0.06, accentDeg: 20, minNeutral: 0.3, maxSatFrames: 0.35, maxAccent: 0.1, banned: 0.005, minSaturated: 0.045, lumaGap: 0.25, chromaX: 2.5 };
/**
 * The kit tests neon and purple/violet on pixels of C >= .03. Warm grounds are allowed.
 */
export function bannedRegion(L, C, h) {
  if (C < 0.03) return false;
  const yellow = h >= 96 && h < 118;
  const neon = (yellow ? L >= 0.91 && C >= 0.15 : (L >= 0.85 && C >= 0.15) || (L >= 0.8 && C >= 0.18)) || C >= 0.27;
  return neon || purple;
}
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
/**
 * Natural tones of a photograph: skin of every shade, hair, wood, sand, linen, paper (OKLCH hue 20-85, chroma
 * .015-.13, L .18-.95); light wood, straw and the highlights of grass and skin (hue 85-118, C <= .075); olive and
 * sunlit yellow-green foliage (hue 85-100, C <= .13, L <= .8); pale cool cloth, a lavender or lilac-grey shirt (hue
 * 265-310, C <= .05); and the deep blue-violet of navy cloth, denim, night shadow and a dusk sky (hue 265-310,
 * C <= .12, L <= .6). In a picture they are the world's colour, not designed colour, so the picture check never
 * counts them as a banned region. Check the original photograph for colour accuracy.
 */
export function naturalTone(L, C, h) {
  return (h >= 20 && h <= 85 && C >= 0.015 && C <= 0.13 && L >= 0.18 && L <= 0.95)
    || (h > 85 && h <= 118 && C >= 0.015 && C <= 0.075 && L >= 0.18 && L <= 0.95)
    || (h > 85 && h <= 100 && C >= 0.015 && C <= 0.13 && L >= 0.18 && L <= 0.8)
    || (h >= 265 && h <= 310 && C >= 0.015 && C <= 0.05)
    || (h >= 265 && h <= 300 && C <= 0.12 && L <= 0.45)
    || (h >= 265 && h <= 310 && C >= 0.015 && C <= 0.12 && L <= 0.6);
}
/**
 * Shares of neutral, saturated, accent-hued and banned-region pixels in an rgb24 buffer (accent = a #hex or
 * null), with the median OKLCH lightness and the mean chroma (for the set's match). Pure.
 */
export function colourShares(buf, accent = null) {
  const ah = accent ? hexToOklch(accent)[2] : null;
  let n = 0; let neutral = 0; let saturated = 0; let acc = 0; let banned = 0; let natural = 0; let csum = 0;
  const Ls = [];
  for (let i = 0; i + 2 < buf.length; i += 3) {
    const [L, C, h] = rgbToOklch(buf[i], buf[i + 1], buf[i + 2]);
    n++; csum += C; Ls.push(L);
    if (C < PICTURE.neutralC) neutral++;
    if (C >= PICTURE.saturatedC) { saturated++; if (ah !== null && hueGap(h, ah) <= PICTURE.accentDeg) acc++; }
    if (naturalTone(L, C, h)) natural++;
    else if (bannedRegion(L, C, h)) banned++;
  }
  if (!n) return { neutral: 0, saturated: 0, accent: 0, banned: 0, natural: 0, L: 0, C: 0 };
  Ls.sort((a, b) => a - b);
  return { neutral: neutral / n, saturated: saturated / n, accent: acc / n, banned: banned / n, natural: natural / n, L: Ls[n >> 1], C: csum / n };
}
/**
 * The verdict on a graded set from per-frame shares ([{ neutral, saturated, accent }], every still once, every
 * clip three times): mean neutral share against the floor, the share of frames more than half saturated and
 * the mean accent share against their ceilings. The neutral floor and disallowed colour regions fail. Pure.
 */
export function pictureVerdict(frames, o = {}) {
  const P = { ...PICTURE, ...o };
  const m = (k) => (frames.length ? frames.reduce((s, f) => s + (f[k] ?? 0), 0) / frames.length : 0);
  const neutral = m('neutral'); const accent = m('accent'); const saturated = m('saturated');
  const satFrames = frames.length ? frames.filter((f) => f.saturated > 0.5).length / frames.length : 0;
  const bannedFrames = frames.filter((f) => (f.banned ?? 0) >= P.banned);
  const bannedOk = P.allowBanned || !bannedFrames.length;
  const notes = [];
  if (neutral < P.minNeutral) notes.push(`neutral ${Math.round(neutral * 100)} % is under the ${Math.round(P.minNeutral * 100)} % floor: the set reads as one colour wash and the accent will not read on live data; grade matte (colour at 55 %) or silver, or --chroma 0.7; keep tint, duotone and deep for one shot`);
  if (bannedFrames.length) notes.push(`${bannedFrames.length} frame(s) show a banned colour region (purple/violet or neon) on ${Math.round(Math.max(...bannedFrames.map((f) => f.banned)) * 1000) / 10} % of the frame at most (the film's banned-hue test fails at ${P.banned * 100} %)${bannedFrames[0].file ? `: ${[...new Set(bannedFrames.map((f) => f.file))].slice(0, 4).join(', ')}` : ''}: crop it out, grade night or silver, or pick another picture${P.allowBanned ? ' (passed: --brand-supplied)' : '; the brand\'s own colour? --brand-supplied, and declare it in the tokens'}`);
  if (satFrames > P.maxSatFrames) notes.push(`${Math.round(satFrames * 100)} % of frames are more than half saturated (ceiling ${Math.round(P.maxSatFrames * 100)} %): --chroma 0.8, matte, or pictures with grey, white or dark in them`);
  if (frames.length && saturated < P.minSaturated) notes.push(`saturated pixels ${Math.round(saturated * 1000) / 10} % of the set, under the film's saturated floor (${P.minSaturated * 100} %): the pictures read grey; grade natural (it keeps their colour), raise --chroma, or let the accent and a support hue carry larger masses`);
  if (accent > P.maxAccent) notes.push(`the pictures themselves carry the accent's hue on ${Math.round(accent * 100)} % of their pixels (ceiling ${Math.round(P.maxAccent * 100)} %): the accent will not stand out on them; --chroma 0.8, matte, or move the accent's hue away from the pictures'`);
  return { neutral, satFrames, accent, saturated, banned: bannedFrames.length, ok: neutral >= P.minNeutral && bannedOk, notes };
}

/**
 * Pictures that do not read as one shoot: per file the median OKLCH lightness and the mean chroma (of its
 * frames) against the set's medians; a file more than `lumaGap` lighter or darker, or with more than `chromaX`
 * times (or under 1 / chromaX of) the set's colour strength, is an outlier. o.arc: the set tells a day (morning to
 * night, a light that changes on purpose): lightness is the story, not a mismatch, so each file's colour strength
 * is held against the files of its own light (within `lumaGap` of its L, 3 or more of them) and lightness is not
 * judged. rows = [{ file, L, C }]. Pure.
 */
export function setOutliers(rows, o = {}) {
  const P = { ...PICTURE, ...o };
  if (rows.length < 3) return [];
  const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
  const mL = med(rows.map((r) => r.L)); const mC = med(rows.map((r) => r.C));
  const out = [];
  for (const r of rows) {
    const why = [];
    const peers = P.arc ? rows.filter((q) => Math.abs(q.L - r.L) <= P.lumaGap) : rows;
    if (P.arc && peers.length < 3) continue;
    const pC = P.arc ? med(peers.map((q) => q.C)) : mC;
    if (!P.arc && Math.abs(r.L - mL) > P.lumaGap) why.push(`${r.L > mL ? 'lighter' : 'darker'} (median L ${r.L.toFixed(2)} vs ${mL.toFixed(2)})`);
    if (pC > 0.02 && (r.C > pC * P.chromaX || r.C < pC / P.chromaX)) why.push(`${r.C > pC ? 'more' : 'less'} colour (C ${r.C.toFixed(3)} vs ${pC.toFixed(3)}${P.arc ? ' in its light' : ''})`);
    if (why.length) out.push({ file: r.file, why: why.join(', ') });
  }
  return out;
}

/**
 * Readable text or a logo in the pictures (someone else's brand on a bus, a shop sign): text-like lines that
 * stay put. Given caller-supplied detections for each frame; a clip's line counts when it sits in the
 * same place (box overlap >= 0.5) in at least two of its frames, a still's when two or more lines share a
 * baseline band or one line is at least 4 x as wide as tall. regions = [[x, y, w, h], ...] per frame. Pure.
 */
export function steadyText(framesRegions) {
  const iou = (a, b) => {
    const x = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])); const y = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
    const i = x * y; return i / (a[2] * a[3] + b[2] * b[3] - i || 1);
  };
  if (framesRegions.length >= 2) {
    const hits = [];
    framesRegions.forEach((rs, i) => rs.forEach((a) => { if (framesRegions.some((other, j) => j !== i && other.some((b) => iou(a, b) >= 0.5))) hits.push(a); }));
    return hits;
  }
  const rs = framesRegions[0] || [];
  return rs.filter((a) => a[2] >= 4 * a[3] || rs.some((b) => b !== a && Math.abs(a[3] - b[3]) <= 0.25 * a[3] && Math.abs(a[1] + a[3] - (b[1] + b[3])) <= 0.5 * a[3]));
}
/** The crop of a w x h source at `aspect` (w/h), `zoom` x tighter, centred on focus (fx, fy in 0..1) and clamped inside. */
export function focusCrop(w, h, aspect, fx = 0.5, fy = 0.5, zoom = 1) {
  let cw = w; let ch = Math.round(w / aspect);
  if (ch > h) { ch = h; cw = Math.round(h * aspect); }
  cw = Math.round(cw / Math.max(1, zoom)); ch = Math.round(ch / Math.max(1, zoom));
  cw -= cw % 2; ch -= ch % 2;
  const x = Math.round(Math.min(Math.max(fx * w - cw / 2, 0), w - cw)); const y = Math.round(Math.min(Math.max(fy * h - ch / 2, 0), h - ch));
  return { x, y, w: cw, h: ch };
}
const f3 = (v) => Number(v).toFixed(3).replace(/\.?0+$/, '') || '0';
/** The most any look stretches or flattens a picture's range (x1.3 either way). */
export const STRETCH = 1.3;
/**
 * Where the 10th / 90th luma percentiles go: toward the look's, the slope held to 1/1.3-1.3, re-centred
 * `recentre` of the way to the look's middle (house 0.75; natural 0.25, so a bright still stays bright and a
 * night one stays dark).
 */
export function exposureMap(stats, L) {
  const p10 = stats ? Math.min(0.45, Math.max(0.01, stats.lo)) : 0.1;
  const p90 = stats ? Math.min(0.99, Math.max(p10 + 0.15, stats.hi)) : 0.9;
  const slope = Math.min(STRETCH, Math.max(1 / STRETCH, (L.hi - L.lo) / (p90 - p10)));
  const midIn = (p10 + p90) / 2;
  const mid = midIn + (((L.lo + L.hi) / 2) - midIn) * (L.recentre ?? 0.75);
  const lo = Math.max(0.005, mid - (slope * (p90 - p10)) / 2);
  const hi = Math.min(0.995, mid + (slope * (p90 - p10)) / 2);
  return { p10, p90, lo, hi, slope, black: L.black ?? 0, white: L.white ?? 1 };
}
/** The saturation factor that brings a source's colour strength to the look's (after the contrast change). */
export function satFactor(stats, target, slope = 1) {
  if (!stats?.sat) return target;
  return Math.min(1.25, Math.max(0.25, (0.16 * target) / (Math.max(0.02, stats.sat) * slope)));
}
/** natural's colour: the picture's own, a mean saturation above `cap` pulled down a little (never under x0.8). */
export function keepFactor(stats, cap = 0.36) {
  if (!stats?.sat || stats.sat <= cap) return 1;
  return Math.max(0.8, cap / stats.sat);
}
/** The gamma exponent that puts a median luma `m` (after the exposure map) at `target`, held to 0.7-2.8. */
export function medianGamma(m, target = 0.18) {
  const x = Math.min(0.98, Math.max(0.02, m));
  return Math.min(2.8, Math.max(0.7, Math.log(target) / Math.log(x)));
}
/** Curves points for a duotone: luma 0..1 mapped through OKLab from the shadow to the highlight colour (5 knots). */
export function duotoneCurves(hue, shadow, highlight, mid = null) {
  const A = oklchToRgb(shadow[0], shadow[1], hue); const B = oklchToRgb(highlight[0], highlight[1], hue);
  const la = rgbToOklab(...A.map((v) => v * 255)); const lb = rgbToOklab(...B.map((v) => v * 255));
  // with a mid colour the ramp bends through it at t = 0.5 (the mid-tones keep colour mass instead of greying out)
  const lm = mid ? rgbToOklab(...oklchToRgb(mid[0], mid[1], hue).map((v) => v * 255)) : la.map((v, i) => (v + lb[i]) / 2);
  const at = (t) => (t <= 0.5 ? la.map((v, i) => v + (lm[i] - v) * (t / 0.5)) : lm.map((v, i) => v + (lb[i] - v) * ((t - 0.5) / 0.5)));
  const knots = [0, 0.25, 0.5, 0.75, 1].map((t) => ({ t, rgb: oklabToRgb(...at(t)).map((v) => Math.min(1, Math.max(0, v))) }));
  const ch = (i) => knots.map((k) => `${f3(k.t)}/${f3(k.rgb[i])}`).join(' ');
  return { r: ch(0), g: ch(1), b: ch(2), shadowHex: rgbHex(A), highlightHex: rgbHex(B) };
}
/** The split-tone hue when none is asked for: the hue of #2f7d8c (OKLCH ~213, a cool teal-slate). */
export const SPLIT_HUE = 213;
/** A --split-hue value (degrees 0-360 or a #rrggbb colour) to degrees. */
export function hueOf(v) {
  const s = String(v ?? '').trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return hexToOklch(s)[2];
  const n = Number(s);
  if (s !== '' && Number.isFinite(n) && n >= 0 && n <= 360) return n;
  throw new Usage('--split-hue is a hue in degrees (0-360, OKLCH) or a #rrggbb colour');
}
/**
 * The ffmpeg filter chain of one file for a look. stats = { lo, hi, sat, med } of the source (luma percentiles,
 * mean saturation and median luma, 0..1) or null; crop = focusCrop() or null; width = output width; accent =
 * the wash hue of the device looks; splitHue = the shadow hue of the split looks (degrees, SPLIT_HUE when null);
 * strength = how far toward the look (0 = the picture as it is, 1 = the look, up to 1.5); colour = a saturation
 * multiplier after it (--chroma); hueSat = ffmpeg has the huesaturation filter (night's warm drain). Pure (tested).
 */
export function gradeFilter(lookName, { accent = '#2f7d8c', splitHue = null, stats = null, crop = null, width = 2400, grain, video = false, speed = 1, colour = 1, strength = 1, hueSat = true } = {}) {
  const L = LOOKS[lookName];
  if (!Object.hasOwn(LOOKS, lookName)) throw new Usage(`unknown look ${lookName}: ${Object.keys(LOOKS).join(', ')}`);
  const hue = hexToOklch(accent)[2];
  const f = [];
  if (crop) f.push(`crop=${crop.w}:${crop.h}:${crop.x}:${crop.y}`);
  f.push(`scale=${width}:-2:flags=lanczos`);
  if (speed !== 1) f.push(`setpts=PTS/${f3(speed)}`);
  f.push('format=gbrp');
  // how far toward the look: every move below is a blend from the picture (s = 0) to the look (s = 1)
  const s = Math.min(1.5, Math.max(0, strength));
  const toward = (from, to) => from + (to - from) * s;
  const c01 = (v) => Math.min(1, Math.max(0, v));
  // exposure: the source's 10th / 90th luma percentiles toward the look's, the contrast change held to
  // x1/1.3-1.3; the ends continue the same line (no spline overshoot that crushes a bright still)
  const ex = exposureMap(stats, L);
  const lo = c01(toward(ex.p10, ex.lo)); const hi = c01(toward(ex.p90, ex.hi));
  const k1 = (hi - lo) / (ex.p90 - ex.p10);
  const y0 = Math.max(toward(0, ex.black), lo - k1 * ex.p10); const y1 = Math.min(toward(1, ex.white), hi + k1 * (1 - ex.p90));
  const ident = Math.abs(lo - ex.p10) < 1e-4 && Math.abs(hi - ex.p90) < 1e-4 && y0 < 1e-4 && y1 > 1 - 1e-4;
  if (!ident) f.push(`curves=all='0/${f3(y0)} ${f3(ex.p10)}/${f3(lo)} ${f3(ex.p90)}/${f3(hi)} 1/${f3(y1)}'`);
  // night: the median to `median` (a monotonic curve moves the median exactly), held to gamma 0.7-2.8
  if (L.median) {
    const m = stats?.med ?? (stats ? (ex.p10 + ex.p90) / 2 : 0.45);
    const g = toward(1, medianGamma(lo + k1 * (m - ex.p10), L.median));
    if (Math.abs(g - 1) > 1e-3) f.push(`eq=gamma=${f3(1 / g)}`);
  }
  if (L.gamma) f.push(`eq=gamma=${f3(toward(1, L.gamma))}`);
  if (L.mode === 'duotone' || L.mode === 'mono' || L.mode === 'tint') {
    const luma = 'colorchannelmixer=rr=.2126:rg=.7152:rb=.0722:gr=.2126:gg=.7152:gb=.0722:br=.2126:bg=.7152:bb=.0722';
    const amount = Math.min(1, s);
    if (L.mode === 'mono') f.push(amount >= 1 ? luma : `eq=saturation=${f3(1 - amount)}`);
    else {
      const d = duotoneCurves(hue, L.shadow, L.highlight, L.mid);
      const tone = `${luma},curves=r='${d.r}':g='${d.g}':b='${d.b}'`; // blend: the first input (the photo) on top
      const keep = L.mode === 'duotone' ? 1 - amount : 1 - (1 - L.keep) * amount;
      const sat = toward(1, satFactor(stats, 1, ex.slope)) * colour;
      if (keep <= 1e-6) f.push(tone);
      else f.push(`split[a][b];[b]${tone}[t];[a]eq=saturation=${f3(sat)}[k];[k][t]blend=all_mode=normal:all_opacity=${f3(keep)}`);
    }
  } else {
    const look = L.keep ? keepFactor(stats, L.satCap) : satFactor(stats, L.sat, ex.slope);
    const sat = Math.max(0, toward(1, look)) * colour;
    if (Math.abs(sat - 1) > 1e-3) f.push(`eq=saturation=${f3(sat)}`);
    if (L.vib && s > 0) f.push(`vibrance=intensity=${f3(L.vib * s)}`);
    if (L.warm && s > 0) f.push(hueSat ? `huesaturation=saturation=${f3(Math.max(-1, L.warm * s))}:colors=r+y` : `eq=saturation=${f3(1 + L.warm * 0.4 * Math.min(1, s))}`);
    const split = L.split * s;
    if (split > 0) {
      const [r, g, b] = oklchToRgb(0.5, 0.12, splitHue ?? SPLIT_HUE).map((v) => v - 0.5);
      const k = split / Math.max(0.001, Math.max(Math.abs(r), Math.abs(g), Math.abs(b)));
      f.push(`colorbalance=rs=${f3(r * k)}:gs=${f3(g * k)}:bs=${f3(b * k)}:rm=${f3(r * k * 0.3)}:gm=${f3(g * k * 0.3)}:bm=${f3(b * k * 0.3)}`);
    }
  }
  const gr = (grain ?? L.grain) * Math.min(1, s);
  if (gr > 0) f.push(`noise=alls=${Math.round(gr * 20)}:allf=${video ? 't+u' : 'u'}`);
  f.push(video ? 'format=yuv420p' : 'format=rgb24');
  return f.join(',');
}
/**
 * The encoder arguments of a graded clip. scrub: every frame a key frame and no reordered frames, for a clip whose
 * time the film drives (a clock, a ping-pong, a ramp): a renderer then lands on any frame exactly. Pure.
 */
export const videoEncode = ({ scrub = false } = {}) => ['-c:v', 'libx264', '-crf', scrub ? '18' : '17', '-preset', 'medium', ...(scrub ? ['-g', '1', '-bf', '0'] : [])];
/** Luma percentiles and saturation of a file (ffmpeg signalstats on a small copy): { lo, hi, avg, sat } in 0..1. */
export function measure(file) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'info', '-nostdin', '-xerror', ...mediaInput(file), '-vf', 'scale=320:-2,format=yuv444p,signalstats,metadata=mode=print', '-frames:v', '1', '-f', 'null', '-'], { timeout: 30000, encoding: 'utf8' });
  const g = (k) => Number((`${r.stderr}${r.stdout}`.match(new RegExp(`lavfi\\.signalstats\\.${k}=([\\d.]+)`)) || [])[1]);
  if (r.error || r.status !== 0 || ['YLOW','YHIGH','YAVG','SATAVG'].some((k) => !Number.isFinite(g(k)))) throw new Error('Cannot measure source colours');
  const grid = frameGrid(file);
  const ys = [];
  for (let i = 0; i + 2 < grid.length; i += 3) ys.push((0.2126 * grid[i] + 0.7152 * grid[i + 1] + 0.0722 * grid[i + 2]) / 255);
  ys.sort((a, b) => a - b);
  return { lo: g('YLOW') / 255, hi: g('YHIGH') / 255, avg: g('YAVG') / 255, sat: g('SATAVG') / 181, med: ys.length ? ys[ys.length >> 1] : g('YAVG') / 255 };
}
let HUESAT = null;
/** ffmpeg has the huesaturation filter (5.1+): night drains warm colours with it, else with a plain desaturation. */
export function hasHueSat() { if (HUESAT === null) HUESAT = /\bhuesaturation\b/.test(spawnSync('ffmpeg', ['-hide_banner', '-filters'], { encoding: 'utf8', timeout: 5000 }).stdout || ''); return HUESAT; }
function checkFocus(value, x, y) {
  if ((value && !/^[\d.]+,[\d.]+$/.test(value)) || ![x, y].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)) throw new Usage('--focus needs x,y in 0..1');
}
async function cmdGrade(args) {
  if (!ffmpegOk()) throw new Error('grade needs ffmpeg and ffprobe on the PATH');
  const files = listLocal(args._).filter((f) => !/\.(json|txt|md)$/i.test(f));
  if (!files.length) throw new Usage('grade needs image or video files (or folders)');
  const look = args.look || 'natural';
  if (!Object.hasOwn(LOOKS, look)) throw new Usage(`unknown look ${look}: ${Object.keys(LOOKS).join(', ')} (node scripts/assets.mjs looks)`);
  const accent = args.accent || '#2f7d8c';
  if (!/^#[0-9a-f]{6}$/i.test(accent)) throw new Usage('--accent is a #rrggbb colour (the film\'s accent from brand/tokens.ts)');
  const width = Math.round(num(args, 'width', 2400, 320, 3840)); const grain = args.grain !== undefined ? num(args, 'grain', 0.3, 0, 1) : undefined;
  const aspect = !args.aspect || args.aspect === 'none' ? (args.aspect === 'none' ? null : 16 / 9) : (() => { const [a, b] = String(args.aspect).split(/[:/x]/).map(Number); if (!(a > 0 && b > 0)) throw new Usage('--aspect is w:h (16:9) or none'); return a / b; })();
  const [fx, fy] = args.focus ? String(args.focus).split(',').map(Number) : [0.5, 0.5];
  const trim = parseTrim(args.trim); const speed = num(args, 'speed', 1, 0.1, 8); const strength = num(args, 'strength', 1, 0, 1.5); const colour = num(args, 'chroma', 1, 0.2, 1.5);
  const hueSat = hasHueSat();
  if (LOOKS[look].warm && !hueSat) console.log(`${look}: this ffmpeg has no huesaturation filter (5.1+): warm colours are drained with a plain desaturation instead.`);
  const splitHue = args['split-hue'] !== undefined ? hueOf(args['split-hue']) : null;
  if (LOOKS[look].device) console.log(`${look} is a device look: grade the one shot that uses it this way and the rest of the film natural (or matte, silver).`);
  const graded = [];
  const outDir = local(args.out || path.join(path.dirname(files[0]), 'graded'));
  if (args.suffix && !/^[a-zA-Z0-9_-]{1,60}$/.test(args.suffix)) throw new Usage('Choose a simple suffix');
  if (aspect !== null && !(aspect >= 0.125 && aspect <= 8)) throw new Usage('Aspect outside 1:8 to 8:1');
  checkFocus(args.focus, fx, fy);
  for (const file of files) {
    const p = probeFile(file);
    const video = !p.still;
    const stats = measure(file);
    const crop = aspect ? focusCrop(p.width, p.height, aspect, fx, fy) : null;
    const w = Math.min(width, crop ? crop.w : p.width) - (Math.min(width, crop ? crop.w : p.width) % 2);
    const vf = gradeFilter(look, { accent, splitHue, stats, crop, width: w, grain, video, speed, colour, strength, hueSat });
    const out = path.join(outDir, `${path.basename(file).replace(/\.[^.]+$/, '')}.${args.suffix || look}.${video ? 'mp4' : 'jpg'}`);
    const argv = video
      ? [...(trim ? ['-ss', String(trim.start)] : []), '-i', file, ...(trim ? ['-t', String(trim.dur / speed)] : []), '-an', '-filter_complex', `[0:v]${vf}[v]`, '-map', '[v]', ...videoEncode({ scrub: Boolean(args.scrub) }),
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out]
      : ['-i', file, '-filter_complex', `[0:v]${vf}[v]`, '-map', '[v]', '-frames:v', '1', '-q:v', '2', out];
    if (args['dry-run']) { console.log(JSON.stringify(['ffmpeg', ...renderArgs(argv)])); continue; }
    ff(argv, `grade ${path.basename(file)}`);
    graded.push({ file: out, video });
    console.log(`Graded ${path.relative(process.cwd(), out)} · ${look}${crop ? ` · crop ${crop.w}x${crop.h} at ${crop.x},${crop.y}` : ''} · source luma ${stats ? `${stats.lo.toFixed(2)}-${stats.hi.toFixed(2)}` : '?'}`);
  }
  if (args['dry-run'] || !graded.length) return 0;
  console.log(`Check the set as one shoot: node scripts/assets.mjs sheet ${path.relative(process.cwd(), outDir) || outDir}`);
  if (args['no-check']) return 0;
  return pictureCheck(graded, args.accent ? accent : null, { allowBanned: Boolean(args['brand-supplied']), arc: Boolean(args.arc) });
}
/** Pixels of one frame (a still, or a clip at t seconds) as a small rgb24 grid at 16:9. */
export function frameGrid(file, t = null, w = 96, h = 54) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-xerror', '-loglevel', 'error', ...(t !== null ? ['-ss', String(t)] : []), ...mediaInput(file), '-vf', `scale=${w}:${h}:flags=area`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 20, timeout: 30000 });
  if (r.error || r.status !== 0 || r.stdout.length !== 3*w*h) throw new Error('Missing or incomplete frame');
  return r.stdout;
}
/**
 * Measures a set (every still once, every clip at three times) and prints the verdict: 3 when the set is a
 * colour wash or shows a banned colour region (o.allowBanned: the banned colour is the brand's own). Notes: the
 * saturated floor, frames over half saturated, the accent's hue in the pictures, pictures that do not match the
 * set. Text and logo clearance requires review by eye.
 */
export function pictureCheck(graded, accent = null, o = {}) {
  const frames = []; const perFile = [];
  console.log(`\nPicture check (OKLCH: neutral C < ${PICTURE.neutralC}, saturated C >= ${PICTURE.saturatedC}, banned regions on C >= .03${accent ? `, accent within ${PICTURE.accentDeg} deg of ${accent}` : ''}):`);
  for (const g of graded) {
    const times = g.video ? scanTimes(probeFile(g.file)?.duration || 1, 3) : [null];
    const rows = times.map((t) => ({ ...colourShares(frameGrid(g.file, t), accent), file: path.basename(g.file) }));
    frames.push(...rows);
    const mean = (k) => rows.reduce((a, r) => a + r[k], 0) / rows.length;
    perFile.push({ file: path.basename(g.file), L: mean('L'), C: mean('C') });
    const m = (k) => String(Math.round(mean(k) * 100)).padStart(3);
    const ban = Math.max(...rows.map((r) => r.banned));
    console.log(`  ${path.basename(g.file).padEnd(46)} neutral ${m('neutral')} %  saturated ${m('saturated')} %${accent ? `  accent ${m('accent')} %` : ''}${ban >= PICTURE.banned ? `  BANNED ${(ban * 100).toFixed(1)} %` : ''}`);
  }
  const v = pictureVerdict(frames, { allowBanned: Boolean(o.allowBanned) });
  for (const x of setOutliers(perFile, { arc: Boolean(o.arc) })) v.notes.push(`${x.file} does not read as the same shoot${o.arc ? ' as the pictures of its light' : ''}: ${x.why}; regrade it on its own (--strength, --chroma) or replace it${o.arc ? '' : ' (a set that tells a day, morning to night, on purpose: --arc)'}`);
  if (o.text !== false) v.notes.push('Review the sheets for readable text, watermarks and logos manually.');
  const pc = (x) => Math.round(x * 100);
  console.log(`Set: neutral ${pc(v.neutral)} % (floor ${pc(PICTURE.minNeutral)} %), saturated ${(v.saturated * 100).toFixed(1)} % (film floor ${PICTURE.minSaturated * 100} %), frames over half saturated ${pc(v.satFrames)} % (ceiling ${pc(PICTURE.maxSatFrames)} %)${accent ? `, accent ${pc(v.accent)} % (ceiling ${pc(PICTURE.maxAccent)} %)` : ''}, banned-colour frames ${v.banned}: ${v.ok ? (v.notes.length ? 'passes, with notes' : 'passes') : 'FAILS'}`);
  for (const n of v.notes) console.log(`  - ${n}`);
  return v.ok ? 0 : 3;
}

// ------------------------------------------------------------------------------------------------ recipes
/**
 * Footage recipes (scripts/footage-recipes.json): the inputs a launch film most often has to show, because the first
 * picture beat shows the product's core transformation literally, input -> output. Each input carries the shot that
 * shows it (a person speaking into a phone, hands typing on a laptop, a parcel set down at a door), how to frame it,
 * which screen takes the product's UI as a plate built in code, the searches that find it (footage first) and the
 * clips and photos already looked at and kept for it. `recipe <input>` finds the closest input in your words and
 * saves historical page references. Check each manually. --run uses a selected API source only.
 */
export const RECIPES_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'footage-recipes.json');
export function loadRecipes(file = RECIPES_FILE) {
  let j;
  try { j = JSON.parse(readSource(file, path.dirname(RECIPES_FILE))); } catch (e) { throw new Error(`could not read the recipes (${path.basename(file)}): ${e.message}`); }
  if (!Array.isArray(j?.inputs)) throw new Error(`${path.basename(file)} has no inputs list`);
  return j;
}
const RECIPE_SKIP = new Set([...QWORDS_SKIP, 'app', 'apps', 'tool', 'tools', 'product', 'products', 'launch', 'film', 'video', 'my', 'our', 'your', 'new', 'that',
  'who', 'someone', 'into', 'something', 'is', 'it', 'its', 'their', 'user', 'users', 'shot']);
/** A word's stem, to match an input in the user's own words: lower case; a plural, then -ing or -ed, then a final e, dropped. Pure. */
export const recipeStem = (w) => {
  let s = String(w).toLowerCase();
  if (s.length > 4 && s.endsWith('ies')) s = `${s.slice(0, -3)}y`;
  else if (s.length > 4 && /(ss|sh|ch|x|z)es$/.test(s)) s = s.slice(0, -2);
  else if (s.length > 3 && s.endsWith('s') && !/(ss|us|is)$/.test(s)) s = s.slice(0, -1);
  if (s.length > 5 && s.endsWith('ing')) s = s.slice(0, -3);
  else if (s.length > 4 && s.endsWith('ed')) s = s.slice(0, -2);
  if (s.length > 3 && /([bdgmnprt])\1$/.test(s)) s = s.slice(0, -1); // runn -> run, shopp -> shop
  if (s.length > 3 && s.endsWith('e')) s = s.slice(0, -1); // hike / hik(ing), type / typ(ing)
  return s;
};
const recipeStems = (t) => String(t).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w && !RECIPE_SKIP.has(w)).map(recipeStem);
const stemHit = (a, b) => {
  if (a === b) return true;
  if (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a))) return true;
  let k = 0; while (k < a.length && a[k] === b[k]) k++;
  return k >= 7; // transcrib(e) ~ transcription
};
/**
 * The recipes for an input in the user's words, best first: [{ recipe, score }]. An id or label typed exactly wins;
 * otherwise each of the words found in a recipe's id or label counts 4, in its aliases 3, in its apps (the products
 * that show this input) 2. Pure.
 */
export function matchRecipes(input, inputs) {
  const s = String(input || '').trim().toLowerCase();
  const exact = inputs.find((r) => r.id === s || String(r.label || '').toLowerCase() === s);
  if (exact) return [{ recipe: exact, score: 99 }];
  const want = [...new Set(recipeStems(s))];
  if (!want.length) return [];
  return inputs.map((r, k) => {
    const main = recipeStems([String(r.id).replace(/-/g, ' '), r.label].join(' '));
    const alias = recipeStems((r.aliases || []).join(' '));
    const apps = recipeStems((r.apps || []).join(' '));
    let score = 0;
    for (const w of want) { const hit = (l) => l.some((m) => stemHit(w, m)); score += hit(main) ? 4 : hit(alias) ? 3 : hit(apps) ? 2 : 0; }
    return { recipe: r, score, k };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.k - b.k).map(({ recipe, score }) => ({ recipe, score }));
}
/** An offline suggestion in the search result format. Clear manually. Pure. */
export function pickItem(p, r = null) {
  const src = String(p.ref).split(':')[0];
  return item(src, String(p.ref).slice(src.length + 1), {
    kind: p.kind || 'photo', title: p.title || '', author: p.author || '', page: p.page || null, thumb: p.thumb || null, image: p.image || null,
    preview: p.preview || null, width: p.w || null, height: p.h || null, duration: p.dur || null, licence: p.licence || 'unknown', shows: p.shows || '',
    screen: p.screen || null, recipe: r?.id || null, verified: false,
  });
}
async function cmdRecipe(args) {
  const doc = loadRecipes();
  const input = args._.join(' ').trim();
  const rel = (f) => path.relative(process.cwd(), f) || f;
  if (!input) {
    console.log(`RECIPES · ${doc.inputs.length} inputs a launch film shows (scripts/footage-recipes.json, picks checked ${doc.checked || '?'})`);
    for (const r of doc.inputs) {
      const v = (r.picks || []).filter((p) => p.kind === 'video').length; const ph = (r.picks || []).length - v;
      console.log(`  ${String(r.id).padEnd(18)} ${short(r.label, 44).padEnd(45)} ${v + ph ? `${v} clip${v === 1 ? '' : 's'}, ${ph} photo${ph === 1 ? '' : 's'}` : 'query suggestions only'}`);
    }
    console.log('\nnode scripts/assets.mjs recipe "<the input your product takes, in your words>"   e.g. recipe "voice memo app", recipe "receipt scanner"');
    return 0;
  }
  if (args.verify) throw new Usage('Verify each historical item on its source page manually');
  const ranked = matchRecipes(input, doc.inputs);
  if (!ranked.length) {
    console.error(`No recipe matches "${input}". The inputs: ${doc.inputs.map((r) => r.id).join(', ')}.`);
    console.error('Name the person, the action and the device yourself: choose a cleared local clip');
    return 1;
  }
  const r = ranked[0].recipe;
  if (args.json) { if (args.run) throw new Usage('Omit --json for --run'); console.log(JSON.stringify({ ...r, verified: false, restrictions: doc.licences }, null, 1)); return 0; }

  const kind = args.kind ? String(args.kind).toLowerCase() : null;
  if (kind && !['video', 'photo'].includes(kind)) throw new Usage('recipe --kind is video or photo');
  const out = resultFile(args.out || path.join('out', 'assets', `recipe-${r.id}.json`));
  const picks = (r.picks || []).filter((p) => !kind || p.kind === kind).map((p) => pickItem(p, r));
  const lines = (r.queries || []).filter((l) => !kind || (l.kind || 'video') === kind);
  const found = []; const ran = [];
  const run = Boolean(args.run);
  if (run) {
    allow(args);
    const queries = new Set();
    for (const l of lines) {
      if (queries.has(l.q) || !allow(args).some((s) => SOURCES[s].kinds.includes(l.kind || 'video'))) continue;
      queries.add(l.q);
      const qa = { ...args, _: [], kind: l.kind || 'video', source: args.source, limit: String(args.limit || 6), ...(l.people ? { people: true } : {}),
        ...(l.orientation ? { orientation: l.orientation } : {}), ...(args['min-width'] ? { 'min-width': args['min-width'] } : {}) };
      const o = searchOptions(qa);
      const g = await gatherSearch(l.q, o, out);
      const got = interleave(g.groups, o.limit).map(({ n, ...it }) => it);
      found.push(got);
      const errs = Object.entries(g.report).filter(([, x]) => x.error).map(([s, x]) => `${SOURCES[s].name}: ${x.error}`);
      ran.push(`  "${l.q}" · ${o.kind} · ${o.sources.map((s) => SOURCES[s].name).join(', ')}: ${got.length} kept of ${Object.values(g.report).reduce((a, x) => a + x.found, 0)}${errs.length ? ` (${errs.join('; ')})` : ''}`);
    }
  }
  const seen = new Set(picks.map((it) => it.ref));
  const fresh = interleave(found, 99).map(({ n, ...it }) => it).filter((it) => !seen.has(it.ref) && seen.add(it.ref));
  const items = (run ? fresh : picks).map((it, k) => ({ n: k + 1, ...it }));
  const res = { query: `recipe ${r.id}`, recipe: r.id, kind: kind || 'mixed', created: new Date().toISOString(), options: { run, limit: Number(args.limit || 6) }, items };
  fs.writeFileSync(out, JSON.stringify(res, null, 1), exclusive);
  console.log(`RECIPE · ${r.id} · ${r.label}`);
  if (r.apps?.length) console.log(`  for      ${r.apps.join(', ')}`);
  console.log(`  shows    ${r.action}`);
  for (const [k, f] of (r.framing || []).entries()) console.log(`  ${k ? '        ' : 'frame   '} ${f}`);
  if (r.screen) console.log(`  screen   ${r.screen}`);
  const close = ranked.slice(1, 4).filter((x) => x.score >= ranked[0].score - 1 && ranked[0].score < 99).map((x) => x.recipe.id);
  if (close.length) console.log(`  (also close: ${close.join(', ')}: recipe <id>)`);
  console.log('');
  if (run && !ran.length) console.log('No approved source supports this kind.');
  if (ran.length) { console.log('Searched again:'); for (const x of ran) console.log(x); console.log(''); }
  console.log(run ? 'API results. Review original items before use.' : 'Historical suggestions only. Check terms, permission and credit on each source page.');
  printItems(items);
  if (!run) for (const l of lines) console.log(`  ${l.kind || 'video'} search idea: ${l.q}`);
  console.log(`Saved ${rel(out)}`);
  if (run && !items.length) return 1;
  return 0;
}

// ------------------------------------------------------------------------------------------------ check, probe, looks, licences
function cmdCheck(args) {
  if (args.accent && !/^#[0-9a-f]{6}$/i.test(args.accent)) throw new Usage('--accent is a #rrggbb colour');
  const files = listLocal(args._).filter((f) => !/\.(json|txt|md)$/i.test(f));
  if (!files.length) throw new Usage('check needs graded image or video files (or folders)');
  if (!ffmpegOk()) throw new Error('check needs ffmpeg and ffprobe on the PATH');
  const graded = files.map((f) => ({ file: f, video: /\.(mp4|webm|mov)$/i.test(f) }));
  return pictureCheck(graded, args.accent || null, { allowBanned: Boolean(args['brand-supplied']), text: !args['no-text'], arc: Boolean(args.arc) });
}
function cmdProbe(args) {
  const files = listLocal(args._); if (!files.length) throw new Usage('probe needs files');
  const all = files.map((f) => ({ file: f, ...(probeFile(f) || { error: 'not readable by ffprobe' }) }));
  if (args.json) { console.log(JSON.stringify(all, null, 1)); return 0; }
  for (const p of all) {
    if (p.error) { console.log(`${p.file}: ${p.error}`); continue; }
    console.log(`${p.file}: ${p.width}x${p.height} ${p.codec}${p.still ? ' still' : ` · ${p.duration?.toFixed(2)} s · ${p.fps} fps${p.frames ? ` · ${p.frames} frames` : ''}${p.audio ? ' · has audio' : ''}`}${p.colour ? ` · ${p.colour}` : ''}${p.bytes ? ` · ${size(p.bytes)}` : ''}`);
  }
  return 0;
}
function cmdLooks() {
  for (const [k, L] of Object.entries(LOOKS)) console.log(`${k.padEnd(9)} ${L.about}`);
  console.log('\nThe film grades natural (the default), which keeps the pictures\' colour; matte, silver and night are whole-film looks too; tint, duotone and deep are for one shot.');
  console.log('--strength 0..1.5: how far toward the look (0 = the picture as it is); --chroma 0.2..1.5: the colour after it.');
  console.log('node scripts/assets.mjs grade public/assets --accent "#2f7d8c" --out public/assets/graded');
  return 0;
}
function cmdLicences(args) {
  const rec = recordPath(args.to || path.join('public', 'assets'), args.record);
  const doc = readRecord(rec);
  if (!doc.items.length) { console.log(`No imagery recorded in ${rec} yet.`); return 1; }
  for (const x of doc.items) console.log(`${x.file}: ${x.licence}${x.credit_required ? ` · CREDIT: ${x.credit}` : ' · verify original terms'} · ${x.source} · ${x.page}`);
  const credits = doc.items.filter((x) => x.credit_required);
  console.log(credits.length ? `\n${credits.length} item(s) need a credit (taken with --allow-credit).` : '\nNo automatic credits. Verify all source and publication requirements.');
  return 0;
}

// ------------------------------------------------------------------------------------------------ main
// ------------------------------------------------------------------------------------------------ plates
/**
 * Plates: the photograph or clip a world stands on (src/fx/world World: clouds, aerial, sky, sea, nightCity, studio,
 * macro). A preset names what to look for and how to grade it for a world: the searches (keyless sources first,
 * landscape, no people, no text), the focus the 16:9 crop keeps, and a grade that drains warm light toward the film's
 * cool palette (the worlds never carry orange, amber or cream). `plate <name>` searches and saves a contact sheet;
 * `plate <name> --pick n` (or `--from <a local photo or clip>`) gets that one and writes <to>/<name>.jpg (graded, 16:9
 * on the focus, 2400 px) and <to>/<name>-soft.jpg (the same blurred about 40 px at 1080p: what frosted glass shows and
 * the far depth, so the film never blurs a full frame). A clip is written as <name>.mp4 and <name>-soft.mp4 (960 px,
 * blurred the same: decoding it costs less than blurring a frame). The grade is baked: the look's levels, the warm
 * drained (reds and yellows desaturated), then saturation, gamma and contrast, then a cool balance (blue into the
 * shadows and mids): the world sets the plate in with a light wash only.
 * The same names and searches live in src/fx/world/worlds.ts PLATES (keep the two in step).
 */
export const PLATES = {
  clouds: { what: 'a sea of clouds from above, the horizon high in frame, cool morning light', kind: 'photo', focus: [0.5, 0.35], queries: ['above the clouds', 'sea of clouds aerial', 'clouds from above horizon', 'cloud layer from airplane'], grade: { look: 'natural', warm: -0.92, sat: 0.28, gamma: 1.04, contrast: 0.98, cool: 0.09, split: 222 } },
  aerial: { what: 'land or coast from high above, soft and cool', kind: 'photo', focus: [0.5, 0.5], queries: ['aerial coastline', 'aerial landscape drone', 'aerial view fields', 'aerial forest fog'], grade: { look: 'natural', warm: -0.6, sat: 0.6, gamma: 1.05, contrast: 0.97, cool: 0.05, split: 215 } },
  sky: { what: 'a pale blue sky with soft white clouds, looking up', kind: 'photo', focus: [0.5, 0.5], queries: ['blue sky white clouds', 'soft clouds sky', 'pale sky clouds', 'cumulus clouds blue sky'], grade: { look: 'natural', warm: -0.7, sat: 0.7, gamma: 1.06, contrast: 0.95, cool: 0.04, split: 230 } },
  sea: { what: 'open water to a far horizon, grey-blue', kind: 'photo', focus: [0.5, 0.45], queries: ['calm sea horizon', 'ocean horizon', 'sea surface', 'open water'], grade: { look: 'matte', warm: -0.7, sat: 0.55, gamma: 1.04, contrast: 0.97, cool: 0.06, split: 215 } },
  nightCity: { what: 'a city at night from above or across water, its lights soft', kind: 'photo', focus: [0.5, 0.55], queries: ['city at night', 'night city skyline', 'city lights night aerial', 'night street lights bokeh'], grade: { look: 'night', warm: -0.85, sat: 0.7, gamma: 1, contrast: 1.04, cool: 0.06, split: 225 } },
  studio: { what: 'a seamless studio sweep under a softbox, light grey', kind: 'photo', focus: [0.5, 0.5], queries: ['studio backdrop', 'seamless paper backdrop', 'empty studio light', 'grey studio background'], grade: { look: 'matte', warm: -0.9, sat: 0.2, gamma: 1.02, contrast: 0.96, cool: 0.03, split: 230 } },
  macro: { what: 'a close natural surface: leaves, water drops, moss, in soft light', kind: 'photo', focus: [0.5, 0.5], queries: ['leaf macro', 'water drops macro', 'moss macro', 'fern close up'], grade: { look: 'natural', warm: -0.3, sat: 0.85, gamma: 1.02, contrast: 1, cool: 0.02, split: 200 } },
};
/** The soft copy's blur: px at 1080p (scaled to the plate's width). */
export const PLATE_SOFT = 40;
/** A plate's name as the CLI takes it: clouds, night-city or nightCity. */
export const plateName = (s) => { const k = String(s || '').replace(/-([a-z])/g, (_, c) => c.toUpperCase()); return Object.hasOwn(PLATES, k) ? k : null; };

/** The ffmpeg filter of a plate's grade: the look's filter, then the warm drain and the colour scale before the last format. Pure. */
/** The split hue a plate takes from the film's accent: the accent's own when it is a blue or teal (OKLCH 195-266, the
 * worlds' plate window), else the preset's cool split, so a green, red or yellow brand never tints its sky. Pure. */
export function plateSplitHue(name, accent = null) {
  const g = PLATES[name].grade;
  if (!accent || !/^#[0-9a-f]{6}$/i.test(accent)) return g.split ?? null;
  const [, C, h] = hexToOklch(accent);
  return C >= 0.04 && h >= 195 && h < 266 ? h : (g.split ?? null);
}

export function plateFilter(name, { stats = null, crop = null, width = 2400, accent = '#2f7d8c', filmAccent = null, strength = 1, hueSat = true, video = false } = {}) {
  const g = PLATES[name].grade;
  const vf = gradeFilter(g.look, { accent, splitHue: plateSplitHue(name, filmAccent), stats, crop, width, grain: 0.12, video, strength, hueSat });
  const extra = [];
  if (g.warm) extra.push(hueSat ? `huesaturation=saturation=${f3(Math.max(-1, g.warm * strength))}:colors=r+y` : `eq=saturation=${f3(1 + g.warm * 0.3 * strength)}`);
  const eq = [];
  if (g.sat !== undefined && g.sat !== 1) eq.push(`saturation=${f3(1 + (g.sat - 1) * strength)}`);
  if (g.gamma && g.gamma !== 1) eq.push(`gamma=${f3(1 + (g.gamma - 1) * strength)}`);
  if (g.contrast && g.contrast !== 1) eq.push(`contrast=${f3(1 + (g.contrast - 1) * strength)}`);
  if (eq.length) extra.push(`eq=${eq.join(':')}`);
  if (g.cool) {
    const c = g.cool * strength; // blue into the shadows, less into the mids, a trace into the highlights
    extra.push(`colorbalance=rs=${f3(-c)}:bs=${f3(c)}:rm=${f3(-c * 0.75)}:bm=${f3(c * 0.6)}:rh=${f3(-c * 0.35)}:bh=${f3(c * 0.25)}`);
  }
  const tail = video ? ',format=yuv420p' : ',format=rgb24';
  return `${vf.endsWith(tail) ? vf.slice(0, -tail.length) : vf}${extra.length ? `,${extra.join(',')}` : ''}${tail}`;
}

async function cmdPlate(args) {
  const name = plateName(args._[0]);
  if (!name) throw new Usage(`plate needs a preset: ${Object.keys(PLATES).join(', ')}`);
  const P = PLATES[name];
  const kind = args.kind === 'video' ? 'video' : P.kind;
  const to = local(args.to || path.join('public', 'plates'));
  const saved = path.join('out', 'assets', `plate-${name}${kind === 'video' ? '-video' : ''}.json`);
  let file = args.from && !/\.json$/i.test(args.from) ? localInput(args.from) : null;
  if (file && args.pick) throw new Usage('Use a local file or a results pick');
  if (!file && !args.pick) {
    allow(args);
    const query = args._[1] || P.queries[0];
    const code = await cmdSearch({ ...args, _: [query], kind, orientation: 'landscape', 'min-width': '1900', 'no-people': true, clean: true, out: saved });
    if (code) return code;
    return cmdSheet({ ...args, _: [saved], cols: '4', cell: '360', out: saved.replace(/\.json$/, '.png') });
  }
  if (!file) {
    allow(args);
    if (!/^#?[1-9]\d*$/.test(args.pick)) throw new Usage('Select one plate');
    const chosen = [];
    const code = await cmdGet({ ...args, _: [args.pick], from: args.from || saved, to, name: `${name}-source`, kind }, chosen);
    if (code || chosen.length !== 1) return 1;
    file = chosen[0];
  }
  if (!ffmpegOk()) throw new Error('plate needs ffmpeg and ffprobe on the PATH');
  const p = probeFile(file);
  if (!p) throw new Error(`${file}: not an image or clip ffprobe can read`);
  const video = !p.still;
  const [fx, fy] = args.focus ? String(args.focus).split(',').map(Number) : P.focus;
  checkFocus(args.focus, fx, fy);
  const crop = focusCrop(p.width, p.height, 16 / 9, fx, fy);
  const width = Math.min(Math.round(num(args, 'width', video ? 1920 : 2400, 640, 3840)), crop.w) & ~1;
  const accent = args.accent && /^#[0-9a-f]{6}$/i.test(args.accent) ? args.accent : '#2f7d8c';
  const vf = plateFilter(name, { stats: measure(file), crop, width, accent, filmAccent: args.accent ? accent : null, strength: num(args, 'strength', 1, 0, 1.5), hueSat: hasHueSat(), video });
  fs.mkdirSync(to, { recursive: true });
  const out = path.join(to, `${name}.${video ? 'mp4' : 'jpg'}`);
  if (video) ff(['-i', file, '-an', '-filter_complex', `[0:v]${vf}[v]`, '-map', '[v]', ...videoEncode({}), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out], `plate ${name}`);
  else ff(['-i', file, '-filter_complex', `[0:v]${vf}[v]`, '-map', '[v]', '-frames:v', '1', '-q:v', '2', out], `plate ${name}`);
  const inPublic = publicPath(out) !== null;
  const pub = publicPath(out) ?? `plates/${path.basename(out)}`;
  console.log(`Plate ${path.relative(process.cwd(), out)} · ${PLATES[name].grade.look}, warm light drained · crop ${crop.w}x${crop.h} at ${crop.x},${crop.y}`);
  if (!video) {
    const soft = path.join(to, `${name}-soft.jpg`);
    const sigma = (PLATE_SOFT * width) / 1920 / 2;
    ff(['-i', out, '-vf', `gblur=sigma=${f3(sigma)}:steps=3`, '-frames:v', '1', '-q:v', '3', soft], `plate ${name} soft`);
    console.log(`      ${path.relative(process.cwd(), soft)} · blurred ${PLATE_SOFT} px at 1080p (frosted glass and the far depth)`);
    if (!inPublic) console.log(`  copy ${path.basename(out)} and ${path.basename(soft)} into public/plates (they are outside public/), then:`);
    console.log(JSON.stringify({ plate: pub, soft: publicPath(soft) || path.basename(soft) }));
  } else {
    const soft = path.join(to, `${name}-soft.mp4`);
    const sigma = PLATE_SOFT / 2 / 2; // at 960 px wide: the same blur as the photo's soft copy at 1080p
    ff(['-i', out, '-an', '-vf', `scale=960:-2,gblur=sigma=${f3(sigma)}:steps=3,format=yuv420p`, ...videoEncode({}), '-movflags', '+faststart', soft], `plate ${name} soft`);
    console.log(`      ${path.relative(process.cwd(), soft)} · 960 px, blurred ${PLATE_SOFT} px at 1080p (frosted glass over a clip)`);
    if (!inPublic) console.log(`  copy ${path.basename(out)} and ${path.basename(soft)} into public/plates (they are outside public/), then:`);
    console.log(JSON.stringify({ plate: pub, soft: publicPath(soft) || path.basename(soft) }));
  }
  if (args['no-check']) return 0;
  return pictureCheck([{ file: out, video }], args.accent ? accent : null, {});
}

export const USAGE = `assets.mjs: select and grade local media. Check the licence for every actual use.
  Network commands require --allow-network --source <provider[,provider]> with generic public queries.
  API providers: ${Object.keys(SOURCES).join(', ')}. Use --allow-credit for CC BY, NASA and Pexels.
  Review the original terms, and include required credits with the film. Websites without a supported API
  are manual suggestions. Never infer permission from a match.

  search "<query>" [--kind photo|video|texture|art] [--min-width 1600] [--limit 8] [--out out/assets/search.json]
         [--colour mono|blue|teal|#hex] [--people | --no-people] [--clean] [--fit 4:5] [--json]
         People and label filters use words in metadata. Inspect the files yourself.
  sheet  <API results.json> [--pick 1,4,7] | <local files or folders> [--scan 6] [--cols 4] [--cell 400] [--out sheet.png]
  get    <ref|'#n'>[,...] --to public/assets [--from results.json] [--name stem] [--width 2400]
         [--res 1080] [--trim start,seconds] [--max-mb 150] [--record assets/licences.json]
         Always use --from with numbered items. Only API references are supported.
  recipe [<the product's input>] [--kind video|photo] [--out file] [--json]
         Offline suggestions. --run instead submits recipe keywords to an explicitly approved API.
  plate  <${Object.keys(PLATES).join('|')}> [--to public/plates] [--pick n | --from <local file>]
         Supply a local image or clip for offline use. Search and numbered picks need network permission.
  grade  <files or folders> [--look ${Object.keys(LOOKS).join('|')}] [--strength 0..1.5] [--chroma 0.2..1.5]
         [--accent #hex] [--split-hue deg|#hex] [--focus x,y] [--aspect 16:9|none] [--width 2400] [--grain 0..1]
         [--out dir] [--trim start,seconds] [--speed 1] [--scrub] [--dry-run] [--no-check] [--brand-supplied] [--arc]
         (natural is the default and keeps the pictures' colour; --strength: how far toward the look, 0 = the
         picture as it is; --chroma: the colour after it; a graded set keeps >= 30 % neutral pixels and no banned
         colour region; --split-hue: the shadows' hue in natural, matte and night, cool by default and apart from
         --accent; --scrub: every frame a key frame, for a clip the film's clock drives)
  check  <files or folders> [--accent #hex] [--brand-supplied] [--arc] [--no-text]   (the picture check grade runs,
         on any set: neutral floor, banned colours, saturated floor, the set's match. Inspect text and logos by eye.
         --arc: the set tells a day, morning to night, so each picture is matched with the pictures of its light)
  probe  <files> [--json]          looks          licences [--to <film>/public/assets]

  --help, -h   print this help`;

export async function main(argv) {
  let args;
  try { args = parseArgs(argv); } catch (e) { console.error(`${e.message}\n\n${USAGE}`); return 2; }
  const cmd = args._.shift();
  if (args.help || !cmd || cmd === 'help') { console.log(USAGE); return cmd || args.help ? 0 : 2; }
  try {
    if (args['dry-run'] && cmd !== 'grade') throw new Usage('--dry-run is for grade only');
    const sources = args['allow-network'] ? allow(args) : [];
    return await permission.run({ sources, requests: 0 }, async () => {
    switch (cmd) {
      case 'search': return await cmdSearch(args);
      case 'sheet': return await cmdSheet(args);
      case 'get': return await cmdGet(args);
      case 'grade': return await cmdGrade(args);
      case 'probe': return cmdProbe(args);
      case 'check': return cmdCheck(args);
      case 'looks': return cmdLooks();
      case 'licences': case 'licenses': return cmdLicences(args);
      case 'recipe': case 'recipes': return await cmdRecipe(args);
      case 'plate': case 'plates': return await cmdPlate(args);
      default: throw new Usage(`unknown command ${cmd}: search, sheet, get, recipe, plate, grade, check, probe, looks, licences`);
    }
    });
  } catch (e) {
    if (e instanceof Usage) { console.error(`${e.message}\n\n${USAGE}`); return 2; }
    console.error(`assets.mjs: ${redact(e.message)}`); return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
