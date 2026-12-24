import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import * as release from '../../utils/catalogRelease';
import { RepositoryInstall } from '../RepositoryInstall';

const skill = { id: 'cinetic', path: 'skills/cinetic' };
const { catalogVersion } = release;
function show(release: string, hash = '#aas-install') {
  render(<MemoryRouter initialEntries={['/skill/cinetic/' + release + hash]}>
    <RepositoryInstall skill={skill} />
  </MemoryRouter>);
}

describe('single skill GitHub handoff', () => {
  afterEach(() => vi.restoreAllMocks());

  it('offers only the sparse folder for a parent that includes separately selectable children', () => {
    const children = vi.spyOn(release, 'nestedSkillPaths').mockReturnValue(['skills/cinetic/child-skill']);
    show('?release=v' + catalogVersion);
    expect(children).toHaveBeenCalledWith(skill.path, false);
    expect(screen.getByText(/excludes those subfolders/)).toBeInTheDocument();
    expect((screen.getByLabelText('Git fetch command') as HTMLTextAreaElement).value).toContain("'!/skills/cinetic/child-skill/'");
    expect(screen.queryByText(/use GitHub CLI directly/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('local install command')).toBeInTheDocument();
  });

  it('labels post-release changes and offers the matching release for an existing skill', () => {
    const commit = 'a'.repeat(40);
    vi.spyOn(release, 'webSkillCommit').mockReturnValue(commit);
    vi.spyOn(release, 'isWebOnly').mockReturnValue(false);
    show('');
    expect(screen.getByText(/source commit newer/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /release instead/ })).toHaveAttribute('href', '?release=v' + catalogVersion + '#aas-install');
    expect((screen.getByLabelText('Git fetch command') as HTMLTextAreaElement).value).toContain('checkout --detach ' + commit);
  });
  it('does not offer a newer skill as part of the current release', () => {
    vi.spyOn(release, 'webSkillCommit').mockReturnValue('b'.repeat(40));
    vi.spyOn(release, 'isWebOnly').mockReturnValue(true);
    show('?release=v' + catalogVersion);
    expect(screen.getByText(/cannot confirm/)).toBeInTheDocument();
    expect(screen.queryAllByRole('textbox', { hidden: true })).toHaveLength(0);
  });
  it('opens the exact plugin link and copies only the command requested', async () => {
    vi.clearAllMocks();
    const clipboard = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValueOnce();
    show('?release=v' + catalogVersion);
    expect(screen.getByText('Install from GitHub').closest('details')).toHaveAttribute('open');
    const preview = screen.getByLabelText('Git fetch command') as HTMLTextAreaElement;
    expect(preview.value).toContain('sparse-checkout set --no-cone /skills/cinetic/');
    expect(screen.getByLabelText('local install command')).not.toBeVisible();
    expect(clipboard).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Copy Git fetch command'));
    expect(await screen.findByText('Copied.')).toBeInTheDocument();
    expect(clipboard).toHaveBeenCalledWith(preview.value);
    fireEvent.click(screen.getByText('Show Codex project install command'));
    expect(screen.getByLabelText('local install command')).toBeVisible();
    expect(screen.getByText('skills/cinetic')).toHaveAttribute('href', expect.stringContaining('/tree/'));
    expect(fetch).not.toHaveBeenCalled();
  });
  it('keeps the normal detail page compact and offers a manual copy on clipboard failure', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('blocked'));
    show('', '');
    expect(screen.getByText('Install from GitHub').closest('details')).not.toHaveAttribute('open');
    fireEvent.click(screen.getByText('Install from GitHub'));
    fireEvent.click(screen.getByText('Alternative: use GitHub CLI directly'));
    fireEvent.click(screen.getByText('Copy preview command'));
    expect(await screen.findByText(/Clipboard unavailable/)).toBeInTheDocument();
    expect(screen.getByLabelText('Codex install command')).toBeVisible();
  });
  it.each(['v0.0.1', 'v1%3Becho', '', 'v1.2.3%2F..'])('never substitutes the current release for %s', ref => {
    show('?release=' + ref);
    expect(screen.queryAllByRole('textbox', { hidden: true })).toHaveLength(0);
    const suffix = ref === 'v0.0.1' ? '/tag/v0.0.1' : '';
    expect(screen.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', 'https://github.com/sickn33/agentic-awesome-skills/releases' + suffix);
  });
});
