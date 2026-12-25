import { fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import Docs from '../Docs';
import docs from '../../data/docs.json';
import guideActions from '../../data/guideActions.json';
import { docsUrl } from '../../utils/docs';
import DocsCodeBlock from '../../components/DocsCodeBlock';
import { searchGuides } from '../../utils/docsContent';

function open(path = '/docs/') {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  return render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/docs" element={<Docs />} /><Route path="/docs/:slug" element={<Docs />} /></Routes></MemoryRouter>);
}

describe('Documentation', () => {
  it('gives every guide a specific next action without linking to itself', async () => {
    expect(Object.keys(guideActions).sort()).toEqual(docs.map(doc => doc.slug).sort());
    for (const [slug, action] of Object.entries(guideActions)) {
      expect(action.href).toMatch(/^\/(core|aas-core|plugins|docs|research|workbench|trust)\//);
      expect(action.href).not.toBe('/docs/' + slug + '/');
    }
    open('/docs/marketing-skills/');
    const section = await screen.findByRole('region', { name: 'Next step' });
    expect(within(section).getByRole('link')).toHaveAttribute('href', '/plugins/?pack=aas-marketing-seo-growth');
  });

  it('offers Core setup and pack selection from the guide hub', () => {
    open();
    expect(document.title).toBe('AI Agent Setup Guides | Agentic Awesome Skills');
    expect(screen.getByRole('link', { name: /Connect AAS Core/ })).toHaveAttribute('href', '/aas-core/#connect');
    expect(screen.getByRole('link', { name: /Choose a pack/ })).toHaveAttribute('href', '/plugins/');
  });

  it.each([
    ['codex-cli-skills', 'Codex skills', '/docs/plugins/'],
    ['plugins', 'Codex plugins', 'https://aaskills.tech/plugins/aas-core/'],
    ['ai-agent-skills', 'AI skills', '/docs/codex-cli-skills/'],
  ])('keeps %s discoverable after loading the article', async (slug, phrase, link) => {
    const path = `/docs/${slug}/`;
    open(path);
    const article = screen.getByRole('article');
    const heading = await within(article).findByRole('heading', { level: 1 });
    expect(heading.textContent).toMatch(new RegExp(`^${phrase}\\b`));
    expect(document.title).toMatch(new RegExp(`^${phrase}\\b`));
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toContain(path);
    expect(article.querySelector(`a[href="${link}"]`)).toBeInTheDocument();
  });

  it('lists and filters guides, then opens the original Markdown', async () => {
    open();
    const nav = within(screen.getByRole('navigation', { name: 'Documentation' }));
    expect(nav.getAllByRole('link')).toHaveLength(docs.length);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Codex' } });
    const results = within(await screen.findByRole('region', { name: 'Search results' }));
    expect(results.getByRole('link', { name: /Codex skills setup/ })).toHaveAttribute('href', '/docs/codex-cli-skills/');
    expect(results.getAllByRole('link').length).toBeGreaterThan(1);
    fireEvent.click(screen.getAllByRole('link', { name: /^Getting started$/i })[0]);
    expect(await screen.findByRole('heading', { name: 'Getting Started with AAS Core' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'AAS Core guide' })).toHaveAttribute('href', '/docs/aas-core/');
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toContain('/docs/getting-started/');
    const description = docs.find((doc) => doc.slug === 'getting-started')?.description;
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute('content', description);
    expect(document.querySelector('meta[property="og:description"]')).toHaveAttribute('content', description);
    expect(document.querySelector('script[type="application/ld+json"]')?.textContent).toContain(description);
  });

  it('opens the ChatGPT guide at the first section and renders all three paths and the example', async () => {
    const anchor = 'using-aas-core-in-chatgpt';
    const path = '/docs/aas-core/';
    open(`${path}#${anchor}`);

    const article = within(screen.getByRole('article'));
    const section = await article.findByRole('heading', { name: 'Using AAS Core in ChatGPT', level: 2 });
    expect(document.title).toBe('AAS Core Setup Guide | Local MCP Server and CLI');
    expect(section).toHaveAttribute('id', anchor);
    expect(article.getAllByRole('heading', { level: 2 })[0]).toBe(section);
    const outline = within(screen.getByRole('navigation', { name: 'On this page' }));
    expect(outline.getAllByRole('link')[0]).toHaveAttribute('href', `${path}#${anchor}`);

    for (const name of [
      'Find and use a skill in the conversation',
      'Prepare a stack for Codex or Claude',
      'Check an existing selection',
      'End-to-end example',
    ]) {
      expect(article.getByRole('heading', { name, level: 3 })).toBeVisible();
    }
    expect(article.getByText(/Use AAS Core to find a skill for adding a FastAPI health endpoint/)).toBeVisible();
    expect(article.getByText(/Installing skills, running local scripts, and applying changes to your repository happen locally/)).toBeVisible();
  });

  it('searches body content with all terms and returns the matching excerpt', () => {
    const corpus = [{ title: 'Setup', group: 'Basics', text: `${'intro '.repeat(50)}unique-value clipboard troubleshooting` }];
    expect(searchGuides(corpus, 'unique-value clipboard')[0].snippet).toContain('unique-value clipboard');
    expect(searchGuides(corpus, 'unique-value absent')).toEqual([]);
    expect(searchGuides(corpus, 'SETUP')).toHaveLength(1);
  });

  it('copies exact code and announces clipboard failures', async () => {
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    render(<DocsCodeBlock><code><span>npm</span>{' run test\n'}</code></DocsCodeBlock>);
    fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
    await waitFor(() => expect(write).toHaveBeenCalledWith('npm run test\n'));
    expect(await screen.findByText('Code copied.')).toBeInTheDocument();
    write.mockRejectedValueOnce(new Error('Denied'));
    fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
    expect(await screen.findByText(/Clipboard unavailable/)).toBeInTheDocument();
  });

  it('reports an unknown guide', () => {
    open('/docs/not-a-guide/');
    expect(screen.getByRole('heading', { name: /not found/i })).toBeInTheDocument();
  });

  it('resolves guides, anchors, images and external references safely', () => {
    expect(docsUrl('aas-core.md#use-the-reviewed-selection', 'getting-started')).toBe('/docs/aas-core/#use-the-reviewed-selection');
    expect(docsUrl('../../skills/concise-planning/', 'bundles')).toBe('/skill/concise-planning/');
    expect(docsUrl('../../skills/game-development/game-design/', 'bundles')).toBe('/skill/game-design/');
    expect(docsUrl('../../skills/concise-planning/SKILL.md', 'bundles')).toContain('/blob/');
    expect(docsUrl('../../plugins/aasb-essentials/', 'plugins')).toContain('/tree/');
    expect(docsUrl('#install', 'usage')).toBe('/docs/usage/#install');
    expect(docsUrl('../../README.md', 'usage')).toBe(`https://github.com/sickn33/agentic-awesome-skills/blob/${__DOCS_METADATA__.usage.commit}/README.md`);
    expect(docsUrl('../../assets/banner.png', 'usage', true)).toContain('raw.githubusercontent.com');
    expect(docsUrl('javascript:alert(1)', 'usage')).toBe('');
    expect(docsUrl('//other.test/file', 'usage')).toBe('');
    expect(docsUrl('../../../outside', 'usage')).toBe('');
  });

  it('has a source for every published guide', () => {
    const sources = import.meta.glob('../../../../../docs/users/*.md');
    expect(docs.every((doc) => `../../../../../docs/users/${doc.slug}.md` in sources)).toBe(true);
    expect(new Set(docs.map((doc) => doc.slug)).size).toBe(docs.length);
  });
});
