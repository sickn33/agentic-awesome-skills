// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildManifest, capturePrevious, captureVercel, changedUrls, contentDigest, fingerprint, isProductionDeploy, notifySite, submitChanges,
} from './indexnow.js';

const site = 'https://aaskills.tech';
const key = 'example-test-key';
const sha = value => createHash('sha256').update(value).digest('hex');
const env = {
  GITHUB_ACTIONS: 'true', GITHUB_EVENT_NAME: 'workflow_dispatch',
  GITHUB_REPOSITORY: 'sickn33/agentic-awesome-skills', GITHUB_REF: 'refs/tags/v1.2.3',
  GITHUB_SHA: 'b'.repeat(40), GITHUB_RUN_ATTEMPT: '1',
  GITHUB_WORKFLOW_REF: 'sickn33/agentic-awesome-skills/.github/workflows/pages.yml@refs/tags/v1.2.3',
};
const vercel = {
  VERCEL: '1', VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'main', VERCEL_GIT_REPO_OWNER: 'sickn33',
  VERCEL_GIT_REPO_SLUG: 'agentic-awesome-skills', VERCEL_GIT_COMMIT_SHA: env.GITHUB_SHA,
};
function snapshot(previous, commit = env.GITHUB_SHA) {
  return JSON.stringify({ commit, previous, digest: sha(JSON.stringify(previous)) });
}
const html = (route, body = 'Example') => [
  '<title>Example</title><meta name="description" content="Description" />',
  '<link rel="canonical" href="' + site + route + '" />',
  '<script src="/assets/hash.js"></script><main>' + body + '</main>',
].join('');
const sitemap = routes => '<urlset>' + routes.map(route =>
  '<url><loc>' + site + route + '</loc></url>').join('') + '</urlset>';
const folders = [];
afterEach(() => {
  for (const folder of folders.splice(0)) fs.rmSync(folder, { recursive: true, force: true });
});

function fixture(contents) {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'aas-indexnow-'));
  folders.push(dist);
  const documents = {
    '/sitemap.xml': sitemap(Object.keys(contents)),
    '/indexnow-key.txt': key,
  };
  for (const [route, body] of Object.entries(contents)) {
    documents[route] = html(route, body);
    fs.mkdirSync(path.join(dist, route), { recursive: true });
    fs.writeFileSync(path.join(dist, route, 'index.html'), documents[route]);
  }
  for (const file of ['/sitemap.xml', '/indexnow-key.txt']) {
    fs.writeFileSync(path.join(dist, file), documents[file]);
  }
  documents['/api/info.json'] = JSON.stringify({
    stats: { skills: Object.keys(contents).filter(route => route.startsWith('/skill/')).length },
  });
  const { pages } = buildManifest(dist);
  const manifest = fs.readFileSync(path.join(dist, 'indexnow-manifest.json'), 'utf8');
  documents['/indexnow-manifest.json'] = manifest;
  const posts = [];
  const request = vi.fn(async (url, options) => {
    expect(options.redirect).toBe('error');
    if (options.method === 'POST') {
      expect(url).toBe('https://api.indexnow.org/indexnow');
      posts.push(JSON.parse(options.body));
      return new Response(null, { status: 202 });
    }
    const target = new URL(url);
    expect(target.origin).toBe(site);
    const bytes = documents[target.pathname];
    return new Response(bytes, { status: bytes === undefined ? 404 : 200 });
  });
  const baseline = (before, commit) => { documents['/indexnow-previous.json'] = snapshot(before, commit); };
  baseline({ '/': sha('old') });
  return { dist, pages, documents, posts, request, baseline,
    context: { ...env, INDEXNOW_EXPECTED_SHA256: contentDigest(JSON.parse(manifest)) } };
}

describe('offline IndexNow manifest', () => {
  it('hashes prerendered content independently of the shell, related topics and generated source ref', () => {
    const link = '<a href="https://github.com/sickn33/agentic-awesome-skills/blob/v22.5.0/docs/test.md">Read</a>';
    const page = html('/', link + '<nav aria-label="Related topic guides">Topic one</nav>');
    const hash = fingerprint(page, '/');
    const hidden = '<style>css</style><script type="application/json">{}</script><template>shell</template><!-- note -->';
    expect(fingerprint(page.replace('<main>', '<main>' + hidden), '/')).toBe(hash);
    expect(fingerprint(html('/', '<h1>Read</h1>'), '/')).not.toBe(fingerprint(html('/', '<h2>Read</h2>'), '/'));
    expect(fingerprint(page.replace('hash.js', 'h2.js').replace('Topic one', 'Another')
      .replace('v22.5.0', 'b'.repeat(40)).replace('<a ', '<a class="ui" '), '/')).toBe(hash);
    for (const text of ['<title>Example', 'Description', 'test.md', 'Read']) {
      expect(fingerprint(page.replace(text, text + 'changed'), '/')).not.toBe(hash);
    }
    expect(() => fingerprint(page, '/core/')).toThrow(/indexable/);
    expect(() => fingerprint('<meta name="robots" content="noindex">' + page, '/')).toThrow(/indexable/);
  });

  it('reads link attributes and headings only from visible prerendered markup', () => {
    const hash = body => fingerprint(html('/', body), '/');
    const page = '<h1>One</h1><a href="/docs/">Read</a>';
    const excluded = '<!-- <h2>Ignore</h2> --><script>const item = "<a>hidden</a>"</script>'
      + '<template><h1>Other</h1></template><style>body{color:red}</style>';
    expect(hash(excluded + page)).toBe(hash(page));
    expect(hash(page.replace('<a ', '<a data-href="/internal/" '))).toBe(hash(page));
    expect(hash(page.replace('/docs/', '/core/'))).not.toBe(hash(page));
    expect(hash(page + '<img alt="diagram" src="/example.png">')).not.toBe(hash(page));
  });

  it('accepts no private, external, noncanonical or traversing routes', () => {
    for (const route of ['/404/', '/share/', '/a/../', '/%2e/', '//host/', '/a?b/', '/foo#/', '/bad', 'https://other.invalid/']) {
      expect(() => changedUrls({}, { [route]: 'test' })).toThrow(/route/);
    }
    const { dist } = fixture({ '/': 'Home' });
    fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap(['/']).replace(site, 'https://preview.example'));
    expect(buildManifest(dist)).toBeNull();
  });
});

describe('production-only notification', () => {
  it('reports the receipt with a bounded list of changed, still live editorial URLs', async () => {
    const siteData = fixture({
      '/': 'Home', '/skill/example/': 'Skill', '/research/': 'Updated', '/docs/': 'Same',
    });
    siteData.baseline({ '/': siteData.pages['/'], '/docs/': siteData.pages['/docs/'], '/old/': sha('gone') });
    const report = path.join(siteData.dist, 'summary.md');
    await submitChanges({ ...siteData.context, GITHUB_STEP_SUMMARY: report }, siteData.request);
    const summary = fs.readFileSync(report, 'utf8');
    expect(summary).toContain('HTTP 202 for 3 URLs');
    expect(summary).toContain(site + '/research/');
    expect(summary).not.toMatch(/\/old\/|\/skill\/|\/docs\//);
    expect(siteData.posts).toHaveLength(1);
  });

  it('requires the first attempt of the matching published-tag workflow', async () => {
    const { request, context } = fixture({ '/': 'Home' });
    expect(isProductionDeploy(context)).toBe(true);
    const tag = 'refs/tags/v1.2.3-beta.1';
    expect(isProductionDeploy({ ...env, GITHUB_REF: tag, GITHUB_REF_PROTECTED: 'false',
      GITHUB_WORKFLOW_REF: env.GITHUB_REPOSITORY + '/.github/workflows/pages.yml@' + tag })).toBe(true);
    for (const override of [
      { GITHUB_ACTIONS: 'false' }, { GITHUB_EVENT_NAME: 'pull_request' }, { GITHUB_REF: tag },
      { GITHUB_REF: 'refs/heads/main' }, { GITHUB_RUN_ATTEMPT: '2' },
      { GITHUB_REPOSITORY: 'fork/a' }, { INDEXNOW_EXPECTED_SHA256: '' },
    ]) {
      await expect(submitChanges({ ...context, ...override }, request)).rejects.toThrow(/official/);
    }
    expect(request).not.toHaveBeenCalled();
    const wrong = fixture({ '/': 'Home' });
    wrong.baseline({}, '9'.repeat(40));
    await expect(submitChanges(context, wrong.request)).rejects.toThrow(/commit/);
    wrong.baseline({});
    await expect(submitChanges(context, wrong.request)).rejects.toThrow(/prior sitemap/);
    wrong.documents['/indexnow-previous.json'] = JSON.stringify({ commit: env.GITHUB_SHA, previous: { '/': null } });
    await expect(submitChanges(context, wrong.request)).rejects.toThrow(/Corrupted/);
    expect(wrong.posts).toEqual([]);
  });

  it('sends only added, changed and removed URLs and skips identical redeployments', async () => {
    const prior = fixture({ '/': 'Same', '/core/': 'Before', '/skill/removed/': 'Old' });
    const previous = await capturePrevious(prior.request);
    expect(prior.request).toHaveBeenCalledTimes(2);
    const { request, posts, pages, context, baseline } = fixture({ '/': 'Same', '/core/': 'After', '/research/': 'Added' });
    baseline(previous);
    const report = await submitChanges(context, request);
    expect(report).toMatchObject({ changed: 3, responses: [{ status: 202, count: 3 }] });
    expect(posts).toEqual([{
      host: 'aaskills.tech', key, keyLocation: site + '/indexnow-key.txt',
      urlList: [site + '/core/', site + '/research/', site + '/skill/removed/'],
    }]);
    baseline(pages);
    expect(await submitChanges(context, request)).toEqual({ changed: 0, responses: [] });
    expect(posts).toHaveLength(1);
  });

  it('bootstraps against prior editorial pages and does not fetch or resubmit the whole catalog', async () => {
    const prior = fixture({ '/': 'Home', '/docs/': 'Before', '/core/': 'Unreachable', '/skill/one/': 'Old' });
    delete prior.documents['/indexnow-manifest.json'];
    delete prior.documents['/core/'];
    const previous = await capturePrevious(prior.request);
    expect(previous).toMatchObject({ '/core/': null, '/skill/one/': null });
    expect(prior.request.mock.calls.some(([url]) => url.includes('/skill/'))).toBe(false);
    const sampled = await capturePrevious(prior.request, ['/skill/one/', '/skill/missing/']);
    expect(sampled['/skill/one/']).toBe(prior.pages['/skill/one/']);
    expect(sampled['/skill/missing/']).toBeUndefined();
    const current = fixture({ '/': 'Home', '/docs/': 'New', '/core/': 'OK', '/skill/one/': 'Current', '/research/': 'New' });
    expect(changedUrls(previous, current.pages)).toEqual([site + '/docs/', site + '/research/']);
  });

  it('does not use a partial sitemap to infer additions on the first deploy', async () => {
    const prior = fixture({ '/': 'Home', '/skill/one/': 'OK' });
    delete prior.documents['/indexnow-manifest.json'];
    prior.documents['/sitemap.xml'] = sitemap(['/']);
    await expect(capturePrevious(prior.request)).rejects.toThrow(/incomplete bootstrap/);
  });

  it('captures public production changes only on Vercel main, independently of Pages timing', async () => {
    const { request, pages } = fixture({ '/': 'Before' });
    const site = fixture({ '/': 'After' });
    for (const override of [{ VERCEL: '' }, { VERCEL_GIT_COMMIT_REF: 'preview' },
      { VERCEL_ENV: 'preview' }, { VERCEL_GIT_REPO_OWNER: 'fork' }, { VERCEL_GIT_COMMIT_SHA: '' }]) {
      expect(await captureVercel(site.dist, { ...vercel, ...override }, request)).toBe(false);
    }
    expect(request).not.toHaveBeenCalled();
    expect(await captureVercel(site.dist, vercel, request)).toBe(true);
    const file = fs.readFileSync(path.join(site.dist, 'indexnow-previous.json'), 'utf8');
    expect(JSON.parse(file).previous).toEqual(pages);
    expect(site.posts).toEqual([]);
    site.documents['/indexnow-previous.json'] = file;
    const xml = site.documents['/sitemap.xml'].replace('</url>', '<lastmod>2026-02-02</lastmod></url>');
    site.documents['/sitemap.xml'] = xml;
    const manifest = JSON.parse(site.documents['/indexnow-manifest.json']);
    site.documents['/indexnow-manifest.json'] = JSON.stringify({ ...manifest, sitemapSha256: sha(xml) });
    expect((await submitChanges(site.context, site.request)).changed).toBe(1);
    expect(site.posts).toHaveLength(1);
  });

  it('requires a separate local command and exclusive receipt for a site-only patch', async () => {
    const before = fixture({ '/': 'Old' });
    const { request, dist, posts } = fixture({ '/': 'New' });
    const file = path.join(before.dist, 'before.json');
    fs.writeFileSync(file, snapshot(before.pages));
    for (const env of [{ CI: 'true' }, { GITHUB_ACTIONS: 'true' }, { VERCEL: '1' }]) {
      await expect(notifySite(dist, file, env, request)).rejects.toThrow(/local only/);
    }
    expect(request).not.toHaveBeenCalled();
    await expect(notifySite(before.dist, file, {}, request, vi.fn())).rejects.toThrow(/manifest/);
    expect(posts).toEqual([]);
    expect((await notifySite(dist, file, {}, request)).changed).toBe(1);
    await expect(notifySite(dist, file, {}, request)).rejects.toThrow(/EEXIST/);
    expect(posts).toHaveLength(1);
    expect(JSON.parse(fs.readFileSync(file + '.submission.json')).urls).toEqual([site + '/']);
  });

  it('respects the per-request URL limit without posting duplicate changes', async () => {
    const { request, posts, context, pages, baseline } = fixture({ '/': 'Same' });
    const previous = { ...pages };
    for (let i = 0; i < 10001; i++) previous['/skill/old-' + i + '/'] = pages['/'];
    baseline(previous);
    const report = await submitChanges(context, request);
    expect(report.responses.map(response => response.count)).toEqual([10000, 1]);
    expect(new Set(posts.flatMap(post => post.urlList)).size).toBe(10001);
  });

  it('fails closed on stale bytes, inconsistent evidence or a substituted key', async () => {
    for (const file of ['/indexnow-manifest.json', '/sitemap.xml', '/indexnow-key.txt']) {
      const { request, posts, context, documents } = fixture({ '/': 'New' });
      if (file === '/indexnow-manifest.json') {
        const manifest = JSON.parse(documents[file]);
        manifest.pages['/'] = sha('unrelated build');
        documents[file] = JSON.stringify(manifest);
      } else documents[file] += ' ';
      const wait = vi.fn();
      await expect(submitChanges(context, request, wait)).rejects.toThrow(/manifest|sitemap|key/i);
      expect(wait).toHaveBeenCalledTimes(4);
      expect(posts).toEqual([]);
    }
  });

  it('stops after an uncertain submission and never retries a POST', async () => {
    const { request, context } = fixture({ '/': 'Home' });
    let count = 0;
    const flaky = (url, options) => {
      if (options.method !== 'POST') return request(url, options);
      count++;
      return new Response(null, { status: 429 });
    };
    await expect(submitChanges(context, flaky)).rejects.toThrow(/429/);
    expect(count).toBe(1);
  });
});
