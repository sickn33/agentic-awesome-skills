import './Brand.css';
import { Suspense, lazy, useLayoutEffect, useRef } from 'react';
import { BrowserRouter as Router, Link, NavLink, Route, Routes, Navigate, useLocation, useNavigationType } from 'react-router';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { isLocalPreview, redactAnalyticsUrl, measureProductionSpeed } from './utils/analyticsPrivacy';
import { Analytics } from '@vercel/analytics/react';
import { Icon } from './components/ui/Icon';

const Contribute = lazy(() => import('./pages/Contribute'));
const Changelog = lazy(() => import('./pages/Changelog'));
const Research = lazy(() => import('./pages/Research'));
const CoreOverview = lazy(() => import('./pages/CoreOverview').then(module => ({ default: module.CoreOverview })));
const Sponsors = lazy(() => import('./pages/Sponsors'));
const InformationPage = lazy(() => import('./pages/InformationPage'));
const Landing = lazy(() => import('./pages/Landing'));
const SkillDirectory = lazy(() => import('./pages/SkillDirectory'));
const Home = lazy(() => import('./pages/Home'));
const SharedSelection = lazy(() => import('./pages/SharedSelection'));
const SkillDetail = lazy(() => import('./pages/SkillDetail'));
const Workbench = lazy(() => import('./pages/Workbench'));
const Plugins = lazy(() => import('./pages/Plugins'));
const Docs = lazy(() => import('./pages/Docs'));
const TopicLanding = lazy(() => import('./pages/TopicLanding'));
const NotFound = lazy(() => import('./pages/NotFound'));
const CatalogRouteProvider = lazy(() => import('./context/CatalogRouteProvider'));

function CoreRoute(): React.ReactElement {
  const { hash } = useLocation();
  const legacySections: Record<string, string> = {
    '#section-0': '/aas-core/#recorded-example', '#section-1': '/docs/aas-core/#validate-and-preview-the-plan',
    '#section-2': '/docs/aas-core/#configure-the-local-mcp', '#section-3': '/aas-core/#connect',
    '#section-4': '/docs/aas-core/#use-the-reviewed-selection', '#section-5': '/trust/',
  };
  return legacySections[hash] ? <Navigate replace to={legacySections[hash]} /> : <CoreOverview />;
}

function PrimaryNavigation(): React.ReactElement {
  const { pathname } = useLocation();
  const entries = [
    { label: 'Core', href: '/aas-core/', active: pathname.startsWith('/aas-core') },
    { label: 'Catalog', href: '/core/', active: /^\/(core|directory|skill|topics)(\/|$)/.test(pathname) },
    { label: 'Packs', href: '/plugins/', active: pathname.startsWith('/plugins') },
    { label: 'Docs', href: '/docs/', active: /^\/(docs|workbench)(\/|$)/.test(pathname) },
    { label: 'Contribute', href: '/contribute/', active: /^\/(contribute|sponsors)(\/|$)/.test(pathname) },
    { label: 'Changelog', href: '/changelog/', active: pathname.startsWith('/changelog') },
  ];
  return <nav className="app-nav" aria-label="Primary navigation">{entries.map((entry) => <Link key={entry.href} to={entry.href} aria-current={entry.active ? 'page' : undefined} className={`app-nav__link ${entry.active ? 'is-active' : ''}`}>{entry.label}</Link>)}</nav>;
}

const mobileLinks = [
  ['Core', '/aas-core/'],
  ['Catalog', '/core/'],
  ['All skills A–Z', '/directory/'],
  ['Packs', '/plugins/'],
  ['Docs', '/docs/'],
  ['Sponsors', '/sponsors/'],
  ['Contribute', '/contribute/'],
  ['Research', '/research/'],
  ['Changelog', '/changelog/'],
  ['Overview', '/'],
] as const;

function closeMenu(event: React.MouseEvent<HTMLAnchorElement>) {
  const menu = event.currentTarget.closest('details');
  if (menu) menu.open = false;
}

// A client-side navigation from the bottom of a long page should reveal the
// destination. Leave fragments, filters and history restoration to their owners.
function PageStart() {
  const { pathname, hash } = useLocation();
  const navigation = useNavigationType();
  const previous = useRef(pathname);
  useLayoutEffect(() => {
    const changed = pathname !== previous.current;
    previous.current = pathname;
    if (!changed || hash || navigation === 'POP') return;
    document.scrollingElement?.scrollTo?.({ top: 0, left: 0, behavior: 'instant' });
    document.querySelector<HTMLElement>('main.app-main')?.focus({ preventScroll: true });
  }, [pathname, hash, navigation]);
  return null;
}

function App(): React.ReactElement {
  const logoSrc = `${import.meta.env.BASE_URL}aas-wordmark.png`;

  return (
    <Router basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <div className="app-shell min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)]">
        <header className="app-header">
          <div className="app-header__inner">
            <Link to="/" className="brand-link" aria-label="Agentic Awesome Skills home">
              <img
                src={logoSrc}
                alt="AAS"
                className="brand-link__logo"
              />
              <span className="brand-link__name">
                Agentic Awesome Skills
              </span>
            </Link>

            <PrimaryNavigation />

            <div className="app-header__actions">
              <a
                href="https://github.com/sickn33/agentic-awesome-skills"
                target="_blank"
                rel="noreferrer"
                className="github-link"
              >
                <Icon name="github" size={19} weight="fill" />
                <span>View on GitHub</span>
              </a>

              <details className="mobile-nav">
                <summary aria-label="Open navigation">Menu</summary>
                <nav aria-label="Mobile navigation">
                  {mobileLinks.map(([label, path]) => (
                    <NavLink key={path} to={path} onClick={closeMenu}>{label}</NavLink>
                  ))}
                  <a href="https://github.com/sickn33/agentic-awesome-skills" target="_blank" rel="noreferrer" onClick={closeMenu}>View on GitHub</a>
                </nav>
              </details>
            </div>
          </div>
        </header>

        <main className="app-main" tabIndex={-1}>
          <PageStart />
          <Suspense
            fallback={
              <div className="flex min-h-[40vh] items-center justify-center text-sm text-[var(--text-muted)]">
                Loading...
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route element={<CatalogRouteProvider />}>
                <Route path="/core" element={<Home />} />
                <Route path="/directory" element={<SkillDirectory />} />
                <Route path="/share" element={<SharedSelection />} />
                <Route path="/topics/:slug" element={<TopicLanding />} />
                <Route path="/skill/:id" element={<SkillDetail />} />
              </Route>
              <Route path="/research" element={<Research />} />
              <Route path="/aas-core" element={<CoreRoute />} />
              <Route path="/teams" element={<InformationPage />} />
              <Route path="/contribute" element={<Contribute />} />
              <Route path="/changelog" element={<Changelog />} />
              <Route path="/sponsors" element={<Sponsors />} />
              <Route path="/trust" element={<InformationPage />} />
              <Route path="/plugins" element={<Plugins />} />
              <Route path="/plugins/aas-core" element={<InformationPage />} />
              <Route path="/plugins/aas-core/privacy" element={<InformationPage />} />
              <Route path="/plugins/aas-core/terms" element={<InformationPage />} />
              <Route path="/plugins/aas-core/support" element={<InformationPage />} />
              <Route path="/docs" element={<Docs />} />
              <Route path="/docs/:slug" element={<Docs />} />
              <Route path="/workbench" element={<Workbench />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>

        <footer className="app-footer">
          <p>Independent, community-curated project. Review skills before use.</p>
          <nav aria-label="Footer navigation">
            <Link to="/aas-core/">AAS Core</Link><Link to="/core/">Skill catalog</Link><Link to="/directory/">All skills A–Z</Link>
            <Link to="/docs/">Guides</Link>
            <Link to="/sponsors/">Sponsors</Link><Link to="/contribute/">Contribute</Link><Link to="/research/">Research</Link><Link to="/changelog/">Changelog</Link>
            <Link to="/trust/">Trust & transparency</Link>
            <a href="https://github.com/sickn33/agentic-awesome-skills/blob/main/PRIVACY.md">Privacy</a>
            <a href="https://github.com/sickn33/agentic-awesome-skills/blob/main/TERMS.md">Terms</a>
            <a href="https://github.com/sickn33/agentic-awesome-skills/blob/main/SECURITY.md">Security</a>
            <a href="https://github.com/sickn33/agentic-awesome-skills#contributing" target="_blank" rel="noreferrer">Project & contributions</a>
          </nav>
        </footer>
      </div>
      {!isLocalPreview(window.location.hostname) && (
        <Analytics beforeSend={(event) => ({ ...event, url: redactAnalyticsUrl(event.url) })} />
      )}
      {measureProductionSpeed(window.location.hostname) && (
        <SpeedInsights
          sampleRate={0.05}
          beforeSend={(event) => ({ ...event, url: redactAnalyticsUrl(event.url) })}
        />
      )}
    </Router>
  );
}

export default App;
