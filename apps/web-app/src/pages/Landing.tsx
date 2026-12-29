import { t, localLink, currentLanguage } from '../i18n/site';
import { Link, Navigate, useLocation } from 'react-router';
import { XLogo, GithubLogo, BookOpen } from '@phosphor-icons/react';
import AgentSetup from '../components/AgentSetup';
import { HomeSupporters } from '../components/HomeSupporters';
import './Landing.css';
import './LandingPolish.css';
import { WorkflowDemo } from '../components/WorkflowDemo';
import { buildLandingMeta, getCatalogCountLabel } from '../utils/seo';
import { usePageMeta } from '../hooks/usePageMeta';
import projectIdentity from '../data/projectIdentity.json';

export function Landing() {
  const { hash } = useLocation();
  const catalogCount = typeof __CATALOG_COUNT__ === 'number' ? __CATALOG_COUNT__ : 0;
  usePageMeta(buildLandingMeta(catalogCount));
  if (hash === '#recorded-example' || hash === '#get-started') {
    return <Navigate replace to={localLink(hash === '#recorded-example' ? '/aas-core/#recorded-example' : '/aas-core/#connect')} />;
  }
  return <div className="brand-home">
    <section className="brand-hero brand-wrap" aria-labelledby="hero-title">
      <div><h1 id="hero-title">{t('Your agent.')}<br /><span className="hero-accent">{t('The right skills.')}</span></h1><p>{t('Explore {count} reusable AI agent skills for Claude Code, Codex, Cursor and other coding agents.', { count: catalogCount ? catalogCount.toLocaleString(currentLanguage()) + '+' : getCatalogCountLabel(catalogCount) })}</p><div className="action-row"><Link className="brand-button" to={localLink('/core/')}>{t('Browse skills')}</Link><Link className="text-action" to={localLink('/aas-core/')}>{t('Get started')}</Link><Link className="text-action" to={localLink('/plugins/')}>{t('Browse packs')}</Link></div></div>
      <figure className="brand-video"><video controls playsInline preload="none" poster={`${import.meta.env.BASE_URL}videos/aas-introduction-cinetic-poster${window.matchMedia?.('(max-width: 700px)')?.matches ? '-small' : ''}.webp`} aria-label="AAS introduction video"><source src="https://aaskills.tech/videos/aas-introduction-cinetic.mp4" type="video/mp4" /><a href="https://aaskills.tech/videos/aas-introduction-cinetic.mp4">{t('Watch the introduction')}</a></video><figcaption>{t('AAS in under a minute')}</figcaption></figure>
    </section>
    <section className="home-identity brand-wrap" aria-labelledby="identity-title">
      <h2 id="identity-title">{t('About {name}', { name: projectIdentity.name })}</h2>
      <p>{t(projectIdentity.description)}</p>
      <p>{t(projectIdentity.licenseSummary)}</p>
      <p>{t(projectIdentity.nextStep)}</p>
      <nav aria-label="Project and installation">
        {projectIdentity.links.map((link) => link.href.startsWith('/')
          ? <Link key={link.href} to={localLink(link.href)}>{t(link.label)}</Link>
          : <a key={link.href} href={link.href}>{t(link.label)}</a>)}
      </nav>
    </section>
    <div className="brand-wrap"><AgentSetup /></div>
    <section className="home-story brand-wrap" aria-labelledby="method-title">
      <div className="home-section-head"><span className="home-eyebrow">{t('What is AAS?')}</span><h2 id="method-title">{t('Instructions.')}<br /><span>{t('Ready to reuse.')}</span></h2><p>{t('A skill is a file of instructions, with examples and resources. Your agent reads it to carry out a task.')}</p><Link className="text-action" to="/docs/getting-started/">{t('How skills work')}</Link></div>
      <img className="skill-editorial-art" src={`${import.meta.env.BASE_URL}illustrations/aas-skill-manual.png`} alt="A reusable SKILL.md manual, with examples and resources, for Codex, Claude Code, Cursor, T3 Code and Antigravity." width="1200" height="1080" />
    </section>
    <section className="home-start brand-wrap" aria-labelledby="start-title"><WorkflowDemo /><div className="workflow-copy"><div className="home-section-head"><h2 id="start-title">{t('Your agent.')}<br />{t('Your workflow.')}</h2></div><ol className="start-steps"><li><span>01</span><h3>{t('Choose skills')}</h3><p>{t('Ask your agent through Core, or choose a pack.')}</p><Link to={localLink('/aas-core/#recorded-example')}>{t('See a Core example')}</Link></li><li><span>02</span><h3>{t('Add it to your agent')}</h3><p>{t('Install the selected skills in your app.')}</p><Link to={localLink('/docs/')}>{t('Setup guides')}</Link></li><li><span>03</span><h3>{t('Give it a task')}</h3><p>{t('Your agent follows the instructions. You review the result.')}</p><Link to="/docs/usage/">{t('Usage guide')}</Link></li></ol></div></section>
    <section className="home-choice" aria-labelledby="choice-title"><div className="brand-wrap"><div className="home-section-head"><h2 id="choice-title">{t('Start with your task')}</h2></div><div className="home-choice-options"><article><img className="choice-art" src={`${import.meta.env.BASE_URL}illustrations/aas-core.png`} alt="AAS Core: a reviewable selection with skill IDs, catalog version and project target." width="1100" height="760" loading="lazy" /><span className="home-eyebrow">AAS Core</span><h3>{t('Ask your agent')}</h3><p>{t('Your agent finds skills. Core validates the selection for you to review.')}</p><Link className="brand-button" to={localLink('/aas-core/#connect')}>{t('Connect your agent')}</Link></article><article><img className="choice-art" src={`${import.meta.env.BASE_URL}illustrations/aas-packs.png`} alt="AAS Packs: related skill manuals grouped into one collection." width="1100" height="760" loading="lazy" /><span className="home-eyebrow">AAS Packs</span><h3>{t('Install a collection')}</h3><p>{t('Related skills, grouped by task and installed together.')}</p><Link className="text-action" to={localLink('/plugins/')}>{t('Explore the packs')}</Link></article></div></div></section>
    <section className="home-open"><div className="brand-wrap"><h2>{t('Open source.')}<br /><span>{t('Yours to build on.')}</span></h2><div className="open-actions"><p>{t('Explore the code. Make it yours.')}</p><div className="open-links"><a className="open-github" href="https://github.com/sickn33/agentic-awesome-skills"><GithubLogo size={32} weight="fill" aria-hidden="true"/><span><strong>{t('View on GitHub')}</strong><small>sickn33 / agentic-awesome-skills</small></span></a><Link className="open-license" to="/trust/"><BookOpen size={22} aria-hidden="true"/><span>{t('Sources & licenses')}</span></Link></div></div></div></section>
    <HomeSupporters />
    <section className="home-faq brand-wrap" aria-labelledby="faq-title">
      <header className="faq-heading"><h2 id="faq-title">{t('Frequently asked questions')}</h2><Link className="text-action" to={localLink('/docs/')}>{t('Read the guides')}</Link></header>
      <div className="faq-answers">
        <article><h3>{t('What does AAS add to my agent?')}</h3><p>{t('Reusable instructions for specific tasks, with examples and resources. Your agent reads them and applies them to your project.')}</p></article>
        <article><h3>{t('Which agents can I use?')}</h3><p>{t('AAS supports Codex, Claude Code, Cursor and other agents that read skill files. In Codex, you can install individual')} <Link to="/docs/codex-cli-skills/">{t('Codex skills')}</Link> {t('or choose from')} <Link to="/docs/plugins/">{t('Codex plugins')}</Link>.</p></article>
        <article><h3>{t('Do I need the whole library?')}</h3><p>{t('No. Install a few skills or a pack. To compare skills first, try the')} <Link to="/plugins/aas-core/">{t('AAS Core plugin for Codex and ChatGPT')}</Link>.</p></article>
        <article><h3>{t('Can I change the instructions?')}</h3><p>{t('Yes. Skills are readable files. Adapt them to your project while respecting their licenses and attribution.')}</p></article>
      </div>
    </section>
    <section className="brand-wrap founder-strip" aria-label="Project"><a href="https://github.com/sickn33" className="founder-profile"><img src={`${import.meta.env.BASE_URL}maintainer-avatar.jpg`} alt="sickn33" width="64" height="64" /><span><span>{t('Maintained by')}</span><strong>@sickn33</strong></span></a><nav className="founder-links" aria-label="AAS and Nick on X"><a className="founder-social" href="https://x.com/AASkills_" target="_blank" rel="noopener noreferrer" aria-label="Follow AAS @AASkills_ on X"><XLogo size={28} aria-hidden="true"/><span><strong>{t('Follow AAS')}</strong><small>@AASkills_</small></span></a><a className="founder-social" href="https://x.com/sickn33" target="_blank" rel="noopener noreferrer" aria-label="Follow Nick @sickn33 on X"><XLogo size={28} aria-hidden="true"/><span><strong>{t('Follow Nick')}</strong><small>@sickn33</small></span></a><Link className="founder-about" to="/contribute/">{t('Contribute to AAS')}</Link></nav></section>
  </div>;
}
export default Landing;
