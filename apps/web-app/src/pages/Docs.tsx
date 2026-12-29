import { localLink, t } from '../i18n/site';
import { LocalProse } from '../i18n/LocalProse';
import { guideTitle } from '../utils/pageMetadata.js';
import { GuideStart } from '../components/GuideStart';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useParams } from 'react-router';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { rehypeBoundedHighlight } from '../utils/rehypeBoundedHighlight';
import DocsCodeBlock from '../components/DocsCodeBlock';
import DocsSearch from '../components/DocsSearch';
import { loadGuide } from '../utils/docsContent';
import docs from '../data/docs.json';
import guideActions from '../data/guideActions.json';
import socialGuides from '../data/docs-social.json';
import { usePageMeta } from '../hooks/usePageMeta';
import { docsUrl } from '../utils/docs';
import { getSkillHeadings } from '../utils/skillMarkdown';
import { remarkHeadings } from '../utils/markdownHeadings.js';
import NotFound from './NotFound';
import './Docs.css';

const actions: Record<string, { label: string; href: string }> = guideActions;
const groups = [...new Set(docs.map((doc) => doc.group))];

export default function Docs() {
  const { slug } = useParams();
  const { hash, pathname } = useLocation();
  const [query, setQuery] = useState('');
  const [navigationOpen, setNavigationOpen] = useState(false);
  const doc = docs.find((entry) => entry.slug === slug);
  const metadata = doc ? __DOCS_METADATA__[doc.slug] : undefined;
  const canonical = `https://aaskills.tech/docs/${doc ? `${doc.slug}/` : ''}`;
  const [loaded, setLoaded] = useState<{ slug: string; content: string }>();
  const [failedSlug, setFailedSlug] = useState('');
  const [attempt, setAttempt] = useState(0);
  const content = loaded && loaded.slug === slug ? loaded.content : '';
  const previousPath = useRef(pathname);
  const focusAfterNavigation = useRef(false);
  useEffect(() => {
    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      focusAfterNavigation.current = true;
    }
    if (focusAfterNavigation.current && (!doc || content)) {
      document.getElementById('docs-content')?.focus({ preventScroll: true });
      focusAfterNavigation.current = false;
    }
  }, [pathname, doc, content]);
  useEffect(() => {
    if (!doc) return;
    let cancelled = false;
    void loadGuide(doc.slug).then(
      (text) => { if (!cancelled) setLoaded({ slug: doc.slug, content: text }); },
      () => { if (!cancelled) setFailedSlug(doc.slug); },
    );
    return () => { cancelled = true; };
  }, [doc, attempt]);
  const outline = useMemo(() => getSkillHeadings(content || ''), [content]);
  const [activeHeading, setActiveHeading] = useState('');
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        let current = outline[0]?.id || '';
        for (const heading of outline) {
          const element = document.getElementById(heading.id);
          if (element && element.getBoundingClientRect().top <= 140) current = heading.id;
        }
        if (outline.length && window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
          current = outline[outline.length - 1].id;
        }
        setActiveHeading(current);
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [outline]);
  const index = docs.findIndex((entry) => entry.slug === slug);
  const nextStep = doc && actions[doc.slug];
  const missing = Boolean(slug && !doc);
  usePageMeta({
    title: missing ? 'Page not found | Agentic Awesome Skills' : guideTitle(doc),
    description: doc ? doc.description : 'Find Agentic Awesome Skills setup guides, agent integrations, security guidance, and practical workflows. Learn how to discover, select, and use reusable skills.',
    canonicalPath: slug ? `/docs/${slug}/` : '/docs/',
    ogImage: doc && socialGuides.includes(doc.slug) ? `social/docs/${doc.slug}.png` : undefined,
    robots: missing ? 'noindex, follow' : 'index, follow',
    jsonLd: missing ? [] : [{
      '@context': 'https://schema.org',
      '@type': doc ? ['WebPage', 'TechArticle'] : 'WebPage',
      name: doc?.title || 'Documentation',
      headline: doc?.title || 'Documentation',
      description: doc ? doc.description : 'Find Agentic Awesome Skills setup guides, agent integrations, security guidance, and practical workflows. Learn how to discover, select, and use reusable skills.',
      url: canonical,
      mainEntityOfPage: canonical,
      ...(metadata ? { dateModified: metadata.modified, version: metadata.commit } : {}),
    }, {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://aaskills.tech/' },
        { '@type': 'ListItem', position: 2, name: 'Documentation', item: 'https://aaskills.tech/docs/' },
        ...(doc ? [{ '@type': 'ListItem', position: 3, name: doc.title, item: canonical }] : []),
      ],
    }],
  });
  useEffect(() => {
    if (hash) {
      try { document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView(); } catch { /* Invalid fragment. */ }
    } else {
      window.scrollTo(0, 0);
    }
  }, [hash, pathname, content]);
  if (!slug) return <GuideStart />;
  if (!doc) return <NotFound />;
  return (
    <div className="docs-page">
      <a className="docs-skip" href={`${pathname}#docs-content`}>Skip documentation navigation</a>
      <header className="docs-header">
        <Link to={localLink('/docs/')} className="docs-eyebrow">AAS / Documentation</Link>
        <p className="docs-title">{t(doc.title)}</p>
        <p>{t(doc.group)}</p>
      </header>
      <div className="docs-layout">
        <aside className="docs-sidebar">
          <button className="docs-toggle" type="button" aria-expanded={navigationOpen} aria-controls="docs-navigation" onClick={() => setNavigationOpen(!navigationOpen)}>Browse documentation {navigationOpen ? '−' : '+'}</button>
          <div id="docs-navigation" className={`docs-navigation ${navigationOpen ? 'is-open' : ''}`}>
          <label htmlFor="docs-search">Find a guide</label>
          <input id="docs-search" type="search" placeholder="Search documentation" value={query} onChange={(event) => setQuery(event.target.value)} />
          {query.trim() ? <DocsSearch query={query} onNavigate={() => { setQuery(''); setNavigationOpen(false); }} /> : <nav aria-label="Documentation">
            <NavLink to={localLink('/docs/')} end>Overview</NavLink>
            {groups.map((group) => {
              const entries = docs.filter((entry) => entry.group === group);
              return <section key={group}><h2>{t(group)}</h2>{entries.map((entry) => <NavLink key={entry.slug} to={`/docs/${entry.slug}/`}>{t(entry.title)}</NavLink>)}</section>;
            })}
          </nav>}
          </div>
        </aside>
        <div className="docs-content" id="docs-content" tabIndex={-1}>
          <nav className="docs-breadcrumbs" aria-label="Breadcrumb"><Link to={localLink('/')}>Home</Link><span aria-hidden="true">/</span><Link to={localLink('/docs/')}>Documentation</Link><span aria-hidden="true">/</span><span aria-current="page">{t(doc.title)}</span></nav>
          {metadata && <div className="docs-metadata">
            {metadata.modified && <span>Updated <time dateTime={metadata.modified}>{metadata.modified.slice(0, 10)}</time></span>}
            <a href={`https://github.com/sickn33/agentic-awesome-skills/blob/${metadata.commit}/${metadata.sourcePath}`}>View source · {metadata.commit.slice(0, 7)}</a>
            <a href={`https://github.com/sickn33/agentic-awesome-skills/edit/main/${metadata.sourcePath}`}>Edit this page</a>
          </div>}
          {!content && (failedSlug === doc.slug
            ? <p role="alert">This guide could not load. <button type="button" onClick={() => { setFailedSlug(''); setAttempt(attempt + 1); }}>Retry guide</button></p>
            : <p className="min-h-screen" role="status">Loading guide…</p>)}
          {outline.length > 0 && <details className="docs-outline" open><summary>On this page</summary><nav aria-label="On this page">{outline.map((heading) => <a key={heading.id} href={`${pathname}#${heading.id}`} aria-current={activeHeading === heading.id ? 'location' : undefined}>{heading.label}</a>)}</nav></details>}
          <article className="markdown-body">
            <Markdown remarkPlugins={[remarkGfm, remarkHeadings]} rehypePlugins={[rehypeBoundedHighlight]} components={{
              p: ({ children }) => <p>{typeof children === 'string' ? <LocalProse text={children} /> : children}</p>,
              pre: ({ children, className }) => <DocsCodeBlock className={className}>{children}</DocsCodeBlock> }} urlTransform={(url, key) => docsUrl(url, doc.slug, key === 'src')}>{content}</Markdown>
          </article>
          {nextStep && <section className="docs-related" aria-label="Next step">
            <h2>Next step</h2>
            <Link to={nextStep.href}>{nextStep.label} <span aria-hidden="true">→</span></Link>
          </section>}
          <nav className="docs-pagination" aria-label="Adjacent guides">
            {index > 0 && <Link to={`/docs/${docs[index - 1].slug}/`}>← {docs[index - 1].title}</Link>}
            {index < docs.length - 1 && <Link to={`/docs/${docs[index + 1].slug}/`}>{docs[index + 1].title} →</Link>}
          </nav>
        </div>
      </div>
    </div>
  );
}
