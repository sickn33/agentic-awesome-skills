import { t, localLink } from '../i18n/site';
import { informationMetadata } from '../utils/pageMetadata.js';
import { CoreRecordedExample } from './CoreRecordedExample';
import { CoreComparison } from '../utils/coreComparison.js';
import pages from '../data/informationPages.json';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Terminal } from '@phosphor-icons/react';
import { usePageMeta } from '../hooks/usePageMeta';
import { agents, agentPromptUrl, type AgentName } from '../utils/agentLinks';
import './CoreOverview.css';

const selectionPrompt = 'Inspect this repository and identify its capability areas. Use AAS Core to search the complete catalog and read candidate skills and their requirements. Compare candidates for each area, report gaps, and choose non-redundant skill IDs. Do not optimize for the smallest stack. Use compose_stack and inspect_stack to return a validated manifest and explain your choices. Do not install or apply anything.';

type CoreAgent = AgentName | 'Other agent';

function corePrompt(host: CoreAgent) {
  const agent = host === 'Other agent' ? 'this coding agent' : host;
  const setup = host === 'Codex' || host === 'Claude Code'
    ? 'If Core is missing, show the remote setup at https://aaskills.tech/aas-core/#remote and the local option at https://aaskills.tech/docs/aas-core/. Wait for my approval before making changes.'
    : 'If Core is missing, check Streamable HTTP support and show the setup at https://aaskills.tech/aas-core/#remote. If needed, check local stdio MCP support against https://aaskills.tech/docs/aas-core/. Only Codex and Claude have built-in adapters. Do not invent a --host value or reuse settings from a different client. Wait for my approval before making changes.';
  return `Check whether AAS Core is connected in ${agent}. ${setup} Once Core is connected, follow this request. ${selectionPrompt}`;
}

export function CoreOverview() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash === '#recorded-example' || hash === '#connect' || hash === '#compare' || hash === '#remote') {
      document.getElementById(hash.slice(1))?.scrollIntoView?.({ block: 'start' });
    }
  }, [hash]);
  const page = pages.find(entry => entry.path === '/aas-core/')!;
  usePageMeta({
    ...informationMetadata(page),
    jsonLd: (url: string) => ({ '@context': 'https://schema.org', '@type': 'WebPage', name: page.title, url }),
  });
  const [host, setHost] = useState<CoreAgent>('Codex');
  const managedHost = host === 'Codex' || host === 'Claude Code';
  const coreVideo = `${import.meta.env.BASE_URL}videos/aas-core-cinetic.mp4`;
  const prompt = corePrompt(host);
  const [copyState, setCopyState] = useState('');
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const requestRef = useRef<HTMLDetailsElement>(null);
  function chooseAgent(name: CoreAgent) {
    setHost(name);
    setCopyState('');
  }
  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      if (promptRef.current?.value === prompt) setCopyState('Prompt copied');
    } catch {
      if (promptRef.current?.value !== prompt) return;
      if (requestRef.current) requestRef.current.open = true;
      promptRef.current.focus();
      promptRef.current.select();
      setCopyState('Copy the selected text manually.');
    }
  }
  return <div className="core-page">
    <section className="core-hero brand-wrap">
      <div className="core-intro"><h1>AAS Core</h1><p>{t('Your agent finds and chooses skills. Core checks the selection and returns a stack for you to review.')}</p><div className="core-actions"><Link className="brand-button" to={localLink('/aas-core/#connect')}>{t('Connect your agent')}</Link><Link className="text-action" to={localLink('/aas-core/#compare')}>{t('Compare options')}</Link></div></div>
      <figure className="core-demo">
        <video controls playsInline preload="none" width="1920" height="1080"
          poster={`${import.meta.env.BASE_URL}videos/aas-core-cinetic-poster${window.matchMedia?.('(max-width: 700px)')?.matches ? '-small' : ''}.webp`} aria-label="How AAS Core works">
          <source src={coreVideo} type="video/mp4" />
          <a href={coreVideo}>{t('Watch the AAS Core introduction')}</a>
        </video>
      </figure>
    </section>
    <section className="core-process brand-wrap" aria-labelledby="core-how-title">
      <header><h2 id="core-how-title">{t('From your project')}<br/>{t('to a selection you can review.')}</h2><p>{t('A stack is a saved list of skills for your project.')}</p></header>
      <div className="core-process-track">
        <article><span className="core-step-label">{t('01 / Your agent')}</span><h3>{t('Find the right skills')}</h3><p>{t('Reads your project, explores the catalog and compares the instructions.')}</p><div className="core-process-output">{t('Project context')} <span>+</span> {t('Skill instructions')}</div></article>
        <article><span className="core-step-label">02 / AAS Core</span><h3>{t('Check the selection')}</h3><p>{t('Checks the selected skill IDs and records the catalog version and project target.')}</p><div className="core-process-output"><code>aas-stack.json</code><span>{t('Saved selection')}</span></div></article>
        <article><span className="core-step-label">{t('03 / You')}</span><h3>{t('Review before applying')}</h3><p>{t('See the chosen skills and inspect planned changes before installing anything.')}</p><Link className="core-inline-link" to="/workbench/">{t('Review a selection in Workbench')}</Link></article>
      </div>
      <p className="core-boundary">{t('Core validates structure and references. Your agent judges which skills fit. The local MCP does not install skills or run their scripts.')}</p>
    </section>
    <CoreRecordedExample />
    <CoreComparison base={import.meta.env.BASE_URL} interactive t={t} link={localLink} />
    <section className="core-connect" id="connect" aria-labelledby="core-connect-title">
      <div className="brand-wrap">
        <header className="core-connect-heading">
          <h2 id="core-connect-title">{t('Start in your agent')}</h2>
          <p>{t('Choose a logo to open the desktop app. Review the draft before sending.')}</p>
        </header>
        <div className="core-hosts" role="group" aria-label="Choose your coding agent">
          {agents.map(([name, icon]) => (
            <a key={name} href={agentPromptUrl(name, corePrompt(name))}
              aria-label={`Open ${name} with an AAS Core prompt`}
              aria-current={host === name ? 'true' : undefined}
              onClick={() => chooseAgent(name)}>
              <img src={`${import.meta.env.BASE_URL}agents/${icon}.svg`} alt="" width="28" height="28"/>{name}
            </a>
          ))}
          <button type="button" aria-pressed={host === 'Other agent'} onClick={() => chooseAgent('Other agent')}>
            <Terminal size={28} aria-hidden="true"/>{t('Other agent')}
          </button>
        </div>
        <div className="core-connect-steps">
          <div className="core-setup">
            <span className="core-step-label">{t('01 / Connect')}</span>
            <h3>{managedHost ? t('Connect Core to {host}', { host }) : t('Check MCP support')}</h3>
            <p>{managedHost
              ? t('The prompt checks your connection first. If you need to set up Core, review the steps before approving any changes.')
              : t('Check whether {host} supports Streamable HTTP or local stdio MCP.', { host: host === 'Other agent' ? t('your agent') : host })}</p>
            <div className="core-actions">
              {host !== 'Other agent' && <a className="brand-button" href={agentPromptUrl(host, prompt)}>{t('Open')} {host}</a>}
              <Link className="text-action" to={localLink('/aas-core/#remote')}>{t('Set up remote MCP')}</Link>
              <Link className={host === 'Other agent' ? 'brand-button' : 'text-action'} to="/docs/aas-core/#configure-the-local-mcp">{t('Core setup guide')}</Link>
            </div>
          </div>
          <div className="core-prompt">
            <span className="core-step-label">{t('02 / Start a task')}</span>
            <h3>{t('Review the request')}</h3>
            <p>{host === 'Other agent' ? t('Copy the prompt into your agent chat.') : t('If {host} did not open, copy the prompt into your agent chat.', { host })}</p>
            <blockquote>{t('Inspect this project. Find suitable skills with AAS Core and show me your selection before installing anything.')}</blockquote>
            <div className="core-prompt-actions">
              <div className="core-copy-row">
                <button className="text-action" onClick={copyPrompt}>{t('Copy prompt')}</button>
                <span role="status">{t(copyState)}</span>
              </div>
              <details className="core-request" ref={requestRef}>
                <summary>{t('Read the full prompt')}</summary>
                <label className="sr-only" htmlFor="core-selection-prompt">{t('Selection request')}</label>
                <textarea ref={promptRef} id="core-selection-prompt" value={prompt} readOnly rows={7}/>
              </details>
            </div>
          </div>
        </div>
        <p className="core-remote">{t('For remote discovery and file access to reviewed bundles,')} <Link className="core-inline-link" to="/plugins/aas-core/">{t('explore the remote MCP plugin')}</Link>.</p>
      </div>
    </section>
    <section className="brand-wrap core-review" aria-labelledby="core-review-title">
      <div className="core-review-copy"><span className="core-step-label">Workbench</span><h2 id="core-review-title">{t('See what your agent chose.')}</h2><p>{t('Open a saved selection to inspect its skills, catalog version and target. Add a plan to review the proposed file changes.')}</p><Link className="brand-button" to="/workbench/">{t('Open Workbench')}</Link><p className="core-review-help">{t('Try the included example, or load your own selection. Opening it does not install anything.')}</p></div>
      <figure className="core-review-art"><picture><source media="(max-width: 1000px)" srcSet={`${import.meta.env.BASE_URL}illustrations/aas-workbench-selection-mobile.png`} width="680" height="700"/><img src={`${import.meta.env.BASE_URL}illustrations/aas-workbench-selection.png`} width="1100" height="720" alt="Recorded AAS MCP contract review selection: 7 skills, including mcp-builder, javascript-pro and invariant-guard. Target: Codex project. Catalog version: 16.7.0." loading="lazy"/></picture></figure>
    </section>
  </div>;
}
