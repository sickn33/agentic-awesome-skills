import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Sponsors from '../Sponsors';

describe('sponsors page', () => {
  it('uses the direct Crawlbase sponsors_page link on the logo, title and CTA', () => {
    render(<Sponsors />);
    const url = 'https://crawlbase.com/?utm_source=aaskills.tech&utm_medium=sponsorship&utm_campaign=aas_2026_12&utm_content=sponsors_page';
    expect(screen.getByText('Live web pages as clean data for Claude, Cursor and any MCP agent. 5,000 free requests, no credit card.')).toBeVisible();
    const links = screen.getAllByRole('link', { name: 'Crawlbase' });
    expect(links).toHaveLength(2);
    expect(screen.getByAltText('Crawlbase').closest('a')).toBe(links[0]);
    for (const link of [...links, screen.getByRole('link', { name: 'Start free →' })]) {
      expect(link).toHaveAttribute('href', url);
      expect(link).toHaveAttribute('rel', 'sponsored');
    }
  });

  it('links both Thordata controls to the Sponsors campaign', () => {
    render(<Sponsors />);
    const url = 'https://www.thordata.com/?ls=AAS&lk=AAS-Sponsors';
    for (const name of ['Thordata', 'Explore Thordata →']) {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('href', url);
      expect(link).toHaveAttribute('rel', 'sponsored');
    }
  });

  it('recognizes all seven tooling supporters with official links and locally served marks', () => {
    render(<Sponsors />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sponsors & Supporters');
    const sponsors = screen.getAllByRole('article');
    expect(sponsors).toHaveLength(7);
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['Financial Sponsors', 'Infrastructure & Tooling Supporters']);
    const urls = [
      'https://developers.openai.com/community/codex-for-oss',
      'https://vercel.com/open-source-program',
      'https://snyk.io/open-source/',
      'https://www.coderabbit.ai/',
      'https://www.browserstack.com/open-source',
      'https://bf16.ai/?ref=waktwvfb',
      'https://exa.ai/',
    ];
    expect(screen.getByRole('link', { name: 'Inference supported by bf16.ai' })).toHaveAttribute('href', 'https://bf16.ai/?ref=waktwvfb');
    sponsors.forEach((article, index) => {
      expect(within(article).getByRole('link')).toHaveAttribute('href', urls[index]);
      expect(within(article).getByRole('img').getAttribute('src')).toMatch(/^\/sponsors\//);
    });
    expect(screen.getByRole('img', { name: /Vercel Inc/ })).toHaveAttribute('src', '/sponsors/vercel-oss-2026.png');
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute('href', `${window.location.origin}/sponsors/`);
  });
  it('separates community support from the seven program acknowledgements', () => {
    render(<Sponsors />);
    expect(screen.getByRole('link', { name: 'Support AAS' })).toHaveAttribute('href', '/sponsors/#support-aas');
    expect(screen.getByRole('link', { name: 'Sponsor AAS' })).toHaveAttribute('href', 'https://github.com/sponsors/sickn33');
    expect(screen.getByRole('link', { name: 'Buy Me a Coffee' })).toHaveAttribute('href', 'https://buymeacoffee.com/sickn33');
  });
});
