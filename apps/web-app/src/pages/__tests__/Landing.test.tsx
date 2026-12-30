import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Landing } from '../Landing';
import { CoreRecordedExample } from '../CoreRecordedExample';
import stack from '../../../../../docs/examples/workflows/mcp-contract/aas-stack.json';
import plan from '../../../../../docs/examples/workflows/mcp-contract/plan.json';
import projectIdentity from '../../data/projectIdentity.json';

const mount = () => render(<MemoryRouter><CoreRecordedExample /></MemoryRouter>);
describe('Core product homepage', () => {
  it('keeps the bf16.ai referral on the inference attribution', () => {
    render(<MemoryRouter><Landing /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Exa for Open Source' })).toHaveAttribute('href', 'https://exa.ai/');
    expect(screen.getByRole('link', { name: 'Inference supported by bf16.ai' })).toHaveAttribute('href', 'https://bf16.ai/?ref=waktwvfb');
  });

  it('uses the direct Crawlbase homepage link on the logo, title and CTA', () => {
    render(<MemoryRouter><Landing /></MemoryRouter>);
    const url = 'https://crawlbase.com/?utm_source=aaskills.tech&utm_medium=sponsorship&utm_campaign=aas_2026_12&utm_content=homepage';
    const links = [
      screen.getByRole('link', { name: 'Crawlbase' }),
      screen.getByRole('link', { name: 'Crawlbase: Live web data for AI agents. 5,000 free requests.' }),
    ];
    expect(screen.getByAltText('Crawlbase').closest('a')).toBe(links[0]);
    for (const link of [...links, screen.getByRole('link', { name: 'Start free →' })]) {
      expect(link).toHaveAttribute('href', url);
      expect(link).toHaveAttribute('rel', 'sponsored');
    }
  });

  it('links both Thordata controls to the Homepage campaign', () => {
    render(<MemoryRouter><Landing /></MemoryRouter>);
    const url = 'https://www.thordata.com/?ls=AAS&lk=AAS-Homepage';
    for (const name of ['Thordata', 'Explore Thordata →']) {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('href', url);
      expect(link).toHaveAttribute('rel', 'sponsored');
    }
  });

  it('introduces the skill library with catalog and Core setup entry points', () => {
    render(<MemoryRouter><Landing /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1, name: /Your agent.*The right skills/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'AAS Core plugin for Codex and ChatGPT' })).toHaveAttribute('href', '/plugins/aas-core/');
    expect(screen.getByRole('link', { name: 'Codex skills' })).toHaveAttribute('href', '/docs/codex-cli-skills/');
    expect(screen.getByRole('link', { name: 'Codex plugins' })).toHaveAttribute('href', '/docs/plugins/');
    expect(screen.getByRole('link', { name: 'AI skills for coding agents' })).toHaveAttribute('href', '/docs/ai-agent-skills/');
    expect(screen.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/aas-core/');
    expect(screen.getByRole('link', { name: 'See a Core example' })).toHaveAttribute('href', '/aas-core/#recorded-example');
    expect(screen.getByRole('link', { name: 'Connect your agent' })).toHaveAttribute('href', '/aas-core/#connect');
    expect(screen.getByRole('link', { name: 'Usage guide' })).toHaveAttribute('href', '/docs/usage/');
    expect(screen.getByRole('link', { name: 'Browse packs' })).toHaveAttribute('href', '/plugins/');
    expect(screen.getByRole('link', { name: 'Contribute to AAS' })).toHaveAttribute('href', '/contribute/');
    expect(screen.getByRole('link', { name: 'Browse skills' })).toHaveAttribute('href', '/core/');
    expect(screen.getByRole('link', { name: 'Explore the skill catalog' })).toHaveAttribute('href', '/core/');
    expect(screen.getByRole('link', { name: 'Browse all skills A–Z' })).toHaveAttribute('href', '/directory/');
    expect(screen.getByText(/reusable AI agent skills for Claude Code, Codex, Cursor/)).toBeVisible();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(document.title).toContain('AAS Core');
    expect(screen.getByText(projectIdentity.description)).toBeVisible();
    expect(screen.getByText(projectIdentity.licenseSummary)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Official GitHub repository' })).toHaveAttribute('href', 'https://github.com/sickn33/agentic-awesome-skills');
    expect(screen.getByRole('link', { name: 'Installation guides' })).toHaveAttribute('href', '/docs/getting-started/');
  });
  it('shows all exact recorded IDs and renders the real artifact, including its historical version', () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: '+4 more' }));
    for (const { id } of stack.skills) expect(screen.getByText(id)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'plan.json' }));
    expect(screen.getByText(/Example catalog v16.7.0/)).toBeInTheDocument();
    expect(JSON.parse(document.querySelector('pre')!.textContent!)).toEqual(plan);
    fireEvent.click(screen.getByRole('button', { name: 'aas-stack.json' }));
    expect(JSON.parse(document.querySelector('pre')!.textContent!)).toEqual(stack);
    expect(screen.getByRole('link', { name: 'Open the plan reviewer' })).toHaveAttribute('href', '/workbench/');
  });
  it('supports tab keyboard navigation and explains selection without suggesting browser AI execution', () => {
    mount();
    fireEvent.keyDown(screen.getByRole('tab', { name: /3 Plan preview/ }), { key: 'Home' });
    expect(screen.getByRole('tab', { name: /1 Goal/ })).toHaveFocus();
    expect(screen.getByRole('tab', { name: /1 Goal/ })).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(screen.getByRole('tab', { name: /1 Goal/ }), { key: 'ArrowRight' });
    expect(screen.getByText(/Core records and validates this choice/)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /2 Agent selection/ })).toHaveFocus();
  });
});
