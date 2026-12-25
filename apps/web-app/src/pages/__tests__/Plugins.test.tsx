import { fireEvent, screen, within } from '@testing-library/react';
import codex from '../../../../../.agents/plugins/marketplace.json';
import claude from '../../../../../.claude-plugin/marketplace.json';
import { describe, expect, it, vi } from 'vitest';
import bundles from '../../../../../data/editorial-bundles.json';
import { specializedPlugins } from '../../data/specializedPlugins';
import { catalogVersion } from '../../utils/catalogRelease';
import { Plugins } from '../Plugins';
import { renderWithRouter } from '../../utils/testUtils';

describe('Packs', () => {
  it('copies the selected host ID and offers a manual fallback on clipboard failure', async () => {
    renderWithRouter(<Plugins />, { route: '/plugins/?pack=essentials', path: '/plugins', useProvider: false });
    expect(screen.getByRole('link', { name: 'Get plugin ID and setup steps' })).toHaveAttribute('href', '/plugins/?pack=essentials#pack-install');
    expect(screen.getByRole('link', { name: 'Explore the packs' })).toHaveAttribute('href', '/plugins/?pack=essentials#pack-library');
    fireEvent.click(screen.getByRole('button', { name: 'Copy Codex plugin ID' }));
    expect(await screen.findByText('Codex plugin ID copied.')).toBeVisible();
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('aasb-essentials');
    fireEvent.click(screen.getByRole('button', { name: 'Claude Code' }));
    expect(screen.queryByText('Codex plugin ID copied.')).toBeNull();
    vi.mocked(navigator.clipboard.writeText).mockRejectedValueOnce(new Error('Unavailable'));
    fireEvent.click(screen.getByRole('button', { name: 'Copy Claude Code plugin ID' }));
    expect(await screen.findByText('Select and copy the plugin ID.')).toBeVisible();
    const id = screen.getByLabelText('Claude Code plugin ID');
    expect(id).toHaveFocus();
    expect(id).toHaveValue('agentic-bundle-essentials');
  });

  it('opens the migrated web pack from its older URL', () => {
    renderWithRouter(<Plugins />, { route: '/plugins?pack=aas-web-app-builder', path: '/plugins', useProvider: false });
    expect(screen.getByRole('heading', { name: 'Build a web app' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'AAS Core plugin for Codex and ChatGPT' })).toHaveAttribute('href', '/plugins/aas-core/');
    expect(screen.getByRole('link', { name: 'frontend-developer' })).toHaveAttribute('href', '/skill/frontend-developer/');
    expect(document.title).toContain('AAS Specialized Plugins');
  });
});

describe('canonical specialized plugin definitions', () => {
  it('shows every source plugin with exactly its installable composition and current copy', () => {
    expect(specializedPlugins.map((plugin) => plugin.id)).toEqual(bundles.bundles.map((plugin) => plugin.id));
    for (const plugin of specializedPlugins) {
      const bundle = bundles.bundles.find((entry) => entry.id === plugin.id)!;
      expect(plugin.skills).toEqual(bundle.skills.map((skill) => skill.id));
      expect(plugin.why).toBe(bundle.description);
      expect(plugin.defaultPrompts).toEqual(bundle.defaultPrompts);
      expect(plugin.notFor).toEqual(bundle.notFor);
    }
  });

  it('offers one replacement for retired packs and includes the remaining distinct jobs', () => {
    expect(specializedPlugins).toHaveLength(bundles.bundles.length);
    const ids = new Set(specializedPlugins.map((plugin) => plugin.id));
    for (const migration of bundles.migrations) {
      expect(ids.has(migration.from)).toBe(false);
      expect(ids.has(migration.to)).toBe(true);
    }
    expect(ids.has('odoo-erp')).toBe(true);
    expect(ids.has('oss-maintainer')).toBe(true);
  });

  it('finds the current pack when searching for a retired ID', () => {
    renderWithRouter(<Plugins />, { route: '/plugins?work=all', path: '/plugins', useProvider: false });
    fireEvent.change(screen.getByLabelText('Filter packs'), { target: { value: 'web-wizard' } });
    expect(screen.getByRole('heading', { name: 'Build a web app' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View pack source' })).toHaveAttribute('href', expect.stringContaining(`/tree/v${catalogVersion}/plugins/aasb-web-app`));
    fireEvent.change(screen.getByLabelText('Filter packs'), { target: { value: 'no-such-pack-unique' } });
    expect(screen.getByText(/No packs match/)).toBeVisible();
  });

  it.each(specializedPlugins)('exposes every member in $name', (plugin) => {
    renderWithRouter(<Plugins />, { route: `/plugins?pack=${encodeURIComponent(plugin.id)}`, path: '/plugins', useProvider: false });
    const detail = within(screen.getByRole('article'));
    const checkHost = (host: string, id: string, guide: string) => {
      expect(detail.getByRole('textbox', { name: host + ' plugin ID' })).toHaveValue(id);
      expect(detail.getByRole('link', { name: 'View pack source' })).toHaveAttribute('href', expect.stringContaining(`/tree/v${catalogVersion}/plugins/${id}`));
      expect(detail.getByRole('link', { name: host + ' setup guide' })).toHaveAttribute('href', '/docs/plugins/#' + guide);
    };
    const codexId = codex.plugins.find(entry => entry.source.path === './plugins/aasb-' + plugin.id)!.name;
    const claudeId = claude.plugins.find(entry => entry.source === './plugins/agentic-bundle-' + plugin.id)!.name;
    checkHost('Codex', codexId, 'codex-plugin-surface');
    fireEvent.click(detail.getByRole('button', { name: 'Claude Code' }));
    checkHost('Claude Code', claudeId, 'claude-code-plugin-surface');
    for (const id of plugin.skills) {
      expect(detail.getByRole('link', { name: id })).toHaveAttribute('href', `/skill/${encodeURIComponent(id.split('/').at(-1)!)}/`);
    }
  });
});
