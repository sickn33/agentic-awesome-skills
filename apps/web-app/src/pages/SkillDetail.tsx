import { localLink, t } from '../i18n/site';
import { LocalProse } from '../i18n/LocalProse';
import { SkillAnswer, SkillComparison } from '../utils/skillAnswers.js';
import { categoryNeighbors, skillLinks } from '../utils/topicLinks.js';
import bundleManifest from '../../../../data/editorial-bundles.json';
import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { useParams, useLocation, Link } from 'react-router';
import { SkillStarButton } from '../components/SkillStarButton';
import { Icon } from '../components/ui/Icon';
import { useSkills } from '../context/SkillContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSkillShortlist } from '../hooks/useSkillShortlist';
import { categoryLabel, technologyLabel } from '../utils/catalogCategories';
import { buildSkillFallbackMeta, buildSkillNotFoundMeta, buildSkillMeta, toIndexableRoutePath } from '../utils/seo';
import { remarkSkillReferences, reviewedTargets } from '../utils/skillReferences.js';
import { getSkillMarkdownCandidateUrls } from '../utils/publicAssetUrls';
import { getRelatedSeoLandingPagesForSkill } from '../data/seoLandingPages';
import { getSkillNavigation, remarkSkillHeadings, skillMarkdownUrl } from '../utils/skillMarkdown';
import { catalogVersion, skillBundleUrl, webSkillCommit } from '../utils/catalogRelease';
import { catalogNavigationState, catalogReturnTo } from '../utils/catalogNavigation';
import { buildSimilarSkills, relatedTask } from '../utils/similarSkills.js';
import { exampleForSkill } from '../utils/skillDescription.js';
import { SkillRequirements } from '../components/SkillRequirements';
import { RepositoryInstall } from '../components/RepositoryInstall';
import remarkGfm from 'remark-gfm';
import { rehypeBoundedHighlight } from '../utils/rehypeBoundedHighlight';

// Lazy load heavy markdown component
const Markdown = lazy(() => import('react-markdown'));

function looksLikeHtmlDocument(text: string): boolean {
  const trimmed = text.trim().toLowerCase();
  return trimmed.startsWith('<!doctype html') || trimmed.startsWith('<html');
}

const inFlightMarkdownRequests = new Map<string, Promise<string>>();

function fetchMarkdownOnce(url: string, scope: string): Promise<string> {
  const requestKey = `${scope}:${url}`;
  const existing = inFlightMarkdownRequests.get(requestKey);
  if (existing) return existing;

  const request = fetch(url).then(async (response) => {
    if (!response.ok) throw new Error(`Request failed (${response.status}) for ${url}`);
    const text = await response.text();
    if (looksLikeHtmlDocument(text)) throw new Error(`HTML fallback returned instead of markdown for ${url}`);
    return text;
  });

  inFlightMarkdownRequests.set(requestKey, request);
  void request.then(
    () => inFlightMarkdownRequests.delete(requestKey),
    () => inFlightMarkdownRequests.delete(requestKey),
  );
  return request;
}

/** Split YAML frontmatter (--- ... ---) and markdown body */
function splitFrontmatter(md: string): { frontmatter: string; body: string } {
  const match = md.match(/^(---[\s\S]*?---)\s*\n?/);

  if (!match) {
    return { frontmatter: '', body: md };
  }

  return {
    frontmatter: match[1],
    body: md.slice(match[0].length),
  };
}

function parseFrontmatterRows(frontmatter: string): Array<{ key: string; value: string }> {
  return frontmatter
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && line !== '---')
    .map(line => {
      const separatorIndex = line.indexOf(':');

      if (separatorIndex === -1) {
        return null;
      }

      const key = line.slice(0, separatorIndex).trim();
      const rawValue = line.slice(separatorIndex + 1).trim();
      const value = rawValue.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');

      return key ? { key, value } : null;
    })
    .filter((row): row is { key: string; value: string } => row !== null);
}

interface RouteParams {
  id: string;
  [key: string]: string | undefined;
}

export function SkillDetail(): React.ReactElement {
  const { id } = useParams<RouteParams>();
  return <SkillContent key={id} id={id} />;
}

// A direct link can load before the lazy Markdown renderer is ready.
// Mount alongside the resolved text so the section exists before scrolling.
function SkillSectionJump() {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    try {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView?.();
    } catch { /* An invalid URL fragment has no in-page target. */ }
  }, [hash]);
  return null;
}

function SkillContent({ id }: { id?: string }): React.ReactElement {
  const location = useLocation();
  const backToCatalog = localLink(catalogReturnTo(location.state));
  const { skills, alternatives, stars, loading: contextLoading, error: catalogError, refreshSkills } = useSkills();
  const [content, setContent] = useState('');
  const [contentLoading, setContentLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [copiedFull, setCopiedFull] = useState(false);
  const copyTimers = useRef<Partial<Record<'prompt' | 'full', ReturnType<typeof setTimeout>>>>({});
  const mounted = useRef(false);
  const [copyFallback, setCopyFallback] = useState('');
  const manualCopy = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (copyFallback) {
      manualCopy.current?.focus();
      manualCopy.current?.select();
    }
  }, [copyFallback]);
  const [error, setError] = useState<string | null>(null);
  const [customContext, setCustomContext] = useState('');
  const [retryToken, setRetryToken] = useState(0);
  const skill = useMemo(() => skills.find(s => s.id === id), [skills, id]);
  const { ids: shortlistIds, toggle: toggleShortlist, saveError } = useSkillShortlist();

  const canonicalPath = useMemo(() => {
    const safeId = id ? id : 'skill';
    return `/skill/${encodeURIComponent(safeId)}`;
  }, [id]);

  usePageMeta(
    useMemo(() => {
      if (!skill) {
        return !contextLoading && !catalogError
          ? buildSkillNotFoundMeta(id || 'skill')
          : buildSkillFallbackMeta(id || 'skill');
      }

      return buildSkillMeta(skill, canonicalPath);
    }, [id, skill, canonicalPath, contextLoading, catalogError])
  );

  const communityCount = useMemo(() => (id ? stars[id] || 0 : 0), [stars, id]);
  const { frontmatter, body: markdownBody } = useMemo(() => splitFrontmatter(content), [content]);
  const frontmatterRows = useMemo(() => parseFrontmatterRows(frontmatter), [frontmatter]);
  const catalogIds = useMemo(() => new Set(skills.map(entry => entry.id)), [skills]);
  const references = useMemo(() => ({
    source: skill?.id || '',
    catalog: reviewedTargets(skill?.id || '', catalogIds),
    base: new URL('skill/', document.querySelector('base')?.href || new URL(import.meta.env.BASE_URL, window.location.origin)).href,
  }), [skill, catalogIds]);
  const { headings: headingLinks } = useMemo(
    () => getSkillNavigation(markdownBody, references), [markdownBody, references],
  );
  const adjacent = useMemo(() => categoryNeighbors(skills).get(id ?? '') ?? [], [skills, id]);
  const companionLinks = skill ? skillLinks(bundleManifest.bundles, skill) : [];
  const relatedTopicPages = useMemo(
    () => skill ? getRelatedSeoLandingPagesForSkill(skill) : [],
    [skill],
  );
  const findSimilar = useMemo(() => buildSimilarSkills(skills), [skills]);
  const recommendedSkills = useMemo(
    () => alternatives ?? (skill ? findSimilar(skill.id, references.catalog) : []), [alternatives, skill, references, findSimilar],
  );
  const alternative = skill && relatedTask(skill.id, catalogIds);
  const neighbors = adjacent.filter(other => other !== alternative?.id
    && !references.catalog.has(other) && !recommendedSkills.some(item => item.id === other));
  const example = skill && exampleForSkill(skill.id);

  useEffect(() => {
    if (contextLoading || !skill) return;
    let active = true;

    const loadMarkdown = async () => {
      setContentLoading(true);
      setError(null);
      try {
        const cleanPath = skill.path.startsWith('skills/')
          ? skill.path.replace('skills/', '')
          : skill.path;
        const candidateUrls = getSkillMarkdownCandidateUrls({
          baseUrl: import.meta.env.BASE_URL,
          origin: window.location.origin,
          pathname: window.location.pathname,
          documentBaseUrl: window.document.baseURI,
          skillPath: `skills/${cleanPath}`,
        });

        let markdown: string | null = null;
        let lastError: Error | null = null;

        for (const url of candidateUrls) {
          try {
            markdown = await fetchMarkdownOnce(url, skill.id);
            if (!active) return;
            break;
          } catch (err) {
            if (!active) return;
            lastError = err instanceof Error ? err : new Error(String(err));
          }
        }

        if (markdown === null) {
          throw lastError || new Error('Skill file not found');
        }

        setContent(markdown);
      } catch (err) {
        if (!active) return;
        console.error('Failed to load skill content', err);
        setError(err instanceof Error ? err.message : 'Could not load skill content.');
      } finally {
        if (active) setContentLoading(false);
      }
    };

    void loadMarkdown();
    return () => { active = false; };
  }, [skill, contextLoading, retryToken]);

  useEffect(() => {
    const timers = copyTimers.current;
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timers.prompt);
      clearTimeout(timers.full);
    };
  }, []);

  const copyText = async (text: string, markCopied: (value: boolean) => void, kind: 'prompt' | 'full') => {
    setCopyFallback('');
    markCopied(false);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      if (mounted.current) {
        setCopyFallback(text);
      }
      return;
    }

    if (!mounted.current) return;

    const timers = copyTimers.current;
    clearTimeout(timers[kind]);
    markCopied(true);
    timers[kind] = setTimeout(() => {
      delete timers[kind];
      if (mounted.current) markCopied(false);
    }, 2000);
  };

  const copyToClipboard = () => {
    if (!skill) return;

    const basePrompt = `Use @${skill.name}`;
    const finalPrompt = customContext.trim()
      ? `${basePrompt}\n\nContext:\n${customContext}`
      : basePrompt;

    void copyText(finalPrompt, setCopied, 'prompt');
  };

  const copyFullToClipboard = () => {
    void copyText(content, setCopiedFull, 'full');
  };

  if (!contextLoading && !skill) {
    // Removed Office bundles have no equivalent replacement. Offer a
    // search for the format, while keeping the original URL a real 404.
    const format = !catalogError && (id === 'pptx-official' || id === 'docx-official')
      ? id.slice(0, 4)
      : '';
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-white px-4 text-center shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.12),transparent_52%)] dark:bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.22),transparent_55%)]" />
        <div className="relative">
          <h1 className="mb-2 text-xl font-bold text-slate-900 dark:text-slate-100">
            {catalogError ? 'Error Loading Skill' : 'Skill not found'}
          </h1>
          {format ? (
            <p className="text-slate-600 dark:text-slate-400">
              This skill was removed from the catalog.{' '}
              <Link className="underline underline-offset-4" to={`/core/?q=${format}`}>
                Find other {format.toUpperCase()} skills
              </Link>
            </p>
          ) : (
            <p className="text-slate-600 dark:text-slate-400">
              {catalogError ? 'The catalog could not be loaded. Please try again.' : 'Check the skill ID or search the catalog for a similar task.'}
            </p>
          )}
          {catalogError && (
            <button type="button" onClick={() => void refreshSkills()} className="mt-5 inline-flex rounded-full bg-teal-600 px-4 py-2 text-sm font-semibold text-white">
              Retry loading catalog
            </button>
          )}
          <Link
            to={backToCatalog}
            className="mt-5 inline-flex items-center rounded-full border border-slate-300/80 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:text-teal-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-teal-500 dark:hover:text-teal-300"
          >
            {t('Back to Catalog')}
          </Link>
        </div>
      </div>
    );
  }

  if (contextLoading || (contentLoading && !error && !alternatives)) {
    return (
      <div className="flex min-h-screen items-center justify-center" data-testid="loader">
        <div className="rounded-full border border-slate-200 bg-white/90 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
          <Icon name="loader" size={32} className="h-8 w-8 animate-spin text-teal-600" />
        </div>
      </div>
    );
  }

  // A direct visit can show the summary while the full Markdown is in flight.
  if (error || !skill) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-red-200/70 bg-white p-10 text-center shadow-sm dark:border-red-500/20 dark:bg-slate-950">
        <Icon name="alertTriangle" size={48} className="mx-auto mb-4 h-12 w-12 text-red-500" />
        <h2 className="mb-2 text-2xl font-bold text-slate-900 dark:text-white">Failed to Load Content</h2>
        <p className="text-slate-500 mt-2">{error || 'Skill details could not be loaded.'}</p>
        {skill && <RepositoryInstall skill={skill} />}
        <button
          onClick={() => setRetryToken((value) => value + 1)}
          className="mt-6 inline-flex items-center justify-center rounded-full bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
        >
          Retry loading content
        </button>
        <Link to={backToCatalog} className="mt-8 inline-flex items-center font-medium text-teal-600 hover:underline">
          <Icon name="arrowLeft" size={16} className="mr-2 h-4 w-4" /> Back to Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="skill-detail">
      <div className="skill-detail__hero">

        <Link
          to={backToCatalog}
          className="group relative mb-5 inline-flex items-center text-sm font-medium text-slate-600 transition-colors hover:text-teal-600 dark:text-slate-300 dark:hover:text-teal-300"
        >
          <Icon name="arrowLeft" size={16} className="mr-1 h-4 w-4 transform transition-transform group-hover:-translate-x-1" />
          {t('Back to Catalog')}
        </Link>

        <div className="skill-detail__summary">
          <div className="flex-1">
            <div className="skill-detail__meta">
              <Link to={localLink(`/core/?category=${encodeURIComponent(skill.category)}`)}
                className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-medium text-teal-700 hover:underline dark:bg-teal-900/50 dark:text-teal-300">
                {categoryLabel(skill.category)}
              </Link>
              {skill.technologies?.map((technology) => (
                <Link key={technology} className="text-xs underline underline-offset-4" to={localLink(`/core/?technology=${encodeURIComponent(technology)}`)}>
                  {technologyLabel(technology)}
                </Link>
              ))}
              {skill.source && (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {skill.source}
                </span>
              )}
              {skill.date_added && (
                <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/50 dark:text-green-300">
                  Added {skill.date_added}
                </span>
              )}
            </div>
            <div className="skill-detail__title">
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                @{skill.name}
              </h1>
              <SkillStarButton skillId={skill.id} communityCount={communityCount} variant="compact" />
            </div>
            <SkillAnswer skill={skill} t={t} description={<LocalProse text={skill.description} />} />
            {alternative && <p><Link className="mt-3 inline-block underline underline-offset-4" to={`/skill/${alternative.id}/`} state={catalogNavigationState(location)}>{alternative.label}</Link></p>}
            {example && (
              <Link className="mt-3 inline-block underline underline-offset-4" to={example.path}>{example.label}</Link>
            )}
          </div>

          <div className="skill-detail__actions">
            <button
              type="button"
              onClick={() => skill && toggleShortlist(skill.id)}
              aria-pressed={Boolean(skill && shortlistIds.includes(skill.id))}
              className="flex min-w-[148px] items-center justify-center space-x-2 rounded-full border border-teal-700 px-4 py-2.5 font-medium text-teal-800 transition-colors hover:bg-teal-50 dark:border-teal-400 dark:text-teal-200 dark:hover:bg-teal-950/40"
            >
              <Icon name="check" size={16} />
              <span>{skill && shortlistIds.includes(skill.id) ? 'Remove from shortlist' : 'Add to Shortlist'}</span>
            </button>
            <button
              onClick={copyToClipboard}
              className="flex min-w-[148px] items-center justify-center space-x-2 rounded-full border border-slate-300 bg-white px-4 py-2.5 font-medium text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-800"
            >
              {copied
                ? <Icon name="check" size={16} className="h-4 w-4 text-green-600 dark:text-green-400" />
                : <Icon name="copy" size={16} className="h-4 w-4" />}
              <span aria-live="polite">{copied ? 'Copied!' : 'Copy prompt'}</span>
            </button>
            <button
              disabled={contentLoading}
              onClick={copyFullToClipboard}
              className="flex min-w-[148px] items-center justify-center space-x-2 rounded-full bg-slate-900 px-4 py-2.5 font-medium text-white transition-colors hover:bg-slate-800 dark:bg-slate-50 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              {copiedFull
                ? <Icon name="check" size={16} className="h-4 w-4 text-green-400" />
                : <Icon name="fileCode" size={16} className="h-4 w-4" />}
              <span aria-live="polite">{copiedFull ? 'Copied SKILL.md!' : 'Copy SKILL.md'}</span>
            </button>
          </div>
        </div>

        {saveError && <p role="alert">{saveError}</p>}
        <div className="skill-detail__install-and-context">
          <div className="mb-4 border border-slate-300 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Canonical skill ID
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Give this ID to your agent for an <Link className="underline underline-offset-4" to="/aas-core/#connect">AAS Core selection</Link>. If the official plugin only lists the skill, review its GitHub files separately. Workbench reviews completed stack and plan artifacts.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <code className="inline-block border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-sm text-slate-50">
                {skill.id}
              </code>
              <Link
                to={toIndexableRoutePath('/workbench')}
                className="inline-flex items-center border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-800 transition-colors hover:bg-teal-50 dark:border-teal-400 dark:text-teal-200 dark:hover:bg-teal-950/40"
              >
                Review a stack in Workbench
              </Link>
            </div>
          </div>

          <RepositoryInstall skill={skill} />
          {shortlistIds.includes(skill.id) && <Link className="mb-4 inline-block underline underline-offset-4" to="/core/?scope=shortlist#shortlist-review">
            Review my shortlist ({shortlistIds.length})
          </Link>}
          {copyFallback && <div>
            <p role="alert">Clipboard unavailable. Select and copy the text below.</p>
            <textarea className="w-full" aria-label="Text to copy" rows={4} readOnly ref={manualCopy} value={copyFallback} />
          </div>}
          <label htmlFor="context" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Interactive Prompt Builder (Optional)
          </label>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Add specific details below (e.g. &quot;Use React 19 and Tailwind&quot;). Copy prompt includes your task and the skill name. Copy SKILL.md copies the original file only.
          </p>
          <textarea
            id="context"
            rows={3}
            className="w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            placeholder="Type your specific task requirements here..."
            value={customContext}
            onChange={(e) => { setCustomContext(e.target.value); setCopied(false); setCopyFallback(''); }}
          />
          <section className="skill-requirements-panel" aria-label="Setup and provenance">
            <h2>Before you use this skill</h2>
            <SkillRequirements skill={skill} />
            <a href={skillBundleUrl(skill.path)}>Browse all skill files · {webSkillCommit(skill.path)?.slice(0, 7) ?? 'v' + catalogVersion}</a>
            <p>Copy SKILL.md includes the original file only, without your optional prompt context. Bundled files open at the source revision shown above.</p>
          </section>
        </div>
      </div>

      <div className="skill-detail__reading">
        <article className="skill-detail__article">
          {frontmatterRows.length > 0 && (
            <div className="mb-6">
              <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                Skill Metadata
              </p>
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table tabIndex={0} aria-label="Skill metadata" className="min-w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-950/80">
                      {frontmatterRows.map(({ key }) => (
                        <th
                          key={key}
                          className="border-b border-slate-200 px-4 py-2 font-semibold text-slate-800 dark:border-slate-700 dark:text-slate-100"
                        >
                          {key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="bg-white dark:bg-slate-900">
                      {frontmatterRows.map(({ key, value }) => (
                        <td
                          key={key}
                          className="align-top border-t border-slate-200 px-4 py-2 text-slate-700 dark:border-slate-700 dark:text-slate-200"
                        >
                          {value}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="markdown-body" style={{ backgroundColor: 'transparent' }}>
            {contentLoading ? <p role="status">Loading instructions…</p> : <Suspense fallback={<div className="h-24 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800"></div>}>
              <Markdown
                components={{
                  table: ({ children }) => <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Documentation table"><table>{children}</table></div>,
                  pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
                }}
                remarkPlugins={[remarkGfm, remarkSkillHeadings, [remarkSkillReferences, references]]}
                rehypePlugins={[rehypeBoundedHighlight]}
                urlTransform={(url, key) => skillMarkdownUrl(url, key, skill.path, window.location.href)}
              >
                {markdownBody}
              </Markdown>
              <SkillSectionJump />
            </Suspense>}
          </div>
        </article>
        <aside className="skill-detail__toc" aria-label="On this page">
          <h2>On this page</h2>
          {headingLinks.length > 0 ? (
            <nav>
              {headingLinks.map((heading) => <a key={heading.id} href={`${window.location.href.split('#')[0]}#${heading.id}`}>{heading.label}</a>)}
            </nav>
          ) : <p>Skill documentation</p>}
          <dl>
            <div><dt>Canonical ID</dt><dd>{skill.id}</dd></div>
            <div><dt>Category</dt><dd>{categoryLabel(skill.category)}</dd></div>
            <div><dt>Risk</dt><dd>{skill.risk || 'unknown'}</dd></div>
            {skill.source && <div><dt>Source</dt><dd>{skill.source}</dd></div>}
            {skill.date_added && <div><dt>Added</dt><dd>{skill.date_added}</dd></div>}
          </dl>
        </aside>
      </div>
      {companionLinks.length > 0 && (
        <nav className="skill-detail__related" aria-label="Packs and guides for this skill">
          <h2 className="text-xl font-semibold">Packs and guides for this skill</h2>
          <ul className="mt-3 flex flex-wrap gap-4">
            {companionLinks.map(link => <li key={link.to}><Link className="underline underline-offset-4" to={link.to}>{link.label}</Link></li>)}
          </ul>
        </nav>
      )}
      {relatedTopicPages.length > 0 && (
        <section className="skill-detail__related">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            Related topic guides
          </p>
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Place @{skill.name} in the larger AAS catalog
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Check the project source, compare packs or find another skill for the same task.
              </p>
            </div>
            <Link
              to="/plugins/"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Browse packs
            </Link>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {relatedTopicPages.map((page) => (
              <Link
                key={page.slug}
                to={toIndexableRoutePath(`/topics/${page.slug}`)}
                className="rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 transition-colors hover:border-slate-400 dark:border-slate-800 dark:from-slate-950 dark:to-slate-900 dark:hover:border-slate-600"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                  {page.eyebrow}
                </p>
                <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                  {page.h1}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {page.summary}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {neighbors.length > 0 && (
        <nav className="skill-detail__related" aria-label="Adjacent skills in this category">
          <h2 className="text-xl font-semibold">{categoryLabel(skill.category)} A–Z</h2>
          <ul className="mt-3 flex flex-wrap gap-4">
            {neighbors.map(other => <li key={other}>
              <Link className="underline underline-offset-4" to={toIndexableRoutePath('/skill/' + encodeURIComponent(other))}
                state={catalogNavigationState(location)}>@{other}</Link>
            </li>)}
          </ul>
        </nav>
      )}
      <SkillComparison skill={skill} alternatives={recommendedSkills} renderLink={entry => (
        <Link to={toIndexableRoutePath(`/skill/${encodeURIComponent(entry.id)}`)} state={catalogNavigationState(location)}>
          @{entry.name}
        </Link>
      )} />

    </div>
  );
}

export default SkillDetail;
