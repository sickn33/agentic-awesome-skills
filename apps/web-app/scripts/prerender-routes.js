import './locale-data.js';
import { alternates, locales, localizedPath, pageCopy, parseRoute, routes, schema, translate } from '../src/i18n/locales.js';
import { SkillAnswer, SkillComparison } from '../src/utils/skillAnswers.js';
import { skillGraph } from './skill-graph.js';
import { categoryNeighbors, relatedTopics, siblingTopics, curatedSkills as getCuratedSkillsForLandingPage, packLinks, skillLinks } from '../src/utils/topicLinks.js';
import { catalogMetadata, guideTitle, informationMetadata } from '../src/utils/pageMetadata.js';
import { buildSimilarSkills, relatedTask } from '../src/utils/similarSkills.js';
import { webSkillSources } from './web-skill-sources.js';
import { CoreComparison } from '../src/utils/coreComparison.js';
import { buildResearchRoute } from './research.js';
import { guideSkillId, skillCatalogId, skillSourcePath } from '../src/utils/releaseLinks.js';
import { skillPageSchema, buildSkillDescription, exampleForSkill } from '../src/utils/skillDescription.js';
import { buildFaqItems } from '../src/utils/catalogFaq.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectTopSkillEntries, skillIdCollator } from './generate-sitemap.js';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Markdown from 'react-markdown';
import { getDocsMetadata } from './docs-metadata.js';
import { reviewedTargets } from '../src/utils/skillReferences.js';
import { remarkHeadings } from '../src/utils/markdownHeadings.js';
import remarkGfm from 'remark-gfm';
import { renderSkillRoutes } from './skill-body-pool.js';
import { setRootFallback } from './render-skill-body.js';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GITHUB_RELEASES_URL = 'https://github.com/sickn33/agentic-awesome-skills/releases';
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const TEMPLATE_PATH = path.join(DIST_DIR, 'index.html');
const SKILLS_PATH = path.join(PUBLIC_DIR, 'skills.json');
const SEO_LANDING_PAGES_PATH = path.join(ROOT_DIR, 'src', 'data', 'seoLandingPages.json');
const guideActions = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src/data/guideActions.json'), 'utf8'));
const projectIdentity = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src/data/projectIdentity.json'), 'utf8'));

const HOME_CATALOG_COUNT_FALLBACK = 1969;
const PRERENDER_SOCIAL_IMAGE = 'social-card.png';
const SITE_NAME = 'Agentic Awesome Skills';
const REPOSITORY_URL = 'https://github.com/sickn33/agentic-awesome-skills';
const HOSTED_CATALOG_URL = 'https://aaskills.tech/';
function parseCount(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? Math.max(parsed, 0) : fallback;
}

function getSiteBaseUrl() {
  const seoSiteUrl = (process.env.SEO_SITE_URL || '').trim().replace(/\/+$/, '');
  if (seoSiteUrl) {
    return seoSiteUrl;
  }

  return HOSTED_CATALOG_URL.replace(/\/+$/, '');
}

function normalizeRoute(routePath) {
  const withLeadingSlash = routePath.startsWith('/') ? routePath : `/${routePath}`;
  return withLeadingSlash === '//' ? '/' : withLeadingSlash;
}

function routeToUrl(routePath, siteBaseUrl) {
  const normalizedRoute = normalizeRoute(routePath);
  const normalizedBase = siteBaseUrl.replace(/\/+$/, '');
  const indexableRoute = normalizedRoute === '/' || normalizedRoute.endsWith('/')
    ? normalizedRoute
    : `${normalizedRoute}/`;
  return `${normalizedBase}${indexableRoute}`;
}

function routeToFilePath(routePath) {
  if (routePath === '/') {
    return path.join(DIST_DIR, 'index.html');
  }

  const normalized = normalizeRoute(routePath).replace(/^\//, '');
  const segments = normalized.split('/').filter(Boolean);

  return path.join(DIST_DIR, ...segments, 'index.html');
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeScriptJson(value) {
  return String(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

function removeExistingJsonLdScripts(html) {
  const marker = 'data-seo-jsonld="true"';
  let remaining = html;
  let lowered = html.toLowerCase();

  while (true) {
    const markerIndex = lowered.indexOf(marker);
    if (markerIndex === -1) {
      return remaining;
    }

    const openTagStart = lowered.lastIndexOf('<script', markerIndex);
    if (openTagStart === -1) {
      return remaining;
    }

    const openTagEnd = lowered.indexOf('>', markerIndex);
    if (openTagEnd === -1) {
      return remaining;
    }

    const closeTagStart = lowered.indexOf('</script', openTagEnd + 1);
    if (closeTagStart === -1) {
      return remaining;
    }

    const closeTagEnd = lowered.indexOf('>', closeTagStart + 8);
    if (closeTagEnd === -1) {
      return remaining;
    }

    remaining = `${remaining.slice(0, openTagStart)}${remaining.slice(closeTagEnd + 1)}`;
    lowered = remaining.toLowerCase();
  }
}

function replaceHtmlTag(html, pattern, replacement, insertionPoint) {
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }

  return html.replace(insertionPoint, `${replacement}\n${insertionPoint}`);
}

function setMetaTag(html, attributeName, attributeValue, content) {
  const attributeEscaped = escapeRegExp(attributeValue);
  const pattern = new RegExp(`<meta\\s+[^>]*${attributeName}=["']${attributeEscaped}["'][^>]*>`, 'i');
  const replacement = `<meta ${attributeName}="${attributeValue}" content="${escapeHtml(content)}" />`;
  return replaceHtmlTag(html, pattern, replacement, '</head>');
}

function setLinkTag(html, relation, href) {
  const pattern = new RegExp(`<link\\s+[^>]*rel=["']${escapeRegExp(relation)}["'][^>]*>`, 'i');
  const replacement = `<link rel="${relation}" href="${escapeHtml(href)}" />`;
  return replaceHtmlTag(html, pattern, replacement, '</head>');
}

function setTitleTag(html, title) {
  const pattern = /<title[^>]*>[\s\S]*?<\/title>/i;
  const replacement = `<title>${escapeHtml(title)}</title>`;
  return replaceHtmlTag(html, pattern, replacement, '</head>');
}

function setJsonLdTag(html, payload) {
  const cleaned = removeExistingJsonLdScripts(html);
  const tag = `<script type="application/ld+json" data-seo-jsonld="true">${escapeScriptJson(JSON.stringify(payload))}</script>`;
  return cleaned.replace('</head>', `\n${tag}\n</head>`);
}

function safeText(value) {
  return String(value || '').trim();
}

function buildStaticLinkList(links) {
  return links
    .map((link) => `<li><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a></li>`)
    .join('');
}

function buildPrerenderFallback({ heading, answer, links }) {
  const items = buildStaticLinkList(links);

  return [
    '<main data-prerender-fallback="true">',
    `<h1>${escapeHtml(heading)}</h1>`,
    answer,
    items ? `<nav aria-label="Related topic guides"><ul>${items}</ul></nav>` : '',
    '</main>',
  ].join('');
}

export function buildLandingFallback({ siteBaseUrl, catalogCount }) {
  const links = [
    { href: routeToUrl('/aas-core', siteBaseUrl), label: 'Get started with AAS Core' },
    { href: routeToUrl('/docs/codex-cli-skills', siteBaseUrl), label: 'Codex skills' },
    { href: routeToUrl('/docs/plugins', siteBaseUrl), label: 'Codex plugins' },
    { href: routeToUrl('/plugins/aas-core', siteBaseUrl), label: 'AAS Core plugin for Codex and ChatGPT' },
    { href: routeToUrl('/docs/claude-code-skills', siteBaseUrl), label: 'Claude Code setup' },
    { href: routeToUrl('/core', siteBaseUrl), label: 'Explore the skill catalog' },
    { href: routeToUrl('/docs/aas-core', siteBaseUrl), label: 'Core, CLI and MCP reference' },
    { href: routeToUrl('/contribute', siteBaseUrl), label: 'Support and contribute' },
    { href: 'https://bf16.ai/?ref=waktwvfb', label: 'Inference supported by bf16.ai' },
    { href: routeToUrl('/changelog', siteBaseUrl), label: 'Changelog' },
  ];
  const identityLinks = projectIdentity.links.map((link) => ({
    ...link,
    href: link.href.startsWith('/') ? routeToUrl(link.href, siteBaseUrl) : link.href,
  }));
  return `<main data-prerender-fallback="true"><h1>Agentic Awesome Skills</h1><section aria-labelledby="identity-title"><h2 id="identity-title">About ${escapeHtml(projectIdentity.name)}</h2><p>${escapeHtml(projectIdentity.description)}</p><p>${escapeHtml(projectIdentity.licenseSummary)}</p><p>${escapeHtml(projectIdentity.nextStep)}</p><nav aria-label="Project and installation"><ul>${buildStaticLinkList(identityLinks)}</ul></nav></section><h2>Reusable skills for your AI coding agent.</h2><p>Explore ${catalogCount.toLocaleString('en-US')} reusable SKILL.md playbooks for Claude Code, Codex, Cursor and other coding agents. Set up AAS Core from a GitHub release checkout so your agent can inspect the complete catalog, record its selection and preview a plan locally.</p><section id="recorded-example"><h2>Recorded example · Preview only</h2><p>Review an MCP contract. The agent chooses exact IDs; Core records and validates the choice. Review the plan before any separate installation.</p></section><section id="get-started"><h2>Start with your agent</h2><nav>${buildStaticLinkList(links)}</nav></section></main>`;
}

function buildHomeFallback({ landingPages, siteBaseUrl, skills }) {
  const links = [
    { href: routeToUrl('/directory', siteBaseUrl), label: 'Browse all skills A–Z' },
    { href: routeToUrl('/docs/choosing-agent-skills', siteBaseUrl), label: 'Compare a few candidates' },
    { href: routeToUrl('/docs/marketing-skills', siteBaseUrl), label: 'Choose a writing skill or diagnose a signup problem' },
    { href: routeToUrl('/docs/nextjs-app-router-code-review', siteBaseUrl), label: 'Review a Next.js route and its cache behavior' },
    { href: routeToUrl('/docs/walkthrough', siteBaseUrl), label: 'Follow a setup walkthrough' },
    { href: routeToUrl('/docs/faq', siteBaseUrl), label: 'Check installation and usage questions' },
    { href: routeToUrl('/research', siteBaseUrl), label: 'See catalog statistics and methods' },
    { href: routeToUrl('/workbench', siteBaseUrl), label: 'Review an AAS stack and plan' },
    { href: routeToUrl('/plugins', siteBaseUrl), label: 'Compare specialized plugin packs' },
    ...landingPages.filter((page) => page.slug).map((page) => ({
      href: routeToUrl(`/topics/${encodeURIComponent(page.slug)}`, siteBaseUrl),
      label: page.h1,
    })),
  ];

  return [
    '<main data-prerender-fallback="true">',
    '<h1>Find the skills for your next project.</h1>',

    '<p>Explore reusable playbooks, inspect requirements and sources, and compare candidates.</p>',
    `<p>Let your agent choose with <a href="${escapeHtml(routeToUrl('/aas-core', siteBaseUrl))}">AAS Core</a>.</p>`,
    `<nav aria-label="Catalog hubs"><ul>${buildStaticLinkList(links)}</ul></nav>`,
    `<section aria-label="Catalog questions">${buildFaqItems(`${skills.length.toLocaleString('en-US')}+`).map((item) => `<h2>${escapeHtml(item.question)}</h2><p>${escapeHtml(item.answer)}</p>`).join('')}</section>`,
    '</main>',
  ].join('');
}

export function buildPluginsFallback({ bundles, siteBaseUrl }) {
  const packs = bundles.map((bundle) => {
    const skills = bundle.skills.map((skill) => ({
      href: routeToUrl(`/skill/${encodeURIComponent(skillCatalogId(skill.id))}`, siteBaseUrl),
      label: skill.id,
    }));
    return `<section data-plugin-pack="${escapeHtml(bundle.id)}"><h2>${escapeHtml(bundle.name)}</h2><p>${escapeHtml(bundle.description)}</p><p>Pack ID: <code>${escapeHtml(bundle.id)}</code></p><h3>Included skills</h3><ul>${buildStaticLinkList(skills)}</ul></section>`;
  });
  return `<main data-prerender-fallback="true"><h1>AAS Packs</h1><p>Install related skills as one pack.</p><p>${bundles.length.toLocaleString('en-US')} packs. Browse packs and their included skills.</p><a href="${escapeHtml(routeToUrl('/docs/plugins', siteBaseUrl))}">Installation guide</a><p>Compare individual skills with the <a href="${escapeHtml(routeToUrl('/plugins/aas-core', siteBaseUrl))}">AAS Core plugin for Codex and ChatGPT</a>.</p>${packs.join('')}<section><h2>Using your pack</h2><p>Install it in a compatible agent, then give the agent a task. External tools and services need their own setup.</p><a href="${escapeHtml(routeToUrl('/aas-core', siteBaseUrl))}">Explore AAS Core</a><a href="${escapeHtml(routeToUrl('/core', siteBaseUrl))}">Browse all skills</a></section></main>`;
}

export function buildWorkbenchFallback({ siteBaseUrl }) {
  return `<main data-prerender-fallback="true"><h1>Review what your agent selected.</h1><p>Review the exact skills, project profile and proposed changes saved by your agent. Import <code>aas-stack.json</code>, an immutable CLI plan, and optional selection evidence.</p><p>Imports stay in memory. Enable JavaScript to import and review artifacts in this browser.</p><section><h2>Need a stack to review?</h2><ol><li><a href="${escapeHtml(routeToUrl('/core', siteBaseUrl))}">Compare skills in the catalog</a> and copy an agent brief with your goal and target.</li><li>Give the brief to your coding agent with AAS MCP configured. Let it inspect your project and select exact IDs; review its choices before saving <code>aas-stack.json</code>.</li><li>Validate the manifest and generate a preview plan with the CLI, then import both files and optional <code>aas-selection-evidence.json</code>.</li></ol><a href="${escapeHtml(routeToUrl('/docs/aas-core', siteBaseUrl))}#validate-and-preview-the-plan">Validation and preview commands</a></section><section id="recorded-review"><h2>Explore a recorded review</h2><p>Enable JavaScript to load the example, or inspect its files on GitHub.</p><a href="${REPOSITORY_URL}/tree/main/docs/examples/workflows/mcp-contract">View the recorded project</a></section><section><h2>Review surface, not an installer</h2><p>This page cannot install, apply, share, or persist an imported artifact. Files are read only after you select them. Digests check artifact consistency, not author identity or skill suitability; catalog bytes are not downloaded.</p></section></main>`;
}

function buildTopicFallback({ page, landingPages, curatedSkills, siteBaseUrl, editorialBundles }) {
  const actions = page.links.map(({ label, to, href }) => ({
    label, href: to ? routeToUrl(to, siteBaseUrl) : href,
  }));
  for (const link of packLinks(editorialBundles, page.packIds || [])) {
    actions.push({ label: link.label, href: new URL(link.to.slice(1), siteBaseUrl.replace(/\/+$/, '') + '/').href });
  }
  actions.push({ label: 'Search all skills', href: routeToUrl('/core', siteBaseUrl) });
  const skillLinks = curatedSkills.map((skill) => ({
    href: routeToUrl(`/skill/${encodeURIComponent(skill.id)}`, siteBaseUrl),
    label: `@${safeText(skill.name) || safeText(skill.id)}`,
  }));
  const relatedLinks = siblingTopics(landingPages, page)
    .map((landing) => ({
      href: routeToUrl(`/topics/${encodeURIComponent(landing.slug)}`, siteBaseUrl),
      label: landing.h1,
    }));

  const sections = (Array.isArray(page.sections) ? page.sections : [])
    .map((section) => `<section><h2>${escapeHtml(section.heading)}</h2><p>${escapeHtml(section.body)}</p></section>`)
    .join('');

  return [
    '<main data-prerender-fallback="true">',
    `<h1>${escapeHtml(page.h1)}</h1>`,
    `<p>${escapeHtml(page.summary)}</p>`,
    `<nav aria-label="Get started"><ul>${buildStaticLinkList(actions)}</ul></nav>`,
    sections,
    skillLinks.length > 0 ? `<nav aria-label="Recommended skills"><h2>Recommended skills</h2><ul>${buildStaticLinkList(skillLinks)}</ul></nav>` : '',
    `<nav aria-label="Related topic guides"><h2>Related topic guides</h2><ul>${buildStaticLinkList(relatedLinks)}</ul></nav>`,
    '</main>',
  ].join('');
}

async function buildSkillFallback({ skill, landingPages, siteBaseUrl, skillMap, sourceCommits, comparisons, neighbors, editorialBundles }, renderSkillBody) {
  const relatedLinks = relatedTopics(landingPages, skill).map((page) => ({
    href: routeToUrl(`/topics/${encodeURIComponent(page.slug)}`, siteBaseUrl),
    label: page.h1,
  }));

  const sourcePath = path.resolve(ROOT_DIR, '../..', skill.path, 'SKILL.md');
  const skillsRoot = path.resolve(ROOT_DIR, '../../skills') + path.sep;
  if (!fs.realpathSync(sourcePath).startsWith(skillsRoot)) throw new Error(`Skill source outside catalog: ${skill.id}`);
  const markdown = await fs.promises.readFile(sourcePath, 'utf8');
  const catalog = reviewedTargets(skill.id, skillMap);
  const alternative = relatedTask(skill.id, skillMap);
  const adjacent = (neighbors.get(skill.id) || []).filter(id => id !== alternative?.id
    && !catalog.has(id) && !comparisons.get(skill.id).some(item => item.id === id));
  const example = exampleForSkill(skill.id);
  const comparison = renderToStaticMarkup(createElement(SkillComparison, {
    skill, alternatives: comparisons.get(skill.id),
    renderLink: entry => createElement('a', { href: routeToUrl('/skill/' + encodeURIComponent(entry.id), siteBaseUrl) }, '@' + entry.name),
  }));
  const body = await renderSkillBody(markdown, skill.path, routeToUrl(`/skill/${encodeURIComponent(skill.id)}`, siteBaseUrl), catalog, sourceCommits[skillSourcePath(skill.path)]);
  return buildPrerenderFallback({
    heading: `@${safeText(skill.name) || safeText(skill.id) || 'Skill'}`,
    answer: renderToStaticMarkup(createElement(SkillAnswer, { skill })),
    links: [
      { href: routeToUrl('/directory', siteBaseUrl), label: 'All skills A–Z' },
      ...(alternative ? [{ href: routeToUrl('/skill/' + alternative.id, siteBaseUrl), label: alternative.label }] : []),
      { href: routeToUrl('/aas-core', siteBaseUrl) + '#connect', label: 'AAS Core selection' },
      ...skillLinks(editorialBundles, skill).map(link => ({
        label: link.label, href: new URL(link.to.slice(1), siteBaseUrl.replace(/\/+$/, '') + '/').href,
      })),
      ...(example
        ? [{ href: new URL(example.path.slice(1), siteBaseUrl.replace(/\/+$/, '') + '/').href, label: example.label }]
        : []),
      ...relatedLinks,
      ...adjacent.map(id => ({
        href: routeToUrl('/skill/' + encodeURIComponent(id), siteBaseUrl),
        label: 'In this category A–Z · @' + id,
      })),
    ],
  }).replace('</main>', () => `<article class="markdown-body">${body}</article>${comparison}</main>`);
}

function buildLandingMeta({ catalogCount, imageUrl, canonicalUrl }) {
  const visibleCount = Math.max(catalogCount, 0);
  const formattedCount = visibleCount > 0
    ? visibleCount.toLocaleString('en-US')
    : HOME_CATALOG_COUNT_FALLBACK.toLocaleString('en-US');
  const countLabel = `${formattedCount}+`;
  const title = 'Agentic Awesome Skills | AI Skills & AAS Core';
  const description = `Browse the catalog of ${countLabel} reusable skills for Codex, Claude Code, Cursor and Gemini CLI. AAS Core previews a plan from a GitHub release checkout.`;
  const catalogBaseUrl = canonicalUrl.replace(/\/$/, '');

  return {
    title,
    description,
    canonicalUrl,
    ogTitle: title,
    ogDescription: description,
    ogImage: imageUrl,
    twitterCard: 'summary_large_image',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: SITE_NAME,
        description,
        url: canonicalUrl,
        sameAs: REPOSITORY_URL,
        isPartOf: {
          '@type': 'WebSite',
          name: SITE_NAME,
          url: catalogBaseUrl,
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': `${REPOSITORY_URL}#organization`,
        name: SITE_NAME,
        url: REPOSITORY_URL,
        sameAs: [
          'https://x.com/AASkills_',
          GITHUB_RELEASES_URL,
          HOSTED_CATALOG_URL,
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        alternateName: projectIdentity.alternateName,
        url: catalogBaseUrl,
        sameAs: REPOSITORY_URL,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareSourceCode',
        name: SITE_NAME,
        alternateName: projectIdentity.alternateName,
        description,
        url: REPOSITORY_URL,
        sameAs: [...new Set([canonicalUrl, HOSTED_CATALOG_URL, GITHUB_RELEASES_URL])],
        mainEntityOfPage: canonicalUrl,
        codeRepository: REPOSITORY_URL,
        applicationCategory: 'DeveloperApplication',
        isAccessibleForFree: true,
      },
    ],
  };
}

function buildHomeMeta({ catalogCount, imageUrl, canonicalUrl }) {
  const visibleCount = Math.max(catalogCount, HOME_CATALOG_COUNT_FALLBACK);
  const formattedCount = visibleCount.toLocaleString('en-US');
  const { title, description } = catalogMetadata(visibleCount);
  const catalogBaseUrl = canonicalUrl.replace(/\/core\/?$/, '/').replace(/\/$/, '');
  const sourceCodeEntity = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: SITE_NAME,
    description: `Set up the AAS Core preview from a GitHub release checkout. The local MCP and CLI support agent-owned selection, validation and planning for ${formattedCount}+ agentic skills.`,
    url: REPOSITORY_URL,
    sameAs: [...new Set([
      canonicalUrl,
      HOSTED_CATALOG_URL,
      GITHUB_RELEASES_URL,
    ])],
    mainEntityOfPage: canonicalUrl,
    codeRepository: REPOSITORY_URL,
    applicationCategory: 'DeveloperApplication',
    keywords: [
      'AI coding assistant skills',
      'Claude Code skills',
      'Codex CLI skills',
      'Cursor skills',
      'Gemini CLI skills',
      'Antigravity skills',
      'Antigravity CLI skills',
      'GitHub AI skills repository',
      'AI agent skills GitHub',
      'AAS Core',
      'agent-selected skill stack',
      'agent stack',
      'Model Context Protocol',
      'specialized plugins',
      'SKILL.md',
    ],
    isAccessibleForFree: true,
    programmingLanguage: {
      '@type': 'ComputerLanguage',
      name: 'Markdown',
      url: 'https://en.wikipedia.org/wiki/Markdown',
    },
    license: `${REPOSITORY_URL}/blob/main/LICENSE`,
  };

  return {
    title,
    description,
    canonicalUrl,
    ogTitle: title,
    ogDescription: description,
    ogImage: imageUrl,
    twitterCard: 'summary_large_image',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: SITE_NAME,
        description,
        url: canonicalUrl,
        sameAs: REPOSITORY_URL,
        about: sourceCodeEntity,
        isPartOf: {
          '@type': 'WebSite',
          name: SITE_NAME,
          url: catalogBaseUrl,
        },
        mainEntity: {
          '@type': 'ItemList',
          name: `${SITE_NAME} catalog`,
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': `${REPOSITORY_URL}#organization`,
        name: SITE_NAME,
        url: REPOSITORY_URL,
        sameAs: [
          'https://x.com/AASkills_',
          GITHUB_RELEASES_URL,
          HOSTED_CATALOG_URL,
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        url: catalogBaseUrl,
        sameAs: REPOSITORY_URL,
        inLanguage: 'en',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${catalogBaseUrl}/core/?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      sourceCodeEntity,
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        url: canonicalUrl,
        mainEntity: buildFaqItems(`${formattedCount}+`).map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  };
}

export function buildSkillMeta({ skill, imageUrl, canonicalUrl }) {
  const safeName = safeText(skill.name) || 'Unnamed skill';
  const title = `${safeName} | ${SITE_NAME}`;
  const description = buildSkillDescription(skill);

  return {
    title,
    description,
    canonicalUrl,
    ogTitle: `@${safeName} | ${SITE_NAME}`,
    ogDescription: description,
    ogImage: imageUrl,
    twitterCard: 'summary',
    jsonLd: skillPageSchema(skill, canonicalUrl),
  };
}

function buildPluginsMeta({ pluginCount, imageUrl, canonicalUrl }) {
  const countLabel = pluginCount > 0 ? `${pluginCount.toLocaleString('en-US')} ` : '';
  const description = `Compare ${countLabel}specialized plugin packs for coding, design, data and automation. Explore included skills, scope and installation guides.`;

  return {
    title: `AAS Specialized Plugins | ${countLabel}AI coding workflow packs`,
    description,
    canonicalUrl,
    ogTitle: 'AAS Specialized Plugins | AI coding workflow packs',
    ogDescription: description,
    ogImage: imageUrl,
    twitterCard: 'summary_large_image',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'AAS Specialized Plugins',
        description,
        url: canonicalUrl,
        isPartOf: {
          '@type': 'WebSite',
          name: SITE_NAME,
          url: canonicalUrl.replace(/\/plugins\/?$/, ''),
          sameAs: REPOSITORY_URL,
        },
        mainEntity: {
          '@type': 'ItemList',
          name: 'AAS specialized plugin packs',
          numberOfItems: pluginCount,
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': `${REPOSITORY_URL}#organization`,
        name: SITE_NAME,
        url: REPOSITORY_URL,
      },
    ],
  };
}

function buildWorkbenchMeta({ imageUrl, canonicalUrl }) {
  const title = 'AAS Core Stack Review | Agentic Awesome Skills';
  const description = 'Review an AAS Core stack manifest and immutable preview plan locally in your browser. Imports stay in memory and cannot install or apply changes.';
  const catalogBaseUrl = canonicalUrl.replace(/\/workbench\/?$/, '');
  const catalogRootUrl = `${catalogBaseUrl}/`;
  const sourceCodeEntity = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: SITE_NAME,
    description: 'Canonical source for AAS Core, its local MCP and CLI, and the supporting skills catalog and registry evidence.',
    url: REPOSITORY_URL,
    sameAs: [canonicalUrl, catalogRootUrl, GITHUB_RELEASES_URL],
    mainEntityOfPage: canonicalUrl,
    codeRepository: REPOSITORY_URL,
    applicationCategory: 'DeveloperApplication',
    isAccessibleForFree: true,
    license: `${REPOSITORY_URL}/blob/main/LICENSE`,
  };

  return {
    title,
    description,
    canonicalUrl,
    ogTitle: title,
    ogDescription: description,
    ogImage: imageUrl,
    twitterCard: 'summary_large_image',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Agentic Awesome Skills Workbench',
        headline: 'Review what your agent selected',
        description,
        url: canonicalUrl,
        mainEntityOfPage: canonicalUrl,
        isPartOf: {
          '@type': 'WebSite',
          name: SITE_NAME,
          url: catalogBaseUrl,
          sameAs: REPOSITORY_URL,
        },
        about: sourceCodeEntity,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: catalogRootUrl },
          { '@type': 'ListItem', position: 2, name: 'Skill Workbench', item: canonicalUrl },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': `${REPOSITORY_URL}#organization`,
        name: SITE_NAME,
        url: REPOSITORY_URL,
        sameAs: [
          'https://x.com/AASkills_',
          GITHUB_RELEASES_URL,
          catalogRootUrl,
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        url: catalogBaseUrl,
        sameAs: REPOSITORY_URL,
        inLanguage: 'en',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${catalogBaseUrl}/core/?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      sourceCodeEntity,
    ],
  };
}

function buildTopicLandingMeta({ page, featuredSkills = [], imageUrl, canonicalUrl }) {
  const catalogBaseUrl = canonicalUrl.replace(/\/topics\/[^/]+\/?$/, '');
  const keywords = Array.isArray(page.keywords) ? page.keywords.join(', ') : '';
  const sourceCodeEntity = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: SITE_NAME,
    description: 'Set up the AAS Core preview from a GitHub release checkout for local catalog access, agent-owned selection and plan preview.',
    url: REPOSITORY_URL,
    sameAs: [...new Set([
      canonicalUrl,
      HOSTED_CATALOG_URL,
      GITHUB_RELEASES_URL,
    ])],
    mainEntityOfPage: canonicalUrl,
    codeRepository: REPOSITORY_URL,
    applicationCategory: 'DeveloperApplication',
    keywords: [
      ...(Array.isArray(page.keywords) ? page.keywords : []),
      'specialized plugins',
      'SKILL.md',
    ],
    isAccessibleForFree: true,
    programmingLanguage: {
      '@type': 'ComputerLanguage',
      name: 'Markdown',
      url: 'https://en.wikipedia.org/wiki/Markdown',
    },
    license: `${REPOSITORY_URL}/blob/main/LICENSE`,
  };

  return {
    title: page.title,
    description: page.description,
    canonicalUrl,
    ogTitle: page.title,
    ogDescription: page.description,
    ogImage: imageUrl,
    twitterCard: 'summary_large_image',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: page.h1,
        headline: page.h1,
        description: page.description,
        url: canonicalUrl,
        isPartOf: {
          '@type': 'WebSite',
          name: SITE_NAME,
          url: catalogBaseUrl,
          sameAs: REPOSITORY_URL,
        },
        about: sourceCodeEntity,
        keywords,
        mainEntity: {
          '@type': 'ItemList',
          name: `${page.eyebrow} recommended skills`,
          numberOfItems: featuredSkills.length || (Array.isArray(page.sections) ? page.sections.length : 0),
          itemListElement: featuredSkills.length > 0
            ? featuredSkills.map((skill, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: safeText(skill.name) || safeText(skill.id),
              description: safeText(skill.description),
              url: routeToUrl(`/skill/${encodeURIComponent(skill.id)}`, catalogBaseUrl),
            }))
            : (Array.isArray(page.sections) ? page.sections.map((section, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: section.heading,
              description: section.body,
            })) : []),
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: SITE_NAME,
            item: HOSTED_CATALOG_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: page.h1,
            item: canonicalUrl,
          },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': `${REPOSITORY_URL}#organization`,
        name: SITE_NAME,
        url: REPOSITORY_URL,
        sameAs: [
          'https://x.com/AASkills_',
          GITHUB_RELEASES_URL,
          HOSTED_CATALOG_URL,
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        url: catalogBaseUrl,
        sameAs: REPOSITORY_URL,
        inLanguage: 'en',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${catalogBaseUrl}/core/?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      sourceCodeEntity,
    ],
  };
}

export function applySeoMeta(templateHtml, meta) {
  let output = templateHtml;
  const title = safeText(meta.title);
  const description = safeText(meta.description);
  const canonical = safeText(meta.canonicalUrl);
  const ogTitle = safeText(meta.ogTitle || title);
  const ogDescription = safeText(meta.ogDescription || description);
  const ogImage = safeText(meta.ogImage);

  output = setTitleTag(output, title);
  output = setMetaTag(output, 'name', 'description', description);
  output = setMetaTag(output, 'property', 'og:type', 'website');
  output = setMetaTag(output, 'property', 'og:title', ogTitle);
  output = setMetaTag(output, 'property', 'og:description', ogDescription);
  output = setMetaTag(output, 'property', 'og:site_name', SITE_NAME);
  output = setMetaTag(output, 'property', 'og:url', canonical);
  output = setMetaTag(output, 'name', 'twitter:card', safeText(meta.twitterCard || 'summary'));
  output = setMetaTag(output, 'name', 'twitter:title', ogTitle);
  output = setMetaTag(output, 'name', 'twitter:description', ogDescription);
  output = setMetaTag(output, 'name', 'twitter:image:alt', `${ogTitle} preview`);
  output = setMetaTag(output, 'property', 'og:image', ogImage);
  output = setMetaTag(output, 'name', 'twitter:image', ogImage);
  output = setLinkTag(output, 'canonical', canonical);
  output = setJsonLdTag(output, meta.jsonLd);
  return output;
}

// Apply the tag matching and insertion rules once for the repeated skill template.
export function compileSkillTemplate(template) {
  const keys = ['title', 'description', 'canonicalUrl', 'ogTitle', 'ogDescription', 'ogImage', 'twitterCard'];
  const slots = Object.fromEntries(keys.map((key) => [key, `__SEO_${key}__`]));
  const shell = applySeoMeta(template, { ...slots, jsonLd: '__SEO_jsonLd__' });
  const parts = shell.replace('"__SEO_jsonLd__"', '__SEO_jsonLd__').split(/__SEO_([a-zA-Z]+)__/g);
  return (meta) => {
    const json = escapeScriptJson(JSON.stringify(meta.jsonLd));
    // String.replace interprets dollar substitutions in the original tag setters.
    if (template.includes('__SEO_') || json.includes('$') || keys.some((key) => !meta[key] || meta[key].includes('$'))) {
      return applySeoMeta(template, meta);
    }
    const values = Object.fromEntries(keys.map((key) => [key, escapeHtml(safeText(meta[key]))]));
    values.jsonLd = json;
    let html = parts[0];
    for (let i = 1; i < parts.length; i += 2) {
      html += values[parts[i]] + parts[i + 1];
    }
    return html;
  };
}

async function writePrerenderedRoute(routePath, template, meta, fallbackHtml = '') {
  const filePath = routeToFilePath(routePath);
  const html = typeof template === 'function' ? template(meta) : applySeoMeta(template, meta);
  const page = parseRoute(routePath);
  let rendered = setRootFallback(html, fallbackHtml);
  if (page) {
    const base = meta.canonicalUrl.slice(0, -localizedPath(page.locale, page.route).length);
    const links = alternates(page.route).map(([lang, route]) =>
      `<link rel="alternate" hreflang="${lang}" href="${escapeHtml(routeToUrl(route, base))}" />`);
    rendered = rendered.replace('<html lang="en"', `<html lang="${page.locale}"`)
      .replace('</head>', () => links.join('\n') + '\n</head>');
  }
  await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
  await fs.promises.writeFile(filePath, rendered, 'utf-8');
}

function readCatalog() {
  if (!fs.existsSync(SKILLS_PATH)) {
    throw new Error(`Skills catalog not found at ${SKILLS_PATH}`);
  }

  const raw = fs.readFileSync(SKILLS_PATH, 'utf-8');
  const parsed = JSON.parse(raw);

  if (!Array.isArray(parsed)) {
    throw new Error('Skills catalog must be an array.');
  }

  return parsed;
}

function readSeoLandingPages() {
  if (!fs.existsSync(SEO_LANDING_PAGES_PATH)) {
    return [];
  }

  const raw = fs.readFileSync(SEO_LANDING_PAGES_PATH, 'utf-8');
  const parsed = JSON.parse(raw);

  if (!Array.isArray(parsed)) {
    throw new Error('SEO landing pages data must be an array.');
  }

  return parsed;
}

async function main() {
  if (!fs.existsSync(TEMPLATE_PATH)) {
    throw new Error(`Built index file not found at ${TEMPLATE_PATH}. Run npm run build before prerender.`);
  }

  const template = fs.readFileSync(TEMPLATE_PATH, 'utf-8');
  const skills = readCatalog();
  const landingPages = readSeoLandingPages();
  const siteBaseUrl = getSiteBaseUrl();
  const topCount = parseCount(process.env.PRERENDER_TOP_SKILL_COUNT || process.env.TOP_SKILL_COUNT, 180);
  const topSkillPaths = selectTopSkillEntries(skills, topCount);
  const findSimilar = buildSimilarSkills(skills);
  const { commit, updated } = webSkillSources(skills, JSON.parse(fs.readFileSync(path.join(ROOT_DIR, '../../package.json'), 'utf8')).version);
  const sourceCommits = Object.fromEntries(updated.map(dir => [skillSourcePath(dir), commit]));
  const skillMap = new Map(skills.map((skill) => [skill.id, skill]));
  const topSkillSet = new Set(topSkillPaths.map((routePath) => routePath.replace(/^\/skill\//, '')));
  const socialImage = `${siteBaseUrl.replace(/\/+$/, '')}/${PRERENDER_SOCIAL_IMAGE}`;
  const docs = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src/data/docs.json'), 'utf8'));
  const docsMetadata = getDocsMetadata();
  const socialGuides = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src/data/docs-social.json'), 'utf8'));
  const docsNavigation = `<nav aria-label="Documentation">${docs.map((doc) => `<p><a href="${escapeHtml(routeToUrl(`/docs/${doc.slug}`, siteBaseUrl))}">${escapeHtml(doc.title)}</a></p>`).join('')}</nav>`;
  const reader = [fs.readFileSync(path.join(DIST_DIR, 'llms.txt'), 'utf8').trim(),
    '## Selected guides', 'Original AAS writing is licensed under CC BY 4.0. Follow individual source notices. This reader excludes skill bundles.'];
  reader.push('## Catalog relationships', routeToUrl('/research', siteBaseUrl) + 'skill-graph.jsonld',
    ...landingPages.map(page => page.h1 + ' — ' + routeToUrl('/topics/' + page.slug, siteBaseUrl)));
  const selectedGuides = new Set(['choosing-agent-skills', 'marketing-skills', 'skills-vs-mcp-tools', 'aas-vs-skills-sh']);
  for (const doc of [null, ...docs]) {
    const metadata = doc ? docsMetadata[doc.slug] : null;
    const routePath = doc ? `/docs/${doc.slug}` : '/docs';
    const action = doc ? guideActions[doc.slug] : { href: '/aas-core/#connect', label: 'Connect AAS Core' };
    const next = action ? `<nav aria-label="Next step"><a href="${escapeHtml(new URL(action.href.slice(1), siteBaseUrl.replace(/\/+$/, '') + '/').href)}">${escapeHtml(action.label)}</a></nav>` : '';
    const title = guideTitle(doc);
    const content = doc ? fs.readFileSync(path.join(ROOT_DIR, `../../docs/users/${doc.slug}.md`), 'utf8') : '';
    if (doc && selectedGuides.has(doc.slug)) {
      const absolute = content.replace(/\]\(([a-z0-9-]+)\.md(#[^)]*)?\)/g, (_, slug, anchor = '') => {
        if (!docs.some(entry => entry.slug === slug)) throw new Error('Unpublished reader link: ' + slug);
        return '](' + routeToUrl('/docs/' + slug, siteBaseUrl) + anchor + ')';
      });
      reader.push('Source: ' + routeToUrl(routePath, siteBaseUrl), absolute.trim());
    }
    const sourceRoot = `${REPOSITORY_URL}/blob/${metadata?.commit || 'main'}/`;
    const fallback = doc ? renderToStaticMarkup(createElement(Markdown, {
      remarkPlugins: [remarkGfm, remarkHeadings],
      urlTransform: (url, key) => {
        if (key === 'href' && url.startsWith('#')) return `${routeToUrl(routePath, siteBaseUrl)}${url}`;
        if (/^https?:\/\//i.test(url) || (key === 'href' && /^mailto:/i.test(url))) return url;
        if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//') || url.includes('\\')) return '';
        const resolved = new URL(url, `${sourceRoot}docs/users/${doc.slug}.md`);
        if (!resolved.href.startsWith(sourceRoot)) return '';
        if (key === 'href' && resolved.pathname.endsWith('/')) {
          const id = guideSkillId(resolved);
          if (id && skillMap.has(id)) return routeToUrl('/skill/' + id, siteBaseUrl);
          return resolved.href.replace(`${REPOSITORY_URL}/blob/`, `${REPOSITORY_URL}/tree/`);
        }
        const match = resolved.pathname.match(/\/docs\/users\/([^/]+)\.md$/);
        if (key === 'href' && match && docs.some((entry) => entry.slug === match[1])) return `${routeToUrl(`/docs/${match[1]}`, siteBaseUrl)}${resolved.hash}`;
        return key === 'src' ? resolved.href.replace(`${REPOSITORY_URL}/blob/`, 'https://raw.githubusercontent.com/sickn33/agentic-awesome-skills/') : resolved.href;
      },
    }, content)) : `<h1>Documentation</h1><p>Start with AAS Core, explore integrations, and put your skills to work.</p>${docsNavigation}`;
    await writePrerenderedRoute(routePath, template, {
      title,
      description: doc ? doc.description : 'Find Agentic Awesome Skills setup guides, agent integrations, security guidance, and practical workflows. Learn how to discover, select, and use reusable skills.',
      canonicalUrl: routeToUrl(routePath, siteBaseUrl),
      ogImage: doc && socialGuides.includes(doc.slug) ? `${siteBaseUrl.replace(/\/+$/, '')}/social/docs/${doc.slug}.png` : socialImage,
      jsonLd: [{
        '@context': 'https://schema.org',
        '@type': doc ? ['WebPage', 'TechArticle'] : 'WebPage',
        name: title,
        headline: title,
        ...(metadata ? { dateModified: metadata.modified, version: metadata.commit } : {}),
        description: doc ? doc.description : 'Find Agentic Awesome Skills setup guides, agent integrations, security guidance, and practical workflows. Learn how to discover, select, and use reusable skills.',
        url: routeToUrl(routePath, siteBaseUrl),
        mainEntityOfPage: routeToUrl(routePath, siteBaseUrl),
      }, {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: routeToUrl('/', siteBaseUrl) },
          { '@type': 'ListItem', position: 2, name: 'Documentation', item: routeToUrl('/docs', siteBaseUrl) },
          ...(doc ? [{ '@type': 'ListItem', position: 3, name: doc.title, item: routeToUrl(routePath, siteBaseUrl) }] : []),
        ],
      }],
    }, `<main><a href="${escapeHtml(routeToUrl('/docs', siteBaseUrl))}">Documentation</a>${fallback}${next}</main>`);
  }

  const landingCanonical = routeToUrl('/', siteBaseUrl);
  const landingMeta = buildLandingMeta({
    catalogCount: skills.length,
    imageUrl: socialImage,
    canonicalUrl: landingCanonical,
  });
  await writePrerenderedRoute('/', template, landingMeta, buildLandingFallback({ siteBaseUrl, catalogCount: skills.length }));


  // Constant work per language. Never translate or duplicate the skill tree here.
  const navigation = ['Overview', 'Catalog', 'Packs', 'Docs', 'AAS Core'];
  for (const locale of locales) {
    const links = routes.map((route, i) => ({
      href: routeToUrl(localizedPath(locale, route), siteBaseUrl),
      label: translate(locale, navigation[i]),
    }));
    for (const route of routes) {
      const path = localizedPath(locale, route);
      const url = routeToUrl(path, siteBaseUrl);
      const { title, description, heading, subheading, detail } = pageCopy(locale, route, skills.length);
      const copy = [description, detail, ...(route === '/' ? [projectIdentity.description, projectIdentity.licenseSummary, projectIdentity.nextStep].map(text => translate(locale, text)) : [])];
      await writePrerenderedRoute(path, template, {
        title, description, canonicalUrl: url, ogImage: socialImage,
        jsonLd: [schema(locale, title, description, url)],
      }, `<main data-prerender-fallback="true"><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(copy[0])}</p><h2>${escapeHtml(subheading)}</h2>${copy.slice(1).map(text => '<p>' + escapeHtml(text) + '</p>').join('')}<nav>${buildStaticLinkList(links)}</nav></main>`);
    }
  }

  const homeCanonical = routeToUrl('/core', siteBaseUrl);
  const homeMeta = buildHomeMeta({
    catalogCount: skills.length,
    imageUrl: socialImage,
    canonicalUrl: homeCanonical,
  });
  await writePrerenderedRoute('/core', template, homeMeta, buildHomeFallback({ landingPages, siteBaseUrl, skills }));

  const directoryLinks = [...skills].sort((a, b) => a.id.localeCompare(b.id, 'en')).map((skill) => ({ href: routeToUrl(`/skill/${encodeURIComponent(skill.id)}`, siteBaseUrl), label: skill.id }));
  await writePrerenderedRoute('/directory', template, {
    title: 'All skills A–Z | Agentic Awesome Skills',
    description: 'Browse every Agentic Awesome Skills entry by ID. Open a skill to read its instructions, check requirements and find the original source before installing it.',
    canonicalUrl: routeToUrl('/directory', siteBaseUrl), ogImage: socialImage,
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'All skills A–Z', url: routeToUrl('/directory', siteBaseUrl) }],
  }, `<main><h1>All skills A–Z</h1><p>Browse every Agentic Awesome Skills entry by ID. Open a skill to read its instructions, check requirements and find the original source before installing it.</p><a href="${escapeHtml(homeCanonical)}">Search and filter the catalog</a><ul>${buildStaticLinkList(directoryLinks)}</ul></main>`);
  // Shared selections are client state, but their entry route must remain reachable.
  await writePrerenderedRoute('/share', setMetaTag(template, 'name', 'robots', 'noindex, follow'), { ...homeMeta, title: 'Shared skill selection | Agentic Awesome Skills', description: 'Inspect a shared skill selection and prepare a brief for your coding agent.', canonicalUrl: routeToUrl('/share', siteBaseUrl), jsonLd: [] }, '<main><h1>Shared skill selection</h1><p>Open the selection in the catalog.</p></main>');
  const notFound = setRootFallback(applySeoMeta(template, {
    title: 'Page not found | Agentic Awesome Skills', description: 'The requested catalog page does not exist.',
    canonicalUrl: routeToUrl('/404', siteBaseUrl), ogImage: socialImage, jsonLd: [],
  }), '<main><h1>Page not found</h1><p>The requested catalog page does not exist or has moved.</p><a href="' + escapeHtml(homeCanonical) + '">Browse skills</a></main>');
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), setMetaTag(notFound, 'name', 'robots', 'noindex, follow'));

  fs.writeFileSync(path.join(DIST_DIR, 'llms-full.txt'), reader.join('\n\n') + '\n');

  const research = buildResearchRoute({ siteBaseUrl, imageUrl: socialImage });
  await writePrerenderedRoute('/research', template, research.meta, research.fallback);

  const informationPages = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src/data/informationPages.json'), 'utf8'));
  for (const page of informationPages) {
    const action = page.action
      ? `<a href="${escapeHtml(page.action.href)}">${escapeHtml(page.action.label)}</a>`
      : '';
    const sectionIds = page.path === '/aas-core/' ? ['recorded-example', 'connect'] : [];
    const comparison = page.path === '/aas-core/'
      ? renderToStaticMarkup(createElement(CoreComparison, { base: siteBaseUrl })) : '';
    const fallback = `<main><p>${escapeHtml(page.title)}</p><h1>${escapeHtml(page.intro)}</h1><p>${escapeHtml(page.lede)}</p>${action}${comparison}${page.sections.map((section, index) => `<section id="section-${index}"><h2${sectionIds[index] ? ` id="${sectionIds[index]}"` : ''}>${escapeHtml(section.title)}</h2><p>${escapeHtml(section.body)}</p>${section.links.map((link) => `<a href="${escapeHtml(link.href.startsWith('/') ? new URL(link.href.slice(1), siteBaseUrl.replace(/\/+$/, '') + '/').href : link.href)}">${escapeHtml(link.label)}</a>`).join(' ')}</section>`).join('')}</main>`;
    await writePrerenderedRoute(page.path, template, {
      ...informationMetadata(page),
      canonicalUrl: routeToUrl(page.path, siteBaseUrl),
      ogImage: socialImage,
      jsonLd: [{
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: page.title,
        headline: page.title,
        description: page.description,
        url: routeToUrl(page.path, siteBaseUrl),
        mainEntityOfPage: routeToUrl(page.path, siteBaseUrl),
        isPartOf: {
          '@type': 'WebSite',
          name: SITE_NAME,
          url: siteBaseUrl,
        },
      }],
    }, fallback);
  }

  const editorialBundles = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, '../../data/editorial-bundles.json'), 'utf8')).bundles;
  const pluginsCanonical = routeToUrl('/plugins', siteBaseUrl);
  const pluginsMeta = buildPluginsMeta({
    pluginCount: editorialBundles.length,
    imageUrl: socialImage,
    canonicalUrl: pluginsCanonical,
  });
  await writePrerenderedRoute('/plugins', template, pluginsMeta, buildPluginsFallback({ bundles: editorialBundles, siteBaseUrl }));

  const workbenchCanonical = routeToUrl('/workbench', siteBaseUrl);
  const workbenchMeta = buildWorkbenchMeta({
    imageUrl: socialImage,
    canonicalUrl: workbenchCanonical,
  });
  await writePrerenderedRoute('/workbench', template, workbenchMeta, buildWorkbenchFallback({ siteBaseUrl }));

  for (const page of landingPages) {
    if (!page?.slug) {
      continue;
    }

    const routePath = `/topics/${encodeURIComponent(page.slug)}`;
    const canonicalUrl = routeToUrl(routePath, siteBaseUrl);
    const curatedSkills = getCuratedSkillsForLandingPage(page, skills, skillMap);
    const landingMeta = buildTopicLandingMeta({
      page,
      featuredSkills: curatedSkills,
      imageUrl: socialImage,
      canonicalUrl,
    });
    await writePrerenderedRoute(
      routePath,
      template,
      landingMeta,
      buildTopicFallback({ page, landingPages, curatedSkills, siteBaseUrl, editorialBundles }),
    );
  }

  const neighbors = categoryNeighbors(skills);
  const comparisons = new Map(skills.map(skill => [
    skill.id, findSimilar(skill.id, reviewedTargets(skill.id, skillMap)),
  ]));
  const graph = skillGraph({ skills, pages: landingPages, bundles: editorialBundles, comparisons, siteBaseUrl });
  fs.writeFileSync(path.join(DIST_DIR, 'research/skill-graph.jsonld'), JSON.stringify(graph) + '\n');

  const allSkillPaths = skills
    .filter((skill) => skill && skill.id)
    .map((skill) => `/skill/${encodeURIComponent(skill.id)}`)
    .sort();

  const skillTemplate = compileSkillTemplate(template);
  await renderSkillRoutes(allSkillPaths, async (skillRoute, render) => {
    const decodedId = decodeURIComponent(skillRoute.replace(/^\/skill\//, ''));
    const skill = skillMap.get(decodedId);
    if (!skill) return;

    const canonicalUrl = routeToUrl(skillRoute, siteBaseUrl);
    const skillMeta = buildSkillMeta({
      skill,
      isPriority: topSkillSet.has(encodeURIComponent(decodedId)),
      imageUrl: socialImage,
      canonicalUrl,
    });
    await writePrerenderedRoute(
      skillRoute,
      meta => {
        // Keep the initial detail independent of the full search index.
        const ids = new Set([skill.id, ...reviewedTargets(skill.id, skillMap), ...(neighbors.get(skill.id) || [])]);
        const task = relatedTask(skill.id, skillMap);
        if (task) ids.add(task.id);
        const snapshot = {
          entries: [...ids].map(id => skillMap.get(id)),
          alternatives: comparisons.get(skill.id),
        };
        const payload = escapeScriptJson(JSON.stringify(snapshot));
        return skillTemplate(meta).replace('</head>', () =>
          `<script type="application/json" id="aas-skill-snapshot">${payload}</script></head>`);
      },
      skillMeta,
      await buildSkillFallback({ skill, landingPages, siteBaseUrl, skillMap, sourceCommits, comparisons, neighbors, editorialBundles }, render),
    );
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
