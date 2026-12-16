import { afterEach, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from '../App';

afterEach(() => window.history.replaceState({}, '', '/'));

it.each([
  ['/plugins/aas-core/', 'Find and compare agent skills'],
  ['/plugins/aas-core/privacy/', 'Privacy for the AAS Core remote preview.'],
  ['/plugins/aas-core/terms/', 'Terms of use for the remote preview.'],
  ['/plugins/aas-core/support/', 'Get help with AAS Core.'],
])('opens the remote plugin page at %s without loading the catalog', async (route, heading) => {
  window.history.replaceState({}, '', route);
  vi.clearAllMocks();
  render(<App />);
  expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
  expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute('href', `${window.location.origin}${route}`);
  expect(screen.getByText(/Publisher: Niccolò Lucioli|published by Niccolò Lucioli/)).toBeInTheDocument();
  if (route === '/plugins/aas-core/') {
    expect(document.title).toBe('AAS Core for Codex and ChatGPT | Agentic Awesome Skills');
    expect(screen.getByRole('link', { name: /Install AAS Core for Codex and ChatGPT/ })).toHaveAttribute('href',
      'https://chatgpt.com/plugins/plugin_asdk_app_6ae34d602f74819183e75f3190913fd3');
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
  }
  expect(globalThis.fetch).not.toHaveBeenCalled();
});
