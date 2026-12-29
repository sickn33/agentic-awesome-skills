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
  if (route === '/plugins/aas-core/privacy/') {
    expect(screen.getByText(/Ordinary MCP 2026-07-28 requests/)).toHaveTextContent('without a saved transport session');
    expect(screen.getByText(/Cloudflare Durable Objects backed by SQLite/)).toHaveTextContent('20 minutes from creation');
    expect(screen.getByText(/An MCP DELETE request/)).toHaveTextContent('An audited selection expires independently');
    expect(screen.getByText(/Neon Postgres in Frankfurt/)).toHaveTextContent('pseudonymous tag');
    expect(screen.getByText(/Neither query sends Neon/)).toHaveTextContent('selection evidence');
    const diagnostics = screen.getByText(/With transport diagnostics enabled/);
    expect(diagnostics).toHaveTextContent('only the UTC day, a fixed MCP method category and the admission or rate-limit decision');
    expect(diagnostics).toHaveTextContent('excludes address tags, receipts, client names, request and session IDs, tool names, arguments and results');
    expect(diagnostics).toHaveTextContent('30 UTC days');
    expect(screen.getByText(/Search codes group calls/)).toHaveTextContent('An empty search counts without its query');
    expect(screen.getByText(/midnight UTC/)).toHaveTextContent('30 days');
    expect(screen.getByRole('link', { name: /Remote service privacy notice/ })).toHaveAttribute('href',
      'https://aas-core.aas-core-remote.workers.dev/privacy');
    expect(screen.getByRole('link', { name: /Neon privacy policy/ })).toHaveAttribute('href', 'https://neon.com/privacy-policy');
    expect(screen.queryByText(/not intentionally persisted|in-memory trace/)).not.toBeInTheDocument();
  }
  if (route === '/plugins/aas-core/') {
    expect(document.title).toBe('AAS Core for Codex and ChatGPT | Agentic Awesome Skills');
    expect(screen.getByRole('link', { name: /Install AAS Core for Codex and ChatGPT/ })).toHaveAttribute('href',
      'https://chatgpt.com/plugins/plugin_asdk_app_6ae34d602f74819183e75f3190913fd3');
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
  }
  expect(globalThis.fetch).not.toHaveBeenCalled();
});
