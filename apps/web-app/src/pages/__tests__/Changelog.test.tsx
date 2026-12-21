import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Changelog from '../Changelog';
import archive from '../../data/releases.json';
import { renderWithRouter } from '../../utils/testUtils';

declare const __AAS_RELEASE_ENTRIES__: typeof archive.releases;
const preparedEntries = typeof __AAS_RELEASE_ENTRIES__ === 'undefined' ? [] : __AAS_RELEASE_ENTRIES__;
const latestRelease = preparedEntries[0] ?? archive.releases[0];
const adjacentOlderRelease = preparedEntries[1] ?? archive.releases[preparedEntries.length ? 0 : 1];
const oldest = archive.releases.at(-1)!;
const archiveResponse = (value: unknown) => ({ ok: true, json: async () => value } as Response);

beforeEach(() => {
  vi.mocked(fetch).mockReset().mockResolvedValue(archiveResponse(archive));
});

describe('Changelog', () => {
  it('can list, page and navigate recent releases without requesting the full history', async () => {
    renderWithRouter(<Changelog />, { useProvider: false });
    expect(document.title).toBe('Changelog | Agentic Awesome Skills');
    fireEvent.click(screen.getByRole('button', { name: /Show older releases/ }));
    expect(screen.getByRole('navigation', { name: 'Release versions' }).querySelectorAll('a')).toHaveLength(60);
    await Promise.resolve();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('loads a deep link and retries an archive from a different build without showing the wrong notes', async () => {
    const swapped = [...archive.releases].reverse();
    vi.mocked(fetch).mockResolvedValueOnce(archiveResponse({ releases: swapped }));
    renderWithRouter(<Changelog />, { route: '/changelog/?version=' + oldest.tag, useProvider: false });
    expect(screen.getByText('Loading release notes…')).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent('Older release notes could not be loaded');
    expect(screen.getByRole('link', { name: 'View on GitHub' })).toHaveAttribute('href', oldest.url);
    fireEvent.click(screen.getByRole('button', { name: 'Retry loading notes' }));
    await waitFor(() => expect(document.querySelector('.release-notes')).toHaveAttribute('aria-busy', 'false'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText('Loading release notes…')).not.toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('cancels a pending history search when cleared and keeps navigation available', async () => {
    vi.mocked(fetch).mockReturnValueOnce(new Promise(() => {}));
    renderWithRouter(<Changelog />, { useProvider: false });
    const input = screen.getByLabelText('Search releases');
    fireEvent.change(input, { target: { value: 'absent-query-xyz' } });
    expect(screen.getByRole('status')).toHaveTextContent('Searching release notes');
    expect(screen.queryByText(/No releases found/)).not.toBeInTheDocument();
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    const signal = vi.mocked(fetch).mock.calls[0][1]?.signal;
    fireEvent.change(input, { target: { value: '' } });
    expect(signal?.aborted).toBe(true);
    expect(screen.getByRole('article', { name: 'Release ' + latestRelease.tag })).toBeVisible();
  });

  it('shows original latest notes and allows opening the oldest release through search', async () => {
    renderWithRouter(<Changelog />, {useProvider:false});
    expect(screen.getByRole('article', {name:`Release ${latestRelease.tag}`})).toBeInTheDocument();
    expect(screen.getByRole('link', {name:'View on GitHub'})).toHaveAttribute('href',latestRelease.url);
    fireEvent.change(screen.getByLabelText('Search releases'),{target:{value:oldest.tag}});
    const releaseHref = `/?version=${encodeURIComponent(oldest.tag)}`;
    const link = screen.getAllByRole('link').find(entry => entry.getAttribute('href') === releaseHref);
    expect(link).toBeDefined();
    fireEvent.click(link!);
    expect(screen.getByRole('article',{name:`Release ${oldest.tag}`})).toBeInTheDocument();
    expect(screen.getByRole('link',{name:'View on GitHub'})).toHaveAttribute('href',oldest.url);
    await waitFor(() => expect(document.querySelector('.release-notes')).toHaveAttribute('aria-busy', 'false'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('searches all release bodies and handles no matches', async () => {
    renderWithRouter(<Changelog />, {useProvider:false});
    fireEvent.change(screen.getByLabelText('Search releases'),{target:{value:'not-a-real-release-xyzz'}});
    expect(await screen.findByText(/No releases found/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Search releases'),{target:{value:'stageshow'}});
    expect(screen.queryByText(/No releases found/)).not.toBeInTheDocument();
  });
});

describe('Release navigation', () => {
  it('restores the archive after clearing an empty search', async () => {
    renderWithRouter(<Changelog />, {useProvider:false});
    fireEvent.change(screen.getByLabelText('Search releases'), {target:{value:'no-such-version-zz'}});
    fireEvent.click(await screen.findByRole('button', {name:'Clear filters'}));
    expect(screen.queryByText('No releases found.')).not.toBeInTheDocument();
    expect(screen.getByRole('navigation', {name:'Release versions'}).querySelectorAll('a').length).toBe(Math.min(30,archive.releases.length + preparedEntries.length));
  });
  it('opens the adjacent older release', () => {
    renderWithRouter(<Changelog />, {useProvider:false});
    fireEvent.click(screen.getByRole('link', {name:`Older release ${adjacentOlderRelease.tag}`}));
    expect(screen.getByRole('article', {name:`Release ${adjacentOlderRelease.tag}`})).toBeInTheDocument();
  });
});
