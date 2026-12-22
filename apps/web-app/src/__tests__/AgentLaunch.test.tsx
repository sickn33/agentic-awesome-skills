import { afterEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import AgentSetup from '../components/AgentSetup';
import { CoreOverview } from '../pages/CoreOverview';
import { agentPromptUrl } from '../utils/agentLinks';

const destinations = [
  ['Codex', 'codex://new?prompt='],
  ['Claude Code', 'claude://code/new?q='],
  ['Cursor', 'cursor://anysphere.cursor-deeplink/prompt?text='],
  ['T3 Code', 't3code://new?prompt='],
  ['Antigravity', 'antigravity://open?prompt='],
] as const;

afterEach(() => vi.unstubAllGlobals());

// Observe the event after React has handled the click. Only the test blocks
// navigation, so a selector that swallows the launch gesture fails the test.
function clickLogo(link: HTMLElement) {
  const logo = link.querySelector('img')!;
  const observe = vi.fn((event: Event) => {
    const cancelled = event.defaultPrevented;
    event.preventDefault();
    return cancelled;
  });
  document.addEventListener('click', observe, { once: true });
  fireEvent.click(logo);
  expect(observe).toHaveReturnedWith(false);
}

it.each(destinations)('opens a draft for %s on Core and the home page', (name, destination) => {
  render(<MemoryRouter><CoreOverview/><AgentSetup/></MemoryRouter>);
  const core = within(screen.getByRole('region', { name: 'Start in your agent' }));
  const home = within(screen.getByRole('region', { name: 'Agent setup' }));
  const link = core.getByRole('link', { name: `Open ${name} with an AAS Core prompt` });
  const href = link.getAttribute('href');
  clickLogo(link);
  expect(link).toHaveAttribute('aria-current', 'true');
  const prompt = (core.getByLabelText('Selection request') as HTMLTextAreaElement).value;
  expect(prompt).toContain(`AAS Core is connected in ${name}`);
  expect(prompt).toContain('https://aaskills.tech/aas-core/#remote');
  expect(prompt).toContain('Do not install or apply anything.');
  expect(href).toBe(destination + encodeURIComponent(prompt));
  expect(core.getByRole('link', { name: `Open ${name}` })).toHaveAttribute('href', href);
  expect(core.getByRole('link', { name: 'Core setup guide' })).toHaveAttribute('href', '/docs/aas-core/#configure-the-local-mcp');

  const setup = home.getByRole('link', { name: `Set up AAS in ${name}` });
  clickLogo(setup);
  const installation = (home.getByLabelText('Installation request') as HTMLTextAreaElement).value;
  expect(installation).toContain(`for ${name} on this device`);
  expect(installation).toContain('ask me to approve');
  expect(setup).toHaveAttribute('href', destination + encodeURIComponent(installation));
  expect(home.getByRole('link', { name: `Open ${name}` })).toHaveAttribute('href', setup.getAttribute('href'));
  expect(home.getByRole('link', { name: 'Setup guide' }).getAttribute('href')).toMatch(/^https:\/\//);
});

it('keeps copying explicit and offers a manual prompt for other agents', async () => {
  const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  render(<MemoryRouter><CoreOverview/></MemoryRouter>);
  expect(document.title).toBe('AAS Core | Find and Compare Skills with Your AI Agent');
  expect(screen.getByRole('link', { name: 'Official MCP Registry AAS Core' }))
    .toHaveAttribute('href', 'https://registry.modelcontextprotocol.io/?q=io.github.sickn33%2Faas-core');
  expect(screen.getByRole('link', { name: /what remote Core stores/ })).toHaveAttribute('href', '/plugins/aas-core/privacy/');
  const core = within(screen.getByRole('region', { name: 'Start in your agent' }));
  clickLogo(core.getByRole('link', { name: /Open T3 Code with/ }));
  expect(writeText).not.toHaveBeenCalled();
  const field = core.getByLabelText('Selection request') as HTMLTextAreaElement;
  const copy = core.getByRole('button', { name: 'Copy prompt' });
  fireEvent.click(copy);
  expect(writeText).toHaveBeenCalledWith(field.value);
  expect(await core.findByText('Prompt copied')).toBeInTheDocument();
  fireEvent.click(core.getByRole('button', { name: 'Other agent' }));
  expect(core.queryByText('Prompt copied')).toBeNull();
  expect(core.queryByRole('link', { name: 'Open T3 Code' })).toBeNull();
  expect(field.value).toContain('this coding agent');
  expect(field.value).toContain('local stdio MCP');
  fireEvent.click(copy);
  expect(await core.findByText('Copy the selected text manually.')).toBeInTheDocument();
  expect(field.closest('details')).toHaveAttribute('open');
  expect(field).toHaveFocus();
  expect(field.selectionEnd - field.selectionStart).toBe(field.value.length);
});

it('offers explicit full server setup and keeps the URL available if copying fails', async () => {
  const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  render(<MemoryRouter><CoreOverview/></MemoryRouter>);
  const setup = within(screen.getByRole('region', { name: 'Connect the full catalog' }));
  const url = 'https://aas-core.aas-core-remote.workers.dev/mcp/full';
  expect(setup.getByRole('link', { name: 'Add to Cursor' }).getAttribute('href')).toContain('/mcp/install?');
  expect(setup.getByRole('link', { name: 'Add to VS Code' }).getAttribute('href')).toMatch(/^vscode:mcp\/install/);
  expect(writeText).not.toHaveBeenCalled();
  const copy = setup.getByRole('button', { name: 'Copy URL' });
  fireEvent.click(copy);
  expect(await setup.findByText('URL copied')).toBeInTheDocument();
  expect(writeText).toHaveBeenCalledWith(url);
  fireEvent.click(copy);
  expect(await setup.findByText(/copy it manually/)).toBeInTheDocument();
  expect(setup.getByText(url)).toBeVisible();
});

it('encodes a draft as a single parameter without extra client actions', () => {
  const prompt = 'C++ & à #1?\n&send=true';
  for (const [name] of destinations) {
    const url = new URL(agentPromptUrl(name, prompt));
    expect([...url.searchParams.values()]).toEqual([prompt]);
    expect(url.hash).toBe('');
  }
});
