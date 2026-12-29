import { locales, localizedPath, routes } from '../src/i18n/locales.js';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDocsMetadata } from './docs-metadata.js';
import distribution from '../../../tools/scripts/distribution_snapshot.cjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SKILLS_JSON = path.join(PUBLIC_DIR, 'skills.json');
const SEO_LANDING_PAGES_JSON = path.join(ROOT_DIR, 'src', 'data', 'seoLandingPages.json');
const OUTPUT_PATH = path.join(PUBLIC_DIR, 'sitemap.xml');
const BASE_PATH =
  (process.env.VITE_BASE_PATH || '/').trim().replace(/\/+$/, '');
const NORMALIZED_BASE_PATH = BASE_PATH && BASE_PATH !== '/' ? BASE_PATH : '';
const DEFAULT_SITE_URL = 'https://aaskills.tech';

const SITE_URL = (process.env.SEO_SITE_URL || process.env.WEBSITE_BASE_URL || DEFAULT_SITE_URL).replace(/\/$/, '');
function escapeXml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function getDateScore(dateValue) {
  if (!dateValue) return 0;

  const parsed = Date.parse(dateValue);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function normalizeSkillId(skillId) {
  return encodeURIComponent(String(skillId).trim());
}

function toIndexableRoutePath(pathName) {
  const normalized = String(pathName || '/').trim();
  if (!normalized || normalized === '/') {
    return '/';
  }

  const withLeadingSlash = normalized.startsWith('/') ? normalized : `/${normalized}`;
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`;
}

export const skillIdCollator = new Intl.Collator(undefined, { sensitivity: 'base' });

export function selectTopSkillEntries(skills, topCount = skills?.length) {
  const max = Math.max(Number.parseInt(topCount, 10) || 0, 0);
  if (!Array.isArray(skills) || max === 0) {
    return [];
  }

  const sorted = [...skills]
    .map((skill, index) => ({
      id: skill.id,
      index,
      stars: Number(skill?.stars) || 0,
      date: getDateScore(skill?.date_added),
    }))
    .filter((item) => Boolean(item.id))
    .sort((a, b) => {
      if (a.stars !== b.stars) return b.stars - a.stars;
      if (a.date !== b.date) return b.date - a.date;

      const nameCompare = skillIdCollator.compare(String(a.id), String(b.id));
      if (nameCompare !== 0) return nameCompare;

      return a.index - b.index;
    })
    .slice(0, max);

  const dedupedEntries = [];
  const seen = new Set();

  for (const item of sorted) {
    if (!item.id || seen.has(item.id)) {
      continue;
    }
    seen.add(item.id);
    dedupedEntries.push(`/skill/${normalizeSkillId(item.id)}`);
    if (dedupedEntries.length >= max) {
      break;
    }
  }

  return dedupedEntries;
}

export function getSeoLandingPaths() {
  if (!fs.existsSync(SEO_LANDING_PAGES_JSON)) {
    return [];
  }

  const raw = fs.readFileSync(SEO_LANDING_PAGES_JSON, 'utf-8');
  const pages = JSON.parse(raw);

  if (!Array.isArray(pages)) {
    return [];
  }

  return pages
    .map((page) => String(page?.slug || '').trim())
    .filter(Boolean)
    .map((slug) => toIndexableRoutePath(`/topics/${encodeURIComponent(slug)}`));
}

// Only emit verified page-specific dates. A repository or build date does not
// establish when every page last changed; lastmod is optional in the protocol.
export function generateSitemapXml({ baseUrl, paths, lastmod = null, modifiedByPath = {} }) {
  const normalizedBase = String(baseUrl).replace(/\/$/, '');
  const uniquePaths = [...new Set(paths.map(toIndexableRoutePath))];

  const urlsXml = uniquePaths
    .map((pathName) => {
      const href = `${normalizedBase}${pathName}`;
      const modified = Object.hasOwn(modifiedByPath, pathName) ? modifiedByPath[pathName] : lastmod;
      const date = modified ? `\n    <lastmod>${escapeXml(modified)}</lastmod>` : '';
      return `  <url>\n    <loc>${escapeXml(href)}</loc>${date}\n    <changefreq>${pathName === '/' ? 'daily' : 'weekly'}</changefreq>\n    <priority>${pathName === '/' ? '1.0' : '0.7'}</priority>\n  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
}

function readSkillsCatalog() {
  if (!fs.existsSync(SKILLS_JSON)) {
    throw new Error(`Skills catalog not found at ${SKILLS_JSON}`);
  }

  const raw = fs.readFileSync(SKILLS_JSON, 'utf-8');
  return JSON.parse(raw);
}

// A later edit can be a license-only frontmatter change, invisible on the page.
// Keep dates for unmodified introductions only. Name-status needs no historical
// blob downloads in the production blob:none checkout.
export function readSkillDates(skills, cwd = path.join(ROOT_DIR, '../..')) {
  const sources = new Map(skills
    .filter(skill => skill.id && /^skills\/(?:[A-Za-z0-9._-]+\/)*[A-Za-z0-9._-]+$/.test(skill.path)
      && skill.path.split('/').at(-1) === skill.id)
    .map(skill => [skill.id, skill.path + '/SKILL.md']));
  if (!sources.size) return {};
  const git = (...args) => execFileSync('git', args, {
    cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 16 * 1024 * 1024,
  });
  const spec = ':(glob)skills/**/SKILL.md';
  try {
    if (git('rev-parse', '--is-shallow-repository').trim() !== 'false') return {};
    const dirty = git('diff', '--name-only', '--no-renames', '-z', 'HEAD', '--', spec);
    for (const filename of dirty.split('\0')) sources.delete(filename.split('/').at(-2));
    const history = git('log', '--first-parent', '--diff-merges=first-parent', '--no-renames', '--format=%x00%cs',
      '--name-status', '-z', 'HEAD', '--', spec).split('\0');
    const dates = {};
    let day;
    for (let i = 0; i < history.length - 1; i += 2) {
      const field = history[i].trim();
      const value = history[i + 1];
      if (!field) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return {};
        day = value;
      } else {
        const id = value.split('/').at(-2);
        const route = '/skill/' + normalizeSkillId(id) + '/';
        // A move to another directory with the same public ID is ambiguous.
        if (field === 'A' && sources.get(id) === value) dates[route] = day;
        else delete dates[route];
        sources.delete(id);
      }
    }
    return dates;
  } catch {
    // Source archives have no Git history. Do not substitute date_added or today.
    console.warn('Sitemap omits skill dates because Git history could not be read.');
    return {};
  }
}

export function buildSitemap(skills, topCount = skills?.length, baseUrl = SITE_URL) {
  const topSkillPaths = selectTopSkillEntries(skills, topCount);
  const landingPaths = getSeoLandingPaths();
  return generateSitemapXml({
    baseUrl,
    modifiedByPath: {
      ...readSkillDates(skills),
      ...Object.fromEntries(Object.entries(getDocsMetadata()).map(([slug, meta]) => [
        toIndexableRoutePath(`/docs/${slug}/`), meta.modified?.slice(0, 10) ?? null,
      ])),
    },
    paths: [
      '/',
      ...locales.flatMap(locale => routes.map(route => localizedPath(locale, route))),
      toIndexableRoutePath('/core'),
      toIndexableRoutePath('/directory'),
      toIndexableRoutePath('/workbench'),
      toIndexableRoutePath('/research'),
      toIndexableRoutePath('/plugins'),
      ...JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src/data/informationPages.json'), 'utf8')).map((page) => page.path),
      '/docs/',
      ...JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src/data/docs.json'), 'utf8')).map((doc) => `/docs/${doc.slug}/`),
      ...landingPaths,
      ...topSkillPaths.map(toIndexableRoutePath),
    ],
  });
}

// A shallow deployment cannot reconstruct page dates. A sealed release has
// already computed them using the complete history in the preparation clone.
export function releaseSitemap(generated, root, env) {
  if (env.VERCEL !== '1' || env.VERCEL_ENV !== 'production' || env.VERCEL_GIT_COMMIT_REF !== 'main'
      || env.VERCEL_GIT_REPO_OWNER + '/' + env.VERCEL_GIT_REPO_SLUG !== 'sickn33/agentic-awesome-skills'
      || !/^[a-f0-9]{40}$/.test(env.VERCEL_GIT_COMMIT_SHA) || generated.includes('<lastmod>')) return generated;
  const git = (...args) => execFileSync('git', args, {
    cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
  try {
    if (git('rev-parse', '--is-shallow-repository') !== 'true'
        || git('rev-parse', 'HEAD') !== env.VERCEL_GIT_COMMIT_SHA) return generated;
    distribution.verify(root);
    const sealed = fs.readFileSync(path.join(root, 'apps/web-app/public/sitemap.xml'), 'utf8');
    const withoutDates = sealed.replace(/\n    <lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g, '');
    if (withoutDates === generated) return sealed;
  } catch {
    // An unsealed site patch has no release authority, even at the same version.
    console.warn('Sitemap dates unavailable for this checkout. Keeping only proven dates.');
  }
  return generated;
}

function writeSitemap() {
  const skills = readSkillsCatalog();
  const xml = releaseSitemap(buildSitemap(skills), path.resolve(ROOT_DIR, '../..'), process.env);
  console.log(`Sitemap has ${xml.match(/<lastmod>/g)?.length ?? 0} source dates for ${xml.match(/<loc>/g)?.length ?? 0} pages.`);
  fs.writeFileSync(OUTPUT_PATH, xml, 'utf-8');
  console.log(`sitemap.xml generated at ${OUTPUT_PATH}`);
}

if (process.argv[1] && process.argv[1].endsWith('generate-sitemap.js')) {
  writeSitemap();
}
