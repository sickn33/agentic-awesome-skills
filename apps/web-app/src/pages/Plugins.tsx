import { LocalProse } from '../i18n/LocalProse';
import { t, localLink } from '../i18n/site';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { MagnifyingGlass, Check, Copy, FolderOpen, GithubLogo } from '@phosphor-icons/react';
import { specializedPlugins } from '../data/specializedPlugins';
import { packJourneys, packTitles } from '../data/packJourneys';
import { usePageMeta } from '../hooks/usePageMeta';
import { buildPluginsMeta, toIndexableRoutePath } from '../utils/seo';
import { releaseFileUrl } from '../utils/catalogRelease';
import { skillCatalogId } from '../utils/releaseLinks.js';
import './Plugins.css';

const categoryLabels: Record<string, string> = { build: 'Development', design: 'Design & content', data: 'Data', agents: 'AI & automation', quality: 'Quality & security', growth: 'Growth' };

const packHosts = {
  Codex: { prefix: 'aasb-', guide: 'codex-plugin-surface' },
  'Claude Code': { prefix: 'agentic-bundle-', guide: 'claude-code-plugin-surface' },
} as const;
type PackHost = keyof typeof packHosts;

function PackSource({ id, host }: { id: string; host: PackHost }) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState('');
  const pluginId = packHosts[host].prefix + id;
  const source = releaseFileUrl(`plugins/${pluginId}`).replace('/blob/', '/tree/');
  async function copyId() {
    try {
      await navigator.clipboard.writeText(pluginId);
      setMessage(t('{host} plugin ID copied.', { host }));
    } catch {
      field.current?.focus();
      field.current?.select();
      setMessage(t('Select and copy the plugin ID.'));
    }
  }
  return <div className="packs-install-info">
    <label htmlFor="pack-id">{t('{host} plugin ID', { host })}</label>
    <div className="packs-id-row">
      <textarea id="pack-id" rows={3} spellCheck={false} ref={field} value={pluginId} readOnly onFocus={event => event.currentTarget.select()} />
      <button type="button" onClick={copyId} aria-label={t('Copy {host} plugin ID', { host })}><Copy size={20} aria-hidden="true"/></button>
    </div>
    <p role="status">{message}</p>
    <Link to={`/docs/plugins/#${packHosts[host].guide}`}>{t('{host} setup guide', { host })}</Link>
    <a href={source} target="_blank" rel="noreferrer"><GithubLogo size={20} aria-hidden="true"/>{t('View pack source')}</a>
  </div>;
}

export function Plugins() {
  const { search, hash } = useLocation();
  const currentPage = `${import.meta.env.BASE_URL}${localLink('/plugins/').slice(1)}${search}`;
  const [params, setParams] = useSearchParams();
  const requestedPack = specializedPlugins.find(pack => pack.id === params.get('pack') || pack.aliases.some(alias => alias === params.get('pack')));
  const categoryId = params.get('work') === 'all' ? 'all' : packJourneys.find(item => item.id === params.get('work'))?.id || (requestedPack ? packJourneys.find(item => item.packs.includes(requestedPack.id))?.id : null) || 'build';
  const category = packJourneys.find(item => item.id === categoryId);
  const [query, setQuery] = useState('');
  const [host, setHost] = useState<PackHost>('Codex');
  const filtered = useMemo(() => specializedPlugins.filter(pack => {
    if (category && !category.packs.includes(pack.id)) return false;
    const term = query.trim().toLowerCase();
    return !term || [t(packTitles[pack.id] || pack.name), packTitles[pack.id] || pack.name, pack.name, pack.id, ...Object.values(packHosts).map(({ prefix }) => prefix + pack.id), ...pack.aliases, pack.why, ...pack.skills].some(text => text.toLowerCase().includes(term));
  }), [category, query]);
  const active = filtered.find(pack => pack.id === requestedPack?.id) || filtered[0];
  usePageMeta(buildPluginsMeta(specializedPlugins.length));

  // Landing on a specific pack should lead to its details, even below
  // the mobile category filters. Keep a direct link to setup usable too.
  const directPack = !params.has('work') && requestedPack?.id;
  useEffect(() => {
    if (hash === '#pack-install' || hash === '#pack-library') {
      document.getElementById(hash.slice(1))?.scrollIntoView?.({ block: 'start' });
    } else if (directPack && !hash) {
      focusPack();
    }
  }, [directPack, hash]);

  function focusPack() {
    document.getElementById('pack-detail-title')?.focus({ preventScroll: true });
    document.getElementById('pack-detail')?.scrollIntoView?.({ block: 'start', behavior: 'instant' });
  }
  function chooseCategory(id: string) {
    setQuery('');
    setParams({ work: id }, { replace: true, preventScrollReset: true });
  }
  function choosePack(id: string) {
    setParams({ work: categoryId, pack: id }, { replace: true, preventScrollReset: true });
    if (window.matchMedia?.('(max-width: 760px)').matches) {
      requestAnimationFrame(focusPack);
    }
  }
  return <div className="packs-page brand-wrap">
    <header className="packs-intro">
      <div><h1>AAS Packs</h1><p>{t('Install related skills as one pack.')}</p><a className="packs-primary" href={`${currentPage}#pack-library`}>{t('Explore the packs')}</a><span className="packs-total">{specializedPlugins.length} {t('packs')}</span></div>
      <img src={`${import.meta.env.BASE_URL}illustrations/aas-packs.png`} width="1100" height="760" alt="Related SKILL.md manuals held together as one AAS pack."/>
    </header>
    <section className="packs-library" id="pack-library" aria-labelledby="packs-library-title">
      <header className="packs-library-heading"><h2 id="packs-library-title">{t('Choose your work')}</h2><p>{t('Browse packs and their included skills.')}</p></header>
      <div className="packs-categories" role="group" aria-label="Filter packs by work">
        {packJourneys.map(item => <button key={item.id} type="button" aria-pressed={categoryId === item.id} onClick={() => chooseCategory(item.id)}>{t(categoryLabels[item.id])}<span>{item.packs.length}</span></button>)}
        <button type="button" aria-pressed={categoryId === 'all'} onClick={() => chooseCategory('all')}>{t('All packs')}<span>{specializedPlugins.length}</span></button>
      </div>
      <div className="packs-browser">
        <aside className="packs-index" aria-label="Available packs">
          <label className="packs-search"><MagnifyingGlass size={20} aria-hidden="true"/><input type="search" aria-label={t('Filter packs')} placeholder={t('Find a pack')} value={query} onChange={event => setQuery(event.target.value)}/></label>
          <p className="packs-results" role="status">{filtered.length} {t(filtered.length === 1 ? 'pack' : 'packs')}{category ? ` · ${t(categoryLabels[category.id])}` : ''}</p>
          <div className="packs-options">{filtered.map(pack => <button key={pack.id} type="button" aria-pressed={active?.id === pack.id} aria-controls="pack-detail" onClick={() => choosePack(pack.id)}><span>{t(packTitles[pack.id] || pack.name)}</span><small>{pack.skills.length} {t('skills')}</small>{active?.id === pack.id && <Check size={20} aria-hidden="true"/>}</button>)}</div>
          {filtered.length === 0 && <div className="packs-empty"><p>{t('No packs match “{query}”.', { query })}</p><button type="button" onClick={() => setQuery('')}>{t('Clear search')}</button></div>}
        </aside>
        {active ? <article className="packs-detail" id="pack-detail" key={active.id} aria-labelledby="pack-detail-title">
          <header className="packs-detail-cover"><div className="packs-detail-meta"><FolderOpen size={28} aria-hidden="true"/><span>{active.skills.length} {t('skills in this pack')}</span></div><h2 id="pack-detail-title" tabIndex={-1}>{t(packTitles[active.id] || active.name)}</h2><p><LocalProse text={active.why} /></p><a className="packs-primary" href={`${currentPage}#pack-install`}>{t('Get plugin ID and setup steps')}</a></header>
          <div className="packs-detail-body">
            <section aria-labelledby="pack-contents-title"><h3 id="pack-contents-title">{t('Included skills')}</h3><div className="packs-skills">{active.skills.map(id => <Link key={id} to={toIndexableRoutePath(`/skill/${encodeURIComponent(skillCatalogId(id))}`)}>{id}</Link>)}</div></section>
            <details className="packs-notes"><summary>{t('Who it is for')}</summary><p><LocalProse text={active.audience} /></p></details>
            <details className="packs-notes"><summary>{t('A task to start with')}</summary>{active.defaultPrompts.map(prompt => <p key={prompt}>{prompt}</p>)}</details>
            {active.notFor.length > 0 && <details className="packs-notes"><summary>{t('Scope & limits')}</summary><ul>{active.notFor.map(limit => <li key={limit}>{limit}</li>)}</ul></details>}
            <footer id="pack-install" tabIndex={-1} aria-labelledby="pack-install-title">
              <h3 id="pack-install-title">{t('Set up')} {t(packTitles[active.id] || active.name)}</h3>
              <p>{t('Choose your agent. Find this ID in the AAS marketplace and review the pack before installing.')}</p>
              <div role="group" aria-label="Plugin host" className="packs-hosts">
                {(Object.keys(packHosts) as PackHost[]).map(name =>
                  <button key={name} type="button" aria-pressed={name === host} onClick={() => setHost(name)}>{name}</button>
                )}
              </div>
              <PackSource key={host} id={active.id} host={host} />
            </footer>
          </div>
        </article> : <div className="packs-no-selection"><FolderOpen size={48} aria-hidden="true"/><h2>{t('Try another search')}</h2><p>{t('Search by task, pack name or an included skill.')}</p><button className="packs-primary" onClick={() => { chooseCategory('all'); }}>{t('See all packs')}</button></div>}
      </div>
    </section>
    <section className="packs-next"><div><h2>{t('Need a different mix?')}</h2><p>{t('Ask your agent to choose a stack with AAS Core, or use the')} <Link to="/plugins/aas-core/">{t('AAS Core plugin for Codex and ChatGPT')}</Link>.</p><Link className="packs-primary" to={localLink('/aas-core/#compare')}>{t('Compare Core options')}</Link></div><div><h3>{t('Using your pack')}</h3><p>{t('Install it in a compatible agent, then give the agent a task. External tools and services need their own setup.')}</p><Link className="packs-guide-link" to="/docs/plugins/">{t('Read the installation guide')}</Link></div></section>
  </div>;
}
export default Plugins;
