// Render fingerprints offline. Only the canonical Vercel production build
// reads the previous site. No build, preview or page visit sends notifications.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const HOST = 'aaskills.tech';
const ORIGIN = 'https://' + HOST;
const KEY_FILE = '/indexnow-key.txt';
const MANIFEST = '/indexnow-manifest.json';
const BASELINE = '/indexnow-previous.json';
const REPO = 'sickn33/agentic-awesome-skills';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const SHA256 = /^[a-f0-9]{64}$/;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

function check(condition, message) {
  if (!condition) throw new Error(message);
}

// Accept only indexable routes from our generated sitemap. In particular,
// never follow arbitrary URLs or filesystem paths from a live document.
function validatePath(route) {
  check(/^\/(?:[A-Za-z0-9_-][A-Za-z0-9._-]*\/)*$/.test(route)
    && !/^\/(?:share|404)\//.test(route), 'Invalid IndexNow route');
  return route;
}

function readRoutes(xml) {
  const links = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  check(xml.trim().endsWith('</urlset>') && links[0] === ORIGIN + '/'
    && links.length === new Set(links).size, 'Invalid production sitemap');
  return links.map(link => {
    check(link.startsWith(ORIGIN + '/'), 'Unexpected sitemap origin');
    return validatePath(link.slice(ORIGIN.length));
  });
}

export function fingerprint(html, route) {
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  const main = html.match(/<main\b[^>]*>([\s\S]+?)<\/main>/)?.[1];
  check(title && description && main && html.includes('<link rel="canonical" href="' + ORIGIN + route + '"')
    && !/<meta name="robots" content="[^"]*noindex/i.test(html), 'Missing indexable content for ' + route);
  // Read only the visible text, outline and link attributes of our prerendered
  // main element. Tokens are never reassembled as HTML or used for rendering.
  const tokens = /<!--[^]*?-->|<(script|style|template)\b[^>]*>[^]*?<\/\1>|<nav aria-label="Related topic guides">[^]*?<\/nav>|<[^>]+>|[^<]+/gi;
  const headings = [];
  const text = [];
  const links = [];
  for (const [part, hidden] of main.matchAll(tokens)) {
    if (hidden || part.startsWith('<!--') || part.startsWith('<nav aria-label="Related topic guides">')) continue;
    if (!part.startsWith('<')) {
      text.push(part);
      continue;
    }
    const heading = part.match(/^<h([1-6])(?:\s|>)/i);
    if (heading) headings.push(heading[1]);
    for (const [, name, value] of part.matchAll(/\s(href|src|alt)="([^"]*)"/g)) {
      // Ignore incidental changes to generated source revisions.
      links.push(name === 'alt' ? value : value.replace(
        /^(https:\/\/(?:github\.com\/sickn33\/agentic-awesome-skills\/blob|raw\.githubusercontent\.com\/sickn33\/agentic-awesome-skills)\/)(?:[a-f0-9]{40}|v\d+\.\d+\.\d+(?:-[\w.-]+)?)\//, '$1REF/'));
    }
  }
  return sha(JSON.stringify([title, description, headings, text.join(' ').replace(/\s+/g, ' ').trim(), links]));
}

export function buildManifest(directory) {
  const read = filename => fs.readFileSync(path.join(directory, filename), 'utf8');
  const xml = read('sitemap.xml');
  if (!xml.includes('<loc>' + ORIGIN + '/</loc>')) return null;
  const pages = Object.fromEntries(readRoutes(xml).map(route => [
    route, fingerprint(read(route + 'index.html'), route),
  ]));
  const key = read(KEY_FILE);
  check(/^[A-Za-z0-9-]{8,128}$/.test(key), 'Invalid public IndexNow key');
  const manifest = { version: 1, sitemapSha256: sha(xml), keySha256: sha(key), pages };
  fs.writeFileSync(path.join(directory, MANIFEST), JSON.stringify(manifest) + '\n');
  return manifest;
}

export function validateManifest(manifest, xml) {
  const routes = readRoutes(xml);
  check(manifest.version === 1 && manifest.sitemapSha256 === sha(xml)
    && SHA256.test(manifest.keySha256) && routes.length === Object.keys(manifest.pages).length
    && routes.every(route => SHA256.test(manifest.pages[route])), 'Manifest does not match the live sitemap');
  return manifest.pages;
}

export function changedUrls(previous, current) {
  check(Object.values(previous).every(hash => hash === null || SHA256.test(hash)), 'Invalid previous fingerprint');
  const paths = new Set([...Object.keys(previous), ...Object.keys(current)]);
  return [...paths].map(validatePath).filter(route => {
    // At bootstrap a null hash means the URL existed but was not sampled.
    return !(route in current) || !(route in previous)
      || (previous[route] !== null && previous[route] !== current[route]);
  }).sort().map(route => ORIGIN + route);
}

export function isProductionDeploy(env) {
  return env.GITHUB_ACTIONS === 'true' && env.GITHUB_EVENT_NAME === 'workflow_dispatch'
    && env.GITHUB_REPOSITORY === REPO && /^refs\/tags\/v\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(env.GITHUB_REF)
    && /^[0-9a-f]{40}$/.test(env.GITHUB_SHA) && env.GITHUB_RUN_ATTEMPT === '1'
    && env.GITHUB_WORKFLOW_REF === REPO + '/.github/workflows/pages.yml@' + env.GITHUB_REF;
}

// A shallow Vercel clone may omit optional lastmod values. Compare the
// complete sorted route/hash pairs and key with the tested release artifact.
// Each deployment's own XML is independently checked against its manifest.
export function contentDigest(manifest) {
  return sha(JSON.stringify([manifest.version, manifest.keySha256,
    Object.keys(manifest.pages).sort().map(route => [route, manifest.pages[route]])]));
}

async function get(request, file, allowMissing = false) {
  // Keep the ownership proof at its exact URL. For content reads, avoid a
  // stale Pages CDN hit after a deployment, including a cached initial 404.
  const suffix = file === KEY_FILE ? '' : '?indexnow=' + Date.now();
  const response = await request(ORIGIN + file + suffix, {
    redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(8000),
  });
  if (allowMissing && response.status === 404) {
    await response.body?.cancel();
    return null;
  }
  check(response.status === 200, 'Could not verify ' + file + ' (HTTP ' + response.status + ')');
  const parts = [];
  let size = 0;
  for await (const part of response.body) {
    size += part.length;
    check(size <= 4 * 1024 * 1024, 'Public document too large');
    parts.push(part);
  }
  return Buffer.concat(parts).toString('utf8');
}

export async function capturePrevious(request, sample = []) {
  const xml = await get(request, '/sitemap.xml');
  const document = await get(request, MANIFEST, true);
  if (document !== null) return validateManifest(JSON.parse(document), xml);

  // The first rollout has no manifest. Sample only the editorial pages,
  // retaining the previous sitemap as membership evidence for all skills.
  const routes = readRoutes(xml);
  const info = JSON.parse(await get(request, '/api/info.json'));
  check(info.stats?.skills === routes.filter(route => route.startsWith('/skill/')).length,
    'Refusing to compare an incomplete bootstrap sitemap');
  const pages = Object.fromEntries(routes.map(route => [route, null]));
  const editorial = routes.filter(route => !route.startsWith('/skill/')).slice(0, 64);
  for (const route of new Set(sample)) {
    if (validatePath(route).startsWith('/skill/') && Object.hasOwn(pages, route)) editorial.push(route);
  }
  check(editorial.length <= 128, 'Bootstrap sample too large');
  for (let i = 0; i < editorial.length; i += 4) {
    await Promise.all(editorial.slice(i, i + 4).map(async route => {
      try {
        pages[route] = fingerprint(await get(request, route), route);
      } catch {
        // An unavailable page establishes no content change.
      }
    }));
  }
  return pages;
}

async function publishedPages(request, expected) {
  const document = await get(request, MANIFEST);
  const manifest = JSON.parse(document);
  check(contentDigest(manifest) === expected, 'Live manifest does not match the tested artifact');
  const pages = validateManifest(manifest, await get(request, '/sitemap.xml'));
  const key = await get(request, KEY_FILE);
  check(/^[A-Za-z0-9-]{8,128}$/.test(key) && sha(key) === manifest.keySha256, 'Live IndexNow key mismatch');
  return { pages, key };
}

export async function captureVercel(directory, env, request) {
  if (env.VERCEL !== '1' || env.VERCEL_ENV !== 'production' || env.VERCEL_GIT_COMMIT_REF !== 'main'
    || env.VERCEL_GIT_REPO_OWNER + '/' + env.VERCEL_GIT_REPO_SLUG !== REPO
    || !/^[0-9a-f]{40}$/.test(env.VERCEL_GIT_COMMIT_SHA)) return false;
  const previous = await capturePrevious(request);
  const snapshot = { commit: env.VERCEL_GIT_COMMIT_SHA, previous, digest: sha(JSON.stringify(previous)) };
  fs.writeFileSync(path.join(directory, BASELINE), JSON.stringify(snapshot));
  return true;
}

export async function submitChanges(env, request, wait = delay) {
  check(isProductionDeploy(env) && SHA256.test(env.INDEXNOW_EXPECTED_SHA256),
    'IndexNow requires an official release deployment and its artifact digest');
  const snapshot = JSON.parse(await get(request, BASELINE));
  check(snapshot.commit === env.GITHUB_SHA, 'Vercel deployment does not match release commit');
  check(snapshot.previous && sha(JSON.stringify(snapshot.previous)) === snapshot.digest, 'Corrupted previous sitemap evidence');
  return notify(snapshot.previous, env.INDEXNOW_EXPECTED_SHA256, request, wait, undefined, env.GITHUB_STEP_SUMMARY);
}

async function notify(previous, expected, request, wait = delay, receipt, summary) {
  check(SHA256.test(previous?.['/']) || previous?.['/'] === null, 'Missing prior sitemap evidence');
  let current;
  // Retry only public reads during cache propagation, never an uncertain POST.
  const backoff = [3000, 7000, 15000, 30000];
  for (let attempt = 0; ; attempt++) {
    try {
      current = await publishedPages(request, expected);
      break;
    } catch (error) {
      if (attempt === backoff.length) throw error;
      await wait(backoff[attempt]);
    }
  }
  const urls = changedUrls(previous, current.pages);
  // A manual retry with the same receipt must never send a second POST.
  if (receipt) fs.writeFileSync(receipt, JSON.stringify({ expected, urls }), { flag: 'wx', mode: 0o600 });
  const responses = [];
  for (let i = 0; i < urls.length; i += 10000) {
    const urlList = urls.slice(i, i + 10000);
    const response = await request(ENDPOINT, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: current.key, keyLocation: ORIGIN + KEY_FILE, urlList }),
    });
    const status = response.status;
    check(status === 200 || status === 202, 'IndexNow returned HTTP ' + status + '. Check receipt before retrying.');
    responses.push({ status, count: urlList.length, urlListSha256: sha(JSON.stringify(urlList)) });
  }
  if (summary) {
    const priority = urls.filter(url => {
      const route = url.slice(ORIGIN.length);
      return Object.hasOwn(current.pages, route) && !route.startsWith('/skill/');
    }).slice(0, 10);
    const lines = [
      '### Search visibility',
      'Verified ' + Object.keys(current.pages).length + ' canonical pages. Changed URLs sent to IndexNow — ' + urls.length + '.',
      ...responses.map(({ status, count }) => '- HTTP ' + status + ' for ' + count + ' URLs'),
      ...(priority.length ? ['', 'Changed pages to inspect in Google Search Console', ...priority.map(url => '- ' + url)] : []),
      '', 'Receipt confirms submission only. Check indexing and citations separately.', '',
    ];
    fs.appendFileSync(summary, lines.join('\n') + '\n');
  }
  return { changed: urls.length, responses };
}

// For a maintainer publishing a site-only patch from a tested build.
// Require a separate, explicit command outside CI after promotion.
export async function notifySite(directory, snapshot, env, request, wait = delay) {
  check(!env.CI && !env.GITHUB_ACTIONS && !env.VERCEL, 'Manual notifications are local only');
  const read = file => fs.readFileSync(path.join(directory, file), 'utf8');
  const manifest = JSON.parse(read(MANIFEST));
  validateManifest(manifest, read('sitemap.xml'));
  const { previous, digest } = JSON.parse(fs.readFileSync(snapshot, 'utf8'));
  check(previous && sha(JSON.stringify(previous)) === digest, 'Corrupted previous sitemap evidence');
  return notify(previous, contentDigest(manifest), request, wait, snapshot + '.submission.json');
}

async function run([command, target, extra], env) {
  if (command === 'build') {
    const result = buildManifest(target);
    console.log(result ? 'IndexNow manifest pages: ' + Object.keys(result.pages).length : 'Skipping non-production sitemap');
    if (result) {
      try {
        if (await captureVercel(target, env, fetch)) console.log('Captured previous Vercel production site.');
      } catch {
        console.warn('IndexNow capture unavailable. Publishing without notifications.');
      }
    }
  } else if (command === 'digest') {
    const manifest = JSON.parse(fs.readFileSync(path.join(target, MANIFEST), 'utf8'));
    validateManifest(manifest, fs.readFileSync(path.join(target, 'sitemap.xml'), 'utf8'));
    console.log(contentDigest(manifest));
  } else if (command === 'capture') {
    const sample = extra ? JSON.parse(fs.readFileSync(extra, 'utf8')) : [];
    const pages = await capturePrevious(fetch, sample);
    const snapshot = { previous: pages, digest: sha(JSON.stringify(pages)) };
    fs.writeFileSync(target, JSON.stringify(snapshot), { flag: 'wx', mode: 0o600 });
    console.log('Prior indexable pages: ' + Object.keys(pages).length);
  } else if (command === 'notify-live-site') {
    console.log(JSON.stringify(await notifySite(target, extra, env, fetch)));
  } else if (command === 'submit') {
    try {
      console.log(JSON.stringify(await submitChanges(env, fetch)));
    } catch (error) {
      if (isProductionDeploy(env) && env.GITHUB_STEP_SUMMARY) {
        fs.appendFileSync(env.GITHUB_STEP_SUMMARY,
          '### Search visibility\nIndexNow receipt incomplete. Check the deployment log and Bing before any manual retry.\n');
      }
      throw error;
    }
  } else {
    throw new Error('Expected build, digest, capture, notify-live-site or submit');
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await run(process.argv.slice(2), process.env);
}
