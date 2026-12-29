import { afterEach, expect, it, vi } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import App from '../App';

afterEach(() => window.history.replaceState({}, '', '/'));
it('preserves the old Core overview URL and keeps catalog discovery alongside the Core navigation', async () => {
  window.history.replaceState({}, '', '/aas-core/');
  vi.clearAllMocks(); const { container } = render(<App />);
  // Loading the lazy route can take longer than the default query timeout on CI.
  await screen.findByRole('heading', { level: 1, name: 'AAS Core' }, { timeout: 4000 });
  expect(window.location.pathname).toBe('/aas-core/');
  const primary = within(screen.getByRole('navigation', { name: 'Primary navigation' }));
  expect(primary.getAllByRole('link').map((link) => link.textContent)).toEqual(['Core', 'Catalog', 'Packs', 'Docs', 'Contribute', 'Changelog']);
  expect(primary.getByRole('link', { current: 'page' })).toHaveAttribute('href', '/aas-core/');
  expect(primary.getByRole('link', { name: 'Catalog' })).toHaveAttribute('href', '/core/');
  const film = screen.getByLabelText('How AAS Core works', { selector: 'video' });
  expect(film).toHaveAttribute('controls');
  expect(film).toHaveAttribute('playsinline');
  expect(film).not.toHaveAttribute('autoplay');
  expect(film).toHaveAttribute('preload', 'none');
  expect(film).toHaveAttribute('poster', '/videos/aas-core-cinetic-poster.webp');
  expect(film.querySelector('source[type="video/mp4"]')).toHaveAttribute('src', '/videos/aas-core-cinetic.mp4');
  expect(within(film).getByRole('link')).toHaveAttribute('href', '/videos/aas-core-cinetic.mp4');
  expect(screen.queryByText('Find skills for this project.')).not.toBeInTheDocument();
  expect(screen.queryByText(/Illustrated workflow/)).not.toBeInTheDocument();
  expect(container.querySelector('.core-demo iframe')).toBeNull();
  expect(screen.getByRole('link', { name: 'Compare options' })).toHaveAttribute('href', '/aas-core/#compare');
  expect(screen.getByRole('link', { name: 'Connect your agent' })).toHaveAttribute('href', '/aas-core/#connect');
  expect(container.querySelector('#compare table')).toBeInTheDocument();
  expect(globalThis.fetch).not.toHaveBeenCalled();
});
it('preserves an old technical section link as a guide destination', async () => {
  window.history.replaceState({}, '', '/aas-core/#section-2');
  render(<App />);
  await waitFor(() => expect(window.location.pathname).toBe('/docs/aas-core/'));
  expect(window.location.hash).toBe('#configure-the-local-mcp');
});
