import { LocalProse } from '../i18n/LocalProse';
import { t, localLink, currentLanguage } from '../i18n/site';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { VirtuosoGrid } from 'react-virtuoso';
import {
  categoryCounts, categoryFacet, createCatalogSearch, filterCatalogScope,
  MAX_QUERY_LENGTH, MAX_REQUIRED_LENGTH, searchMode, type SearchMode,
} from '../utils/catalogSearch';
import { CatalogNavigation } from '../components/CatalogNavigation';
import { CategoryRail } from '../components/CategoryRail';
import { TechnologyFilter } from '../components/TechnologyFilter';
import { categoryGroups, categoryLabel, technologyId, technologyLabel } from '../utils/catalogCategories';
import { GuidedDiscovery } from '../components/GuidedDiscovery';
import { SkillCollections } from '../components/SkillCollections';
import './CatalogExperience.css';
import { SkillCard } from '../components/SkillCard';
import { ShortlistReview } from '../components/ShortlistReview';
import OutcomeExplorer from '../components/OutcomeExplorer';
import WorkflowExplorer from '../components/WorkflowExplorer';
import { Icon } from '../components/ui/Icon';
import { useSkills } from '../context/SkillContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSkillShortlist } from '../hooks/useSkillShortlist';
import type { Skill, SyncMessage } from '../types';
import { seoLandingPages } from '../data/seoLandingPages';
import { buildHomeMeta, getHomeFaqItems, toIndexableRoutePath } from '../utils/seo';

const syncFeatureEnabled = (
  (import.meta as ImportMeta & { env: Record<string, string | undefined> }).env.VITE_ENABLE_SKILLS_SYNC === 'true'
);

const RISK_FILTERS = new Set(['all', 'safe', 'none', 'unknown', 'critical', 'offensive']);
const SOURCE_FILTERS = new Set(['all', 'official', 'community', 'self']);
const SCOPE_FILTERS = new Set(['all', 'shortlist']);
const VIEW_OPTIONS = new Set(['skills', 'workflows', 'collections']);
const SORT_OPTIONS = new Set(['default', 'stars', 'newest', 'az']);

function getInitialFilter(searchParams: URLSearchParams, key: string, fallback: string): string {
  return searchParams.get(key)?.trim() || fallback;
}

function getTechnologies(params: URLSearchParams, known: ReadonlySet<string> | null): string[] {
  const ids = params.getAll('technology').map(technologyId);
  return [...new Set(ids.filter((id) => id && (!known || known.has(id))))];
}

function getAllowedFilter(searchParams: URLSearchParams, key: string, allowed: ReadonlySet<string>, fallback: string): string {
  const value = getInitialFilter(searchParams, key, fallback);
  return allowed.has(value) ? value : fallback;
}

function getCategoryFilter(searchParams: URLSearchParams, categories: string[], skills: Skill[]): string {
  const value = categoryFacet(getInitialFilter(searchParams, 'category', 'all'));
  return !skills.length || categories.includes(value) || skills.some((s) => s.former_category === value) ? value : 'all';
}

function inCategory(skill: Skill, value: string) {
  return categoryFacet(skill.category) === value || skill.former_category === value;
}

/** Keep a ref pointing at the latest committed value without writing during render. */
function useLatest<T>(value: T): { readonly current: T } {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}

const isMacLike =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad|iPod/i.test(
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform ??
    '',
  );
const searchShortcutHint = isMacLike ? '⌘K' : 'Ctrl K';

export function Home(): React.ReactElement {
  const { skills, stars, loading, error, refreshSkills } = useSkills();
  const allCategoryStats = useMemo(() => categoryCounts(skills), [skills]);
  const categories = useMemo(() => {
    const ordered = Object.keys(allCategoryStats)
      .filter((category) => category !== 'uncategorized' && category !== 'all')
      .sort((a, b) => allCategoryStats[b] - allCategoryStats[a]);
    if (allCategoryStats.uncategorized) ordered.push('uncategorized');
    return ['all', ...ordered];
  }, [allCategoryStats]);
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setView] = useState(() => getAllowedFilter(searchParams, 'view', VIEW_OPTIONS, 'skills'));
  const SkillsHeading = view === 'skills' ? 'h1' : 'h2';
  const WorkflowHeading = view === 'workflows' ? 'h1' : 'h2';
  const CollectionsHeading = view === 'collections' ? 'h1' : 'h2';
  const [search, setSearch] = useState(() => getInitialFilter(searchParams, 'q', ''));
  const [debouncedSearch, setDebouncedSearch] = useState(() => getInitialFilter(searchParams, 'q', ''));
  const [categoryFilter, setCategoryFilter] = useState(() => getCategoryFilter(searchParams, categories, skills));
  // Keep the deep link intact until the selected catalog has loaded.
  const knownTechnologies = useMemo(() => skills.length
    ? new Set(skills.flatMap((skill) => skill.technologies ?? [])) : null, [skills]);
  const [technologies, setTechnologies] = useState(() => getTechnologies(searchParams, knownTechnologies));
  const [matchMode, setMatchMode] = useState<SearchMode>(() => searchMode(searchParams.get('match')));
  const [requiredTerms, setRequiredTerms] = useState(() => getInitialFilter(searchParams, 'required', ''));
  const [riskFilter, setRiskFilter] = useState(() => getAllowedFilter(searchParams, 'risk', RISK_FILTERS, 'all'));
  const [sourceFilter, setSourceFilter] = useState(() => getAllowedFilter(searchParams, 'source', SOURCE_FILTERS, 'all'));
  const [scopeFilter, setScopeFilter] = useState(() => getAllowedFilter(searchParams, 'scope', SCOPE_FILTERS, 'all'));
  const [sortBy, setSortBy] = useState(() => getAllowedFilter(searchParams, 'sort', SORT_OPTIONS, 'default'));
  const [discoveryGoal, setDiscoveryGoal] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(() => matchMode !== 'all' || Boolean(requiredTerms) || riskFilter !== 'all' || sourceFilter !== 'all');
  const [workflowFocus, setWorkflowFocus] = useState('');
  const { hash } = useLocation();
  const [activePanel, setActivePanel] = useState<'guided-discovery' | 'shortlist-review' | 'skill-collections' | null>(
    hash === '#shortlist-review' && scopeFilter === 'shortlist' ? 'shortlist-review' : null,
  );
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<SyncMessage | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchFocusRequest, setSearchFocusRequest] = useState(0);
  const {
    ids: shortlistIds, toggle: toggleShortlist, clear: clearShortlist,
    addMany: addToShortlist, removeMany, saveError,
  } = useSkillShortlist();
  // Set right before writing the URL ourselves so the URL->state listener below
  // can tell its own writes apart from browser navigation (back/forward) and
  // restore filters from the URL instead of letting them get overwritten back.
  const skipNextUrlSyncRef = useRef(false);
  // History may already contain our write while React Router still exposes the
  // previous params. Compare against the in-flight target on rapid changes.
  const pendingUrlSyncRef = useRef<string | null>(null);
  // Latest committed URL. The state->URL effect compares against this ref
  // instead of subscribing to searchParams, so it never re-fires on
  // back/forward navigation and overwrites the restored URL with stale state.
  const searchParamsRef = useLatest(searchParams);
  // setSearchParams is not referentially stable in react-router v8 (it is
  // rebuilt whenever location.search changes), so holding it in a ref keeps the
  // state->URL effect from re-running on every navigation.
  const setSearchParamsRef = useLatest(setSearchParams);

  const publishedCount = typeof __CATALOG_COUNT__ === 'number' ? __CATALOG_COUNT__ : 0;
  usePageMeta(buildHomeMeta(skills.length || publishedCount));

  const catalogCountLabel = loading && typeof __CATALOG_COUNT__ === 'number' ? __CATALOG_COUNT__.toLocaleString(currentLanguage()) : skills.length > 0 ? skills.length.toLocaleString(currentLanguage()) : '';

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearch(search), 100);
    return () => window.clearTimeout(timeoutId);
  }, [search]);

  useEffect(() => {
    const handleSearchShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setView('skills');
        setSearchFocusRequest((request) => request + 1);
      }
    };
    window.addEventListener('keydown', handleSearchShortcut);
    return () => window.removeEventListener('keydown', handleSearchShortcut);
  }, []);

  useEffect(() => {
    // Wait for the Skills view to become visible before focusing its input.
    if (searchFocusRequest > 0) searchInputRef.current?.focus();
  }, [searchFocusRequest]);

  // State -> URL: keep the address bar shareable/bookmarkable as the user
  // changes filters. Uses replace so typing in search does not pollute history.
  useEffect(() => {
    const next = new URLSearchParams();
    if (view !== 'skills') next.set('view', view);
    if (search) next.set('q', search);
    if (matchMode !== 'all') next.set('match', matchMode);
    if (requiredTerms) next.set('required', requiredTerms);
    if (categoryFilter !== 'all') next.set('category', categoryFilter);
    for (const id of technologies) next.append('technology', id);
    if (riskFilter !== 'all') next.set('risk', riskFilter);
    if (sourceFilter !== 'all') next.set('source', sourceFilter);
    if (scopeFilter !== 'all') next.set('scope', scopeFilter);
    if (sortBy !== 'default') next.set('sort', sortBy);
    if (next.toString() !== (pendingUrlSyncRef.current ?? searchParamsRef.current.toString())) {
      pendingUrlSyncRef.current = next.toString();
      skipNextUrlSyncRef.current = true;
      setSearchParamsRef.current(next, { replace: true });
    }
  }, [categoryFilter, technologies, matchMode, requiredTerms, riskFilter, scopeFilter, search, searchParamsRef, setSearchParamsRef, sortBy, sourceFilter, view]);

  // URL -> State: restore filters after browser back/forward navigation or a
  // manual address-bar edit. Without this, the state->URL effect would
  // immediately overwrite the restored URL with the stale in-memory filters.
  useEffect(() => {
    pendingUrlSyncRef.current = null;
    if (skipNextUrlSyncRef.current) {
      skipNextUrlSyncRef.current = false;
      return;
    }
    setView(getAllowedFilter(searchParams, 'view', VIEW_OPTIONS, 'skills'));
    const nextSearch = getInitialFilter(searchParams, 'q', '');
    setSearch(nextSearch);
    setDebouncedSearch(nextSearch); // avoid an unfiltered flash on load/nav
    setCategoryFilter(getCategoryFilter(searchParams, categories, skills));
    setTechnologies(getTechnologies(searchParams, knownTechnologies));
    setMatchMode(searchMode(searchParams.get('match')));
    setRequiredTerms(getInitialFilter(searchParams, 'required', ''));
    setRiskFilter(getAllowedFilter(searchParams, 'risk', RISK_FILTERS, 'all'));
    setSourceFilter(getAllowedFilter(searchParams, 'source', SOURCE_FILTERS, 'all'));
    setScopeFilter(getAllowedFilter(searchParams, 'scope', SCOPE_FILTERS, 'all'));
    setSortBy(getAllowedFilter(searchParams, 'sort', SORT_OPTIONS, 'default'));
  }, [categories, knownTechnologies, searchParams, skills]);

  const searchCatalog = useMemo(() => createCatalogSearch(skills), [skills]);
  const searchMatches = useMemo(() => searchCatalog(debouncedSearch, matchMode, requiredTerms),
    [searchCatalog, debouncedSearch, matchMode, requiredTerms]);

  const selectedIds = useMemo(() => new Set(shortlistIds), [shortlistIds]);
  const scope = useMemo(() => ({
    risk: riskFilter,
    source: sourceFilter,
    technologies,
    shortlist: scopeFilter === 'shortlist' ? selectedIds : null,
  }), [riskFilter, sourceFilter, technologies, scopeFilter, selectedIds]);
  const scopedSkills = useMemo(() => filterCatalogScope(searchMatches.skills, scope), [searchMatches, scope]);
  const categoryStats = useMemo(() => scopedSkills === skills ? allCategoryStats : categoryCounts(scopedSkills),
    [allCategoryStats, scopedSkills, skills]);
  const quickCategories = categories.filter((category) =>
    category === 'all' || category === categoryFilter || !scopedSkills.length || categoryStats[category] > 0
  ).slice(0, 6);
  const filteredSkills = useMemo(() => {
    const result = categoryFilter === 'all'
      ? [...scopedSkills]
      : scopedSkills.filter((skill) => inCategory(skill, categoryFilter));
    if (sortBy === 'stars') result.sort((a, b) => (stars[b.id] || 0) - (stars[a.id] || 0));
    if (sortBy === 'newest') result.sort((a, b) => (b.date_added || '').localeCompare(a.date_added || ''));
    if (sortBy === 'az') result.sort((a, b) => a.name.localeCompare(b.name));
    return result;
  }, [categoryFilter, scopedSkills, sortBy, stars]);

  // Only offer intersections that keep at least one result. A skill can use
  // several technologies, and still contributes to just one primary category.
  const technologyOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const skill of filteredSkills) {
      for (const id of skill.technologies || []) {
        if (!technologies.includes(id)) counts.set(id, (counts.get(id) || 0) + 1);
      }
    }
    return [...counts].sort(([a, left], [b, right]) =>
      right - left || technologyLabel(a).localeCompare(technologyLabel(b), 'en'));
  }, [filteredSkills, technologies]);

  // Offer only changes that lead to results. Never broaden a search implicitly.
  const anyWordCount = useMemo(() => {
    if (filteredSkills.length || matchMode !== 'all' || !/\S\s+\S/u.test(debouncedSearch)) return 0;
    const matches = searchCatalog(debouncedSearch, 'any', requiredTerms);
    const candidates = filterCatalogScope(matches.skills, scope);
    return categoryFilter === 'all' ? candidates.length : candidates.filter((skill) => inCategory(skill, categoryFilter)).length;
  }, [categoryFilter, debouncedSearch, filteredSkills.length, matchMode, requiredTerms, scope, searchCatalog]);

  const shortlistSkills = useMemo(() => skills.filter((skill) => selectedIds.has(skill.id)), [selectedIds, skills]);
  const missingIds = useMemo(() => {
    if (loading || error || shortlistSkills.length === shortlistIds.length) return [];
    const available = new Set(shortlistSkills.map((skill) => skill.id));
    return shortlistIds.filter((id) => !available.has(id));
  }, [loading, error, shortlistSkills, shortlistIds]);

  const showReview = () => {
    const panel = document.getElementById('shortlist-review') as HTMLDetailsElement | null;
    if (!panel) return;
    panel.open = true;
    panel.querySelector('summary')?.focus({ preventScroll: true });
    panel.scrollIntoView?.({ block: 'start' });
  };
  useEffect(() => {
    if (activePanel === 'shortlist-review' && view === 'skills' && !loading) showReview();
  }, [activePanel, view, loading]);

  const clearFilters = () => {
    setSearch('');
    setRequiredTerms('');
    setMatchMode('all');
    setCategoryFilter('all');
    setTechnologies([]);
    setRiskFilter('all');
    setSourceFilter('all');
    setScopeFilter('all');
    setSortBy('default');
  };

  const activeFilters: { key: string; label: string; remove: () => void }[] = [];
  if (search) activeFilters.push({ key: 'q', label: `${t('Search')}: ${search}`, remove: () => setSearch('') });
  if (matchMode !== 'all') activeFilters.push({ key: 'match', label: `${t('Match')}: ${t(matchMode === 'any' ? 'Any word' : 'Approximate')}`, remove: () => setMatchMode('all') });
  if (requiredTerms) activeFilters.push({ key: 'required', label: `${t('Required')}: ${requiredTerms}`, remove: () => setRequiredTerms('') });
  if (categoryFilter !== 'all') activeFilters.push({ key: 'category', label: `${t('Category')}: ${categoryLabel(categoryFilter)}`, remove: () => setCategoryFilter('all') });
  for (const id of technologies) activeFilters.push({
    key: `technology-${id}`, label: `${t('Technology')}: ${technologyLabel(id)}`,
    remove: () => setTechnologies(technologies.filter((value) => value !== id)),
  });
  if (riskFilter !== 'all') activeFilters.push({ key: 'risk', label: `${t('Risk:')} ${riskFilter}`, remove: () => setRiskFilter('all') });
  if (sourceFilter !== 'all') activeFilters.push({ key: 'source', label: `${t('Source')}: ${sourceFilter}`, remove: () => setSourceFilter('all') });
  if (scopeFilter !== 'all') activeFilters.push({ key: 'scope', label: t('My shortlist'), remove: () => setScopeFilter('all') });
  if (sortBy !== 'default') activeFilters.push({ key: 'sort', label: `${t('Sort')}: ${t({ stars: 'Community saves', newest: 'Newest', az: 'A to Z' }[sortBy] ?? 'Catalog order')}`, remove: () => setSortBy('default') });
  const resultsPending = loading || search !== debouncedSearch;
  const lengthError = search.length > MAX_QUERY_LENGTH
    ? `Shorten your search to ${MAX_QUERY_LENGTH} characters.`
    : requiredTerms.length > MAX_REQUIRED_LENGTH
      ? `Shorten required terms to ${MAX_REQUIRED_LENGTH} characters.`
      : null;

  const handleSync = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const response = await fetch('/api/refresh-skills', { method: 'POST' });
      const data = await response.json();
      if (data.success) {
        setSyncMsg(data.upToDate
          ? { type: 'info', text: 'Skills are already up to date.' }
          : { type: 'success', text: `Synced ${data.count} skills.` });
        if (!data.upToDate) await refreshSkills();
      } else {
        setSyncMsg({ type: 'error', text: String(data.error) });
      }
    } catch {
      setSyncMsg({ type: 'error', text: 'Network error' });
    } finally {
      setSyncing(false);
      window.setTimeout(() => setSyncMsg(null), 5000);
    }
  };

  return (
    <div className={`catalog-layout ${view !== 'skills' ? 'catalog-layout--wide' : ''}`}>
      <aside hidden={view !== 'skills'} className="catalog-rail" aria-label="Skill categories">
        <CategoryRail categories={categories} stats={categoryStats} total={scopedSkills.length} selected={categoryFilter} onSelect={setCategoryFilter} />
        <Link to={toIndexableRoutePath('/workbench')} className="catalog-rail__workbench">
          <Icon name="fileCode" size={17} />
          AAS Core Workbench
        </Link>
      </aside>

      <div className="catalog-content">
          <CatalogNavigation active={view as 'skills' | 'workflows' | 'collections'} onSelect={(next) => { setView(next); setActivePanel(null); }} />
        {saveError && <p className="catalog-notice" role="alert">{saveError}</p>}
        <div hidden={view !== 'skills'}>
        <section className="catalog-hero">
          <SkillsHeading>{t('Find the skills for your next project.')}</SkillsHeading>
          <p>{t('Explore {count} reusable playbooks.', { count: catalogCountLabel })} <span><Link className="underline underline-offset-4" to="/docs/choosing-agent-skills/">{t('Compare a few candidates')}</Link> {t('or let your agent choose with')} <Link className="underline underline-offset-4" to={localLink('/aas-core/')}>AAS Core</Link>.</span></p>


          <label className="catalog-search">
            <span className="sr-only">{t('Search skills')}</span>
            <Icon name="search" size={23} />
            <input
              type="search"
              aria-label={t('Search skills')}
              aria-controls="catalog-results"
              aria-describedby="catalog-search-status"
              placeholder={t('Search skills, tools, or workflows')}
              maxLength={MAX_QUERY_LENGTH}
              value={search}
              ref={searchInputRef}
              onChange={(event) => setSearch(event.target.value)}
            />
            <kbd>{searchShortcutHint}</kbd>
          </label>

          <details className="catalog-advanced platform-panel" open={advancedOpen} onToggle={(event) => setAdvancedOpen(event.currentTarget.open)}>
            <summary>{t('Advanced filters')} <span>{[matchMode !== 'all', Boolean(requiredTerms), riskFilter !== 'all', sourceFilter !== 'all'].filter(Boolean).length} {t('active')}</span></summary>
            <div className="platform-panel__body">          <div className="catalog-search-options">
            <label>{t('Match')}
              <select aria-label={t('Search matching')} value={matchMode} onChange={(event) => setMatchMode(searchMode(event.target.value))}>
                <option value="all">{t('All words')}</option>
                <option value="any">{t('Any word')}</option>
                <option value="fuzzy">{t('Approximate')}</option>
              </select>
            </label>
            <label>{t('Must also include')}
              <input aria-label={t('Required search terms')} type="text" value={requiredTerms} maxLength={MAX_REQUIRED_LENGTH} placeholder="e.g. postgres" onChange={(event) => setRequiredTerms(event.target.value)} />
            </label>
          </div>
          <p className="catalog-note">{t(matchMode === 'fuzzy' ? 'Approximate matching allows gaps between letters. Required terms still match whole words.' : 'Match whole words and known aliases across names, descriptions, categories, technologies and tags.')} {t('Results keep catalog order unless you choose another sort.')}</p>

<div className="catalog-toolbar">              <label>
                <span className="sr-only">{t('Filter by risk')}</span>
                <select aria-label={t('Filter by risk')} value={riskFilter} onChange={(event) => setRiskFilter(event.target.value)}>
                  <option value="all">{t('All risk levels')}</option>
                  <option value="safe">{t('Safe')}</option>
                  <option value="none">{t('None')}</option>
                  <option value="unknown">{t('Unknown')}</option>
                  <option value="critical">{t('Critical')}</option>
                  <option value="offensive">{t('Offensive')}</option>
                </select>
              </label>
              <label>
                <span className="sr-only">{t('Filter by source')}</span>
                <select aria-label={t('Filter by source')} value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value)}>
                  <option value="all">{t('All sources')}</option>
                  <option value="official">{t('Official')}</option>
                  <option value="community">{t('Community')}</option>
                  <option value="self">{t('Self')}</option>
                </select>
              </label>
</div></div>
          </details>

          <div className="catalog-mobile-categories" aria-label="Quick category filters">
            {quickCategories.map((category) => (
              <button
                key={category}
                type="button"
                className={categoryFilter === category ? 'is-active' : ''}
                aria-pressed={categoryFilter === category}
                onClick={() => setCategoryFilter(category)}
              >
                {categoryLabel(category)}
              </button>
            ))}
          </div>

          <div className="catalog-toolbar">
            <div>
              <label>
                <span className="sr-only">{t('Filter by category')}</span>
                <select aria-label={t('Filter by category')} value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                  {!categories.includes(categoryFilter) && (
                    <option value={categoryFilter}>Previous category · {categoryLabel(categoryFilter)} ({filteredSkills.length})</option>
                  )}
                  <option value="all">{categoryLabel('all')}</option>
                  {categoryGroups(categories).map((group) => (
                    <optgroup key={t(group.name)} label={t(group.name)}>
                      {group.categories.map((category) => (
                        <option key={category} value={category}>
                          {categoryLabel(category)} ({categoryStats[category] || 0})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              {(loading || technologyOptions.length > 0 || technologies.length > 0) && (
                <TechnologyFilter options={technologyOptions} adding={technologies.length > 0}
                  onSelect={(id) => setTechnologies([...technologies, id])} />
              )}
              <label>
                <span className="sr-only">{t('Filter by shortlist')}</span>
                <select aria-label={t('Filter by shortlist')} value={scopeFilter} onChange={(event) => setScopeFilter(event.target.value)}>
                  <option value="all">{t('Full catalog')}</option>
                  <option value="shortlist">{t('My shortlist')} ({shortlistSkills.length})</option>
                </select>
              </label>
              <label>
                <span className="sr-only">{t('Sort skills')}</span>
                <select aria-label={t('Sort skills')} value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                  <option value="default">{t('Catalog order')}</option>
                  <option value="stars">{t('Community saves')}</option>
                  <option value="newest">{t('Newest')}</option>
                  <option value="az">{t('A to Z')}</option>
                </select>
              </label>
            </div>

          </div>
          {activeFilters.length > 0 && <div className="catalog-active-filters" role="group" aria-label="Active filters">
            {activeFilters.map((filter) => <button key={filter.key} type="button" aria-label={`Remove ${filter.label}`} title={filter.label} onClick={filter.remove}>
              <span>{filter.label}</span><span aria-hidden="true">×</span>
            </button>)}
            <button type="button" className="catalog-active-filters__clear" onClick={clearFilters}>{t('Clear all filters')}</button>
          </div>}
          <p id="catalog-search-status" className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {loading ? 'Loading skills…' : error && skills.length === 0 ? 'Unable to load skills.' : resultsPending ? 'Updating results…' : lengthError || `${filteredSkills.length.toLocaleString(currentLanguage())} ${filteredSkills.length === 1 ? 'skill' : 'skills'} found.`}
          </p>
        </section>

        {(shortlistIds.length > 0 || activePanel === 'shortlist-review') && <div className="catalog-selection-bar" aria-label="Current selection">
          <span>{shortlistSkills.length} selected{missingIds.length > 0 && ` · ${missingIds.length} unavailable`}</span>
          <button type="button" aria-expanded={activePanel === 'shortlist-review'} aria-controls="shortlist-review" onClick={() => activePanel === 'shortlist-review' ? showReview() : setActivePanel('shortlist-review')}>{t('Review shortlist')}</button>
          <button type="button" onClick={() => setView('collections')}>{t('Save as collection')}</button>
        </div>}
        {activePanel && <button className="catalog-close-panel" type="button" onClick={() => { const trigger = document.querySelector<HTMLButtonElement>(`button[aria-controls="${activePanel}"]`); setActivePanel(null); trigger?.focus(); }}>Close panel</button>}
        <div hidden={activePanel !== 'shortlist-review'}>
          <details className="platform-panel" id="shortlist-review">
            <summary>Review your shortlist <span>{shortlistSkills.length} selected</span></summary>
            <div className="platform-panel__body">
              {missingIds.length > 0 && (
                <div className="catalog-notice">
                  <p>These saved IDs are unavailable in this catalog. Comparison and sharing include only available skills.</p>
                  <p className="collection-ids">{missingIds.join(', ')}</p>
                  <button type="button" onClick={() => removeMany(missingIds)}>Remove unavailable IDs</button>
                </div>
              )}
              <ShortlistReview suggestedGoal={discoveryGoal} skills={shortlistSkills}
                onRemove={toggleShortlist} onClear={clearShortlist} />
            </div>
          </details>
        </div>

        <section id="catalog-results" className="catalog-results" aria-labelledby="catalog-results-title" aria-busy={resultsPending}>
          <header>
            <div>
              <h2 id="catalog-results-title">{filteredSkills.length.toLocaleString(currentLanguage())} {t(filteredSkills.length === 1 ? 'skill' : 'skills')}</h2>
              <p>{t('Read the instructions and requirements before choosing.')}</p>
            </div>
            {syncFeatureEnabled ? (
              <button type="button" onClick={() => void handleSync()} disabled={syncing}>
                <Icon name="refresh" size={16} className={syncing ? 'animate-spin' : ''} />
                {syncing ? 'Syncing…' : 'Sync skills'}
              </button>
            ) : null}
          </header>

          {syncMsg && <p className={`catalog-message catalog-message--${syncMsg.type}`}>{syncMsg.text}</p>}

          {loading ? (
            <div data-testid="loader" className="catalog-loading" aria-label="Loading skills">
              {[...Array(5)].map((_, index) => <div key={index} />)}
            </div>
          ) : error && skills.length === 0 ? (
            <div className="catalog-empty">
              <Icon name="alertCircle" size={28} />
              <h3>Unable to load skills</h3>
              <p>{error}</p>
              <button type="button" onClick={() => void refreshSkills()}>Retry loading catalog</button>
            </div>
          ) : filteredSkills.length === 0 ? (
            <div className="catalog-empty">
              <Icon name="search" size={28} />
              <h3>{t(lengthError ? 'Search too long' : 'No skills found')}</h3>
              <p>{lengthError || t(scopedSkills.length || anyWordCount
                ? 'Change one filter and keep the others.'
                : 'Try a broader search or another category.')}</p>
              <div className="catalog-recovery">
                {!resultsPending && scopedSkills.length > 0 && (
                  <button type="button" onClick={() => setCategoryFilter('all')}>
                    Search all categories ({scopedSkills.length})
                  </button>
                )}
                {!resultsPending && anyWordCount > 0 && (
                  <button type="button" onClick={() => setMatchMode('any')}>
                    Match any word ({anyWordCount})
                  </button>
                )}
                <button type="button" onClick={clearFilters}>{t('Clear filters')}</button>
              </div>
            </div>
          ) : (
            <VirtuosoGrid
              useWindowScroll
              totalCount={filteredSkills.length}
              listClassName="catalog-result-list"
              itemContent={(index) => {
                const skill = filteredSkills[index];
                return <SkillCard key={skill.id} skill={skill} starCount={stars[skill.id] || 0} matchExplanation={searchMatches.explanation(skill)} shortlisted={selectedIds.has(skill.id)} onToggleShortlist={toggleShortlist} />;
              }}
            />
          )}
        </section>

        </div>
        <div hidden={view !== 'workflows'}>
          <header className="catalog-view-header"><WorkflowHeading>Start from a workflow.</WorkflowHeading><p>Explore ordered paths, inspect their candidates, and let your agent make the selection.</p></header>
          <GuidedDiscovery onWorkflow={(id) => { setWorkflowFocus(id); requestAnimationFrame(() => document.getElementById('catalog-workflows')?.scrollIntoView({ block: 'start' })); }} />
          <div id="catalog-workflows"><WorkflowExplorer key={workflowFocus} initialQuery={workflowFocus} catalog={skills} shortlistIds={shortlistIds} onToggleShortlist={toggleShortlist} /></div>
          <details className="platform-panel"><summary>Explore by outcome</summary><div className="platform-panel__body"><OutcomeExplorer catalog={skills} onGoalChange={setDiscoveryGoal} /></div></details>
        </div>
        <div hidden={view !== 'collections'} className="catalog-collection-view">
          <header className="catalog-view-header"><CollectionsHeading>Your saved collections.</CollectionsHeading><p>Named skill selections saved on this device. Import or export a backup to move them.</p></header>
          <SkillCollections shortlistIds={shortlistIds} availableIds={skills.map((skill) => skill.id)} onAdd={addToShortlist} standalone />
        </div>
      </div>
      <nav className="platform-panel platform-panel__body catalog-discovery" aria-label="Catalog hubs">
        <h2>{t('Browse skills and setup guides')}</h2>
        <p>{t('Explore every skill in the directory, or start with a guide for your coding agent.')}</p>
        <ul>
          <li><Link to="/directory/">{t('Browse all skills A–Z')}</Link></li>
          <li><Link to="/docs/marketing-skills/">Choose a writing skill or diagnose a signup problem</Link></li>
          <li><Link to="/docs/nextjs-app-router-code-review/">Review a Next.js route and its cache behavior</Link></li>
          <li><Link to="/docs/walkthrough/">Follow a setup walkthrough</Link></li>
          <li><Link to="/docs/faq/">Check installation and usage questions</Link></li>
          <li><Link to="/research/">See catalog statistics and methods</Link></li>
          <li><Link to="/workbench/">Review an AAS stack and plan</Link></li>
          <li><Link to={localLink('/plugins/')}>Compare specialized plugin packs</Link></li>
          {seoLandingPages.map((page) => <li key={page.slug}><Link to={`/topics/${encodeURIComponent(page.slug)}/`}><LocalProse text={page.h1} /></Link></li>)}
        </ul>
      </nav>
      <section className="platform-panel platform-panel__body" aria-label="Catalog questions">{getHomeFaqItems(skills.length).map((item) => <div key={item.question}><h2><LocalProse text={item.question} /></h2><p><LocalProse text={item.answer} /></p></div>)}</section>
    </div>
  );
}

export default Home;
