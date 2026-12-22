import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import Research from './Research';

describe('catalog research page', () => {
  it('shares the downloadable dataset and methods with search engines', () => {
    render(<MemoryRouter initialEntries={['/research/#methods']}><Research /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Inside the agent skills catalog');
    expect(screen.getByRole('link', { name: 'How we counted' })).toHaveAttribute('href', '/research/#methods');
    expect(screen.getByRole('link', { name: 'Download data (JSON)' })).toHaveAttribute('href', '/research/catalog.json');
    expect(screen.getByRole('link', { name: 'download the source index' })).toHaveAttribute('href', '/skills.json');
    expect(screen.getByRole('table', { name: 'Declared risk' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'How to reproduce the counts' })).toBeVisible();
    const license = 'https://creativecommons.org/licenses/by/4.0/';
    expect(screen.getByRole('link', { name: 'CC BY 4.0' })).toHaveAttribute('href', license);
    const meta = document.querySelector('script[data-seo-jsonld="true"]');
    expect(JSON.parse(meta?.textContent ?? '{}')).toMatchObject({
      '@type': 'WebPage', url: `${window.location.origin}/research/`,
      mainEntity: { '@type': 'Dataset', license, distribution: { contentUrl: `${window.location.origin}/research/catalog.json` } },
    });
  });
});
