import { informationMetadata } from '../utils/pageMetadata.js';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import Markdown from 'react-markdown';
import { GithubLogo } from '@phosphor-icons/react';
import remarkGfm from 'remark-gfm';
import pages from '../data/informationPages.json';
import type archive from '../data/releases.json';
import archiveUrl from '../data/releases.json?url';
import { usePageMeta } from '../hooks/usePageMeta';
import './Changelog.css';
import { releasePresentation, releaseTitle } from '../utils/releasePresentation';
type Release = (typeof archive.releases)[number];
type ReleaseHeader = Omit<Release, 'body'> & { body?: string };
declare const __AAS_RELEASE_ENTRIES__: Release[];
declare const __AAS_ARCHIVE_HEADERS__: { fetchedAt: string; releases: ReleaseHeader[] };
const headers = __AAS_ARCHIVE_HEADERS__;
const releases = [...__AAS_RELEASE_ENTRIES__, ...headers.releases]
  .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
  .map((release) => ({ ...release, title: releaseTitle(release) }));
const years = [...new Set(releases.map(r => r.publishedAt.slice(0, 4)))];

async function loadArchive(signal: AbortSignal) {
  const response = await fetch(archiveUrl, { signal, credentials: 'omit' });
  if (!response.ok) throw new Error('Release archive unavailable');
  const data = await response.json();
  if (!Array.isArray(data?.releases) || data.releases.length !== headers.releases.length) {
    throw new Error('Incomplete release archive');
  }
  // Accept only notes bound to the exact entries already shipped with this
  // build. Navigation and GitHub links always come from those headers.
  const bodies = new Map<number, string>();
  headers.releases.forEach(({ id, tag }, index) => {
    const row = data.releases[index];
    if (row?.id !== id || row.tag !== tag || typeof row.body !== 'string') {
      throw new Error('Release archive does not match this build');
    }
    bodies.set(id, row.body);
  });
  return bodies;
}

const formatDate = (value: string) => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export default function Changelog() {
  const page = pages.find(entry => entry.path === '/changelog/')!;
  usePageMeta({
    ...informationMetadata(page),
    jsonLd: (url: string) => ({ '@context': 'https://schema.org', '@type': 'WebPage', name: page.title, url }),
  });
  const [params] = useSearchParams();
  const [query, setQuery] = useState('');
  const [year, setYear] = useState('all');
  const [limit, setLimit] = useState(30);
  const [browseOpen, setBrowseOpen] = useState(false);
  const requested = params.get('version');
  const selected = releases.find(r => r.tag === requested) || releases[0];
  const [bodies, setBodies] = useState<Map<number, string> | null>(null);
  const [failed, setFailed] = useState(false);
  const search = query.trim().toLowerCase();
  const body = selected.body ?? bodies?.get(selected.id);
  const needsArchive = !bodies && (body === undefined || Boolean(search));

  useEffect(() => {
    if (!needsArchive || failed) return;
    const controller = new AbortController();
    const { signal } = controller;
    queueMicrotask(() => {
      if (signal.aborted) return;
      void loadArchive(signal).then(
        (notes) => { if (!signal.aborted) setBodies(notes); },
        () => { if (!signal.aborted) setFailed(true); },
      );
    });
    return () => controller.abort();
  }, [needsArchive, failed]);

  const presentation = useMemo(() => releasePresentation({ ...selected, body: body ?? '' }), [selected, body]);
  const selectedIndex = releases.findIndex(r => r.id === selected.id);
  function openRelease() { setBrowseOpen(false); requestAnimationFrame(() => document.getElementById('release-detail')?.scrollIntoView?.({ block: 'start' })); }
  const index = useMemo(() => releases.map(r =>
    `${r.tag} ${r.name} ${r.body ?? bodies?.get(r.id) ?? ''}`.toLowerCase()
  ), [bodies]);
  const matches = useMemo(() => releases.filter((r, i) =>
    (year === 'all' || r.publishedAt.startsWith(year)) && (!search || index[i].includes(search))
  ), [index, search, year]);
  const searching = needsArchive && Boolean(search) && !failed;
  return <div className="changelog-page brand-wrap">
    <header className="changelog-heading"><div><h1>Changelog</h1><p>AAS releases, from the first version to today.</p></div><a className="changelog-github" href="https://github.com/sickn33/agentic-awesome-skills/releases"><GithubLogo size={24} aria-hidden="true"/><span>GitHub releases<small>{releases.length} published versions</small></span></a></header>
    {needsArchive && failed && <p role="alert" className="release-missing">
      Older release notes could not be loaded. Search covers titles, tags and available notes.
      {' '}<button type="button" onClick={() => setFailed(false)}>Retry loading notes</button>
    </p>}
    <div className="changelog-layout"><aside className="release-browser" aria-label="Browse releases">
      <button className="release-mobile-toggle" type="button" aria-expanded={browseOpen} aria-controls="release-browser-fields" onClick={() => setBrowseOpen(value => !value)}>Browse {releases.length} releases <span aria-hidden="true">{browseOpen ? '−' : '+'}</span></button><div id="release-browser-fields" className="release-browser-fields" data-open={browseOpen}><label htmlFor="release-search">Search releases</label><input id="release-search" type="search" placeholder="Version, skill or change" value={query} onChange={e => { setQuery(e.target.value); setLimit(30); }}/>
      <div className="release-filters"><label htmlFor="release-year">Year</label><select id="release-year" value={year} onChange={e => {setYear(e.target.value); setLimit(30);}}><option value="all">All years</option>{years.map(y => <option key={y}>{y}</option>)}</select><span role="status">{searching ? 'Searching release notes…' : `${matches.length} releases`}</span></div>
      <nav className="release-list" aria-label="Release versions">{matches.slice(0,limit).map((r,index) => <Fragment key={r.id}>{(index === 0 || matches[index-1].publishedAt.slice(0,7) !== r.publishedAt.slice(0,7)) && <div className="release-month">{new Date(r.publishedAt).toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})}</div>}<Link onClick={openRelease} preventScrollReset to={`?version=${encodeURIComponent(r.tag)}`} aria-current={selected.id===r.id ? 'page' : undefined}><span>{r.tag}{r.prerelease && <small>Pre-release</small>}<time dateTime={r.publishedAt}>{new Date(r.publishedAt).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})}</time></span>{r.title !== r.tag && <div className="release-list-name">{r.title}</div>}</Link></Fragment>)}{!searching && matches.length === 0 && <div className="release-empty"><p>{needsArchive && failed ? 'No matches in available notes.' : 'No releases found.'}</p><button onClick={() => {setQuery(''); setYear('all'); setLimit(30);}}>Clear filters</button></div>}{matches.length > limit && <button type="button" onClick={() => setLimit(n => n+30)}>Show older releases ({matches.length-limit})</button>}</nav>
      <small className="release-sync">GitHub archive synced {formatDate(headers.fetchedAt)}</small></div>
    </aside>
    <article className="release-detail" id="release-detail" key={selected.id} aria-label={`Release ${selected.tag}`}>
      {requested && requested !== selected.tag && <p role="status" className="release-missing">Version not found. Showing the latest release.</p>}
      <header className="release-cover">
        <div className="release-meta"><span className="release-version">{selected.tag}</span><span className="release-status">{selected.prerelease ? 'Pre-release' : selected.id===releases.find(r=>!r.prerelease)?.id ? 'Latest release' : 'Release'}</span></div>
        <div className="release-title"><h2>{presentation.title}</h2></div>
        <div className="release-cover-bottom"><time dateTime={selected.publishedAt}>{formatDate(selected.publishedAt)}</time><a className="release-source" href={selected.url}><GithubLogo size={20} aria-hidden="true"/>View on GitHub</a></div>
      </header>
      <div className="release-notes" aria-busy={body === undefined && !failed}>
        {body === undefined
          ? <p>{failed ? 'Open the original notes on GitHub or retry above.' : 'Loading release notes…'}</p>
          : <Markdown remarkPlugins={[remarkGfm]} skipHtml components={{ h1: props => <h3>{props.children}</h3>, h2: props => <h3>{props.children}</h3>, img: props => <a href={props.src}>{props.alt || 'View image on GitHub'}</a>, a: props => <a {...props} href={props.href?.startsWith('/') ? `https://github.com${props.href}` : props.href} /> }}>{presentation.body || 'No release notes were provided for this version.'}</Markdown>}
      </div>
      <nav className="release-adjacent" aria-label="Adjacent releases">{selectedIndex > 0 && <Link preventScrollReset onClick={openRelease} to={`?version=${encodeURIComponent(releases[selectedIndex-1].tag)}`}><span>Newer release</span>{' '}<strong>{releases[selectedIndex-1].tag}</strong></Link>}{selectedIndex < releases.length-1 && <Link preventScrollReset onClick={openRelease} to={`?version=${encodeURIComponent(releases[selectedIndex+1].tag)}`}><span>Older release</span>{' '}<strong>{releases[selectedIndex+1].tag}</strong></Link>}</nav>
    </article></div>
  </div>;
}
