import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import App from '../App';

// Resolve the initial lazy route separately so navigation has its own test budget.
beforeEach(async () => {
  window.history.replaceState({}, '', '/');
  vi.clearAllMocks();
  render(<App />);
  expect(await screen.findByRole('heading', {
    level: 1, name: /Your agent.*The right skills/i,
  }, { timeout: 4000 })).toBeInTheDocument();
});

it('renders the Core homepage without catalog requests', () => {
  expect(screen.getByText('Use this skill for my task.')).toBeInTheDocument();
  expect(document.querySelector('.workflow-demo iframe')).toBeNull();
  expect(globalThis.fetch).not.toHaveBeenCalled();
  expect(within(screen.getByRole('navigation', { name: 'Primary navigation' })).getByRole('link', { name: 'Catalog' })).toHaveAttribute('href', '/core/');
  const footer = within(screen.getByRole('navigation', { name: 'Footer navigation' }));
  expect(footer.getByRole('link', { name: 'AAS Core' })).toHaveAttribute('href', '/aas-core/');
  expect(footer.getByRole('link', { name: 'Guides' })).toHaveAttribute('href', '/docs/');
  expect(footer.getByRole('link', { name: 'Skill catalog' })).toHaveAttribute('href', '/core/');
  expect(footer.getByRole('link', { name: 'All skills A–Z' })).toHaveAttribute('href', '/directory/');
});

it('closes the mobile menu and marks Core as current after navigation', async () => {
  const mobile = document.querySelector('details.mobile-nav')!;
  mobile.setAttribute('open', '');
  const links = within(screen.getByRole('navigation', { name: 'Mobile navigation' })).getAllByRole('link');
  expect(links[0]).toHaveAccessibleName('Core');
  expect(links[0]).toHaveAttribute('href', '/aas-core/');
  expect(links[1]).toHaveAccessibleName('Catalog');
  expect(links[1]).toHaveAttribute('href', '/core/');
  fireEvent.click(links[0]);
  expect(mobile).not.toHaveAttribute('open');
  await screen.findByRole('heading', { level: 1, name: 'AAS Core' }, { timeout: 4000 });
  expect(links[0]).toHaveAttribute('aria-current', 'page');
});
