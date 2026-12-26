import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { SkillDetail } from '../SkillDetail';
import { renderWithRouter } from '../../utils/testUtils';
import { createMockSkill } from '../../factories/skill';
import { useSkills } from '../../context/SkillContext';

// Mock the SkillStarButton component
vi.mock('../../components/SkillStarButton', () => ({
  SkillStarButton: ({ skillId, communityCount }: { skillId: string; communityCount?: number }) => (
    <button data-testid="star-button" data-skill-id={skillId} data-community-count={communityCount}>
      Save locally
    </button>
  ),
}));

// Mock useSkills hook
vi.mock('../../context/SkillContext', async (importOriginal) => {
  const actual = await importOriginal<any>();
  return {
    ...actual,
    useSkills: vi.fn(),
  };
});

// Mock react-markdown to avoid lazy loading issues in tests
vi.mock('react-markdown', () => ({
  default: ({ children }: { children: string }) => <div data-testid="markdown-content">{children}</div>,
}));

describe('SkillDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    window.history.pushState({}, '', '/');
  });

  it('excludes a confirmed missing skill and restores indexing after navigation to a real skill', async () => {
    const skill = createMockSkill({ id: 'test-skill' });
    (useSkills as Mock).mockReturnValue({ skills: [skill], stars: {}, loading: false, error: null });
    global.fetch = vi.fn().mockResolvedValue({ ok: true, text: async () => '# Instructions' });
    const router = createMemoryRouter([{ path: '/skill/:id', element: <SkillDetail /> }], {
      initialEntries: ['/skill/not-real'],
    });
    render(<RouterProvider router={router} />);
    expect(screen.getByRole('heading', { name: 'Skill not found', level: 1 })).toBeInTheDocument();
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
    expect(document.querySelector('script[data-seo-jsonld="true"]')).toBeNull();
    await act(() => router.navigate('/skill/test-skill'));
    await screen.findByTestId('markdown-content');
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toMatch(/^index, follow/);
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toContain('/skill/test-skill/');
  });

  it.each(['pptx', 'docx'])('offers a search for the removed %s skill without indexing its URL', format => {
    (useSkills as Mock).mockReturnValue({ skills: [], stars: {}, loading: false, error: null });
    renderWithRouter(<SkillDetail />, { route: `/skill/${format}-official/`, path: '/skill/:id', useProvider: false });
    expect(screen.getByRole('link', { name: 'Find other ' + format.toUpperCase() + ' skills' }))
      .toHaveAttribute('href', '/core/?q=' + format);
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain('noindex');
  });

  it('does not exclude a valid URL on a temporary catalog failure and offers a retry', () => {
    const refreshSkills = vi.fn();
    (useSkills as Mock).mockReturnValue({ skills: [], stars: {}, loading: false, error: 'Network unavailable', refreshSkills });
    renderWithRouter(<SkillDetail />, { route: '/skill/test-skill', path: '/skill/:id', useProvider: false });
    expect(screen.queryByRole('heading', { name: 'Skill not found' })).not.toBeInTheDocument();
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toMatch(/^index, follow/);
    fireEvent.click(screen.getByRole('button', { name: 'Retry loading catalog' }));
    expect(refreshSkills).toHaveBeenCalledOnce();
  });

  it('shows instructions before related topics and copies the original file without prompt context', async () => {
    const skill = createMockSkill({ id: 'test-skill', category: 'frontend' });
    const original = '---\nname: test-skill\n---\n# Instructions\nRead this first.';
    (useSkills as Mock).mockReturnValue({ skills: [skill], stars: {}, loading: false });
    global.fetch = vi.fn().mockResolvedValue({ ok: true, text: async () => original });
    navigator.clipboard.writeText = vi.fn().mockResolvedValue(undefined);
    renderWithRouter(<SkillDetail />, { route: '/skill/test-skill', path: '/skill/:id', useProvider: false });
    const content = await screen.findByTestId('markdown-content');
    const related = screen.getByText(/Related topic guides/i);
    expect(content.compareDocumentPosition(related) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Interactive Prompt Builder/i), { target: { value: 'Private task context' } });
    fireEvent.click(screen.getByRole('button', { name: 'Copy SKILL.md' }));
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenLastCalledWith(original));
  });

  it('returns to the catalog query and filters after opening a skill card', async () => {
    const skill = createMockSkill({ id: 'test-skill' });
    (useSkills as Mock).mockReturnValue({ skills: [skill], stars: {}, loading: false });
    global.fetch = vi.fn().mockResolvedValue({ ok: true, text: async () => '# Instructions' });
    const { SkillCard } = await import('../../components/SkillCard');
    const query = '?q=react&category=frontend&match=all&required=hooks&sort=name';
    const router = createMemoryRouter([
      { path: '/core', element: <SkillCard skill={skill} starCount={0} /> },
      { path: '/skill/:id', element: <SkillDetail /> },
    ], { initialEntries: ['/core' + query] });
    render(<RouterProvider router={router} />);
    fireEvent.click(screen.getByRole('link', { name: /Read skill/ }));
    await screen.findByTestId('markdown-content');
    expect(screen.getByRole('link', { name: 'Back to Catalog' })).toHaveAttribute('href', '/core' + query);
    fireEvent.click(screen.getByRole('link', { name: 'Back to Catalog' }));
    await waitFor(() => expect(router.state.location.search).toBe(query));
  });

  describe('Loading state', () => {
    it('should show loading spinner when context is loading', async () => {
      (useSkills as Mock).mockReturnValue({
        skills: [],
        stars: {},
        loading: true,
      });

      renderWithRouter(<SkillDetail />, {
        route: '/skill/test-skill',
        path: '/skill/:id',
        useProvider: false
      });

      expect(screen.getByTestId('loader')).toBeInTheDocument();
    });

    it('should show loading spinner when markdown is loading', async () => {
      const mockSkill = createMockSkill({ id: 'test-skill' });
      (useSkills as Mock).mockReturnValue({
        skills: [mockSkill],
        stars: {},
        loading: false,
      });

      // Finish the shared request so another test can load the same skill.
      let finishLoading!: (response: Response) => void;
      const request = new Promise<Response>((resolve) => { finishLoading = resolve; });
      global.fetch = vi.fn().mockReturnValue(request);

      renderWithRouter(<SkillDetail />, {
        route: '/skill/test-skill',
        path: '/skill/:id',
        useProvider: false
      });

      expect(screen.getByTestId('loader')).toBeInTheDocument();
      await act(async () => { finishLoading(new Response('# Loaded instructions')); });
      expect(await screen.findByTestId('markdown-content')).toHaveTextContent('Loaded instructions');
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });
  });

  describe('Skill rendering', () => {
    it('should render skill details correctly', async () => {
      const mockSkill = createMockSkill({
        id: 'react-patterns',
        name: 'react-patterns',
        description: 'React design patterns and best practices',
        category: 'frontend',
      });

      (useSkills as Mock).mockReturnValue({
        skills: [mockSkill],
        stars: { 'react-patterns': 5 },
        loading: false,
      });

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        text: async () => '# React Patterns\n\nThis is the skill content.',
      });

      renderWithRouter(<SkillDetail />, {
        route: '/skill/react-patterns',
        path: '/skill/:id',
        useProvider: false
      });

      await waitFor(() => {
        expect(screen.getByText('@react-patterns')).toBeInTheDocument();
        expect(screen.getByText('React design patterns and best practices')).toBeInTheDocument();
        expect(screen.getByText(/Related topic guides/i)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Frontend design skills/i })).toHaveAttribute(
          'href',
          '/topics/frontend-design-skills/',
        );
        expect(screen.getByTestId('markdown-content')).toHaveTextContent('This is the skill content.');
        expect(document.title).toContain('react-patterns');
        expect(document.querySelector('meta[name="twitter:title"]')).toHaveAttribute(
          'content',
          '@react-patterns | Agentic Awesome Skills',
        );
        expect(global.fetch).toHaveBeenCalled();
      }, { timeout: 3000 });
    });

    it('falls back to the next markdown candidate when the first response is html', async () => {
      const mockSkill = createMockSkill({
        id: 'fallback-skill',
        name: 'fallback-skill',
      });

      (useSkills as Mock).mockReturnValue({
        skills: [mockSkill],
        stars: {},
        loading: false,
      });

      window.history.pushState({}, '', '/skill/fallback-skill');

      global.fetch = vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          text: async () => '<!doctype html><html></html>',
        })
        .mockResolvedValueOnce({
          ok: true,
          text: async () => '# Loaded from fallback',
        });

      renderWithRouter(<SkillDetail />, {
        route: '/skill/fallback-skill',
        path: '/skill/:id',
        useProvider: false
      });

      await waitFor(() => {
        expect(screen.getByTestId('markdown-content')).toHaveTextContent('Loaded from fallback');
      });
    });

    it('shows a retry action when markdown loading fails', async () => {
      const mockSkill = createMockSkill({
        id: 'broken-skill',
        name: 'broken-skill',
      });

      (useSkills as Mock).mockReturnValue({
        skills: [mockSkill],
        stars: {},
        loading: false,
      });

      window.history.pushState({}, '', '/skill/broken-skill');

      global.fetch = vi.fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 404,
          text: async () => '',
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 404,
          text: async () => '',
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 404,
          text: async () => '',
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 404,
          text: async () => '',
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 404,
          text: async () => '',
        })
        .mockResolvedValueOnce({
          ok: true,
          text: async () => '# Recovered content',
        });

      renderWithRouter(<SkillDetail />, {
        route: '/skill/broken-skill',
        path: '/skill/:id',
        useProvider: false
      });

      await waitFor(() => {
        expect(screen.getByText(/Failed to Load Content/i)).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /Retry loading content/i }));

      await waitFor(() => {
        expect(screen.getByTestId('markdown-content')).toHaveTextContent('Recovered content');
      });
    });

    it('should show skill not found when id does not exist', async () => {
      (useSkills as Mock).mockReturnValue({
        skills: [],
        stars: {},
        loading: false,
      });

      renderWithRouter(<SkillDetail />, {
        route: '/skill/nonexistent',
        path: '/skill/:id',
        useProvider: false
      });

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Skill not found', level: 1 })).toBeInTheDocument();
        expect(screen.getByText(/Check the skill ID/)).toBeInTheDocument();
        expect(document.title).toContain('Skill not found');
      });
    });
  });

  it('ignores an older markdown request after navigating to another skill', async () => {
    const first = createMockSkill({ id: 'delayed-first', name: 'delayed-first', path: 'delayed-first' });
    const second = createMockSkill({ id: 'current-second', name: 'current-second', path: 'current-second' });
    (useSkills as Mock).mockReturnValue({ skills: [first, second], stars: {}, loading: false });
    let finishFirst!: (response: unknown) => void;
    global.fetch = vi.fn().mockImplementation((url: string) => url.includes('delayed-first')
      ? new Promise((resolve) => { finishFirst = resolve; })
      : Promise.resolve({ ok: true, text: async () => '# Current second content' }));
    const router = createMemoryRouter([{ path: '/skill/:id', element: <SkillDetail /> }],
      { initialEntries: ['/skill/delayed-first'] });
    render(<RouterProvider router={router} />);
    await waitFor(() => expect(finishFirst).toBeDefined());
    await act(() => router.navigate('/skill/current-second'));
    await waitFor(() => expect(screen.getByTestId('markdown-content')).toHaveTextContent('Current second content'));
    await act(async () => { finishFirst({ ok: true, text: async () => '# Stale first content' }); });
    expect(screen.getByTestId('markdown-content')).toHaveTextContent('Current second content');
    fireEvent.click(screen.getByRole('button', { name: /Copy SKILL.md/i }));
    expect(navigator.clipboard.writeText).toHaveBeenLastCalledWith('# Current second content');
  });

  describe('Copy functionality', () => {
    it('should copy skill name to clipboard when clicked', async () => {
      const mockSkill = createMockSkill({ id: 'click-test', name: 'click-test' });

      (useSkills as Mock).mockReturnValue({
        skills: [mockSkill],
        stars: {},
        loading: false,
      });

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        text: async () => 'Content',
      });

      renderWithRouter(<SkillDetail />, {
        route: '/skill/click-test',
        path: '/skill/:id',
        useProvider: false
      });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Copy prompt/i })).toBeInTheDocument();
      });

      const copyButton = screen.getByRole('button', { name: /Copy prompt/i });
      fireEvent.click(copyButton);

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('Use @click-test');
    });

    it('replaces the reset timer on repeat copy and clears both timers on unmount', async () => {
      const skill = createMockSkill({ id: 'copy-timers' });
      (useSkills as Mock).mockReturnValue({ skills: [skill], stars: {}, loading: false });
      global.fetch = vi.fn().mockResolvedValue({ ok: true, text: async () => '# Copyable content' });
      const { unmount } = renderWithRouter(<SkillDetail />, { route: '/skill/copy-timers', path: '/skill/:id', useProvider: false });
      await screen.findByTestId('markdown-content');
      const copyPrompt = screen.getByRole('button', { name: 'Copy prompt' });
      const copyFile = screen.getByRole('button', { name: 'Copy SKILL.md' });

      vi.useFakeTimers();
      try {
        await act(async () => { fireEvent.click(copyPrompt); });
        expect(vi.getTimerCount()).toBe(1);

        await act(async () => {
          fireEvent.click(copyPrompt);
          fireEvent.click(copyFile);
        });
        expect(copyPrompt).toHaveTextContent('Copied!');
        expect(copyFile).toHaveTextContent('Copied SKILL.md!');
        expect(vi.getTimerCount()).toBe(2);

        unmount();
        expect(vi.getTimerCount()).toBe(0);
        await vi.advanceTimersByTimeAsync(2000);
      } finally {
        vi.useRealTimers();
      }
    });

    it('does not schedule a reset when the clipboard write resolves after unmount', async () => {
      const skill = createMockSkill({ id: 'pending-copy' });
      (useSkills as Mock).mockReturnValue({ skills: [skill], stars: {}, loading: false });
      global.fetch = vi.fn().mockResolvedValue({ ok: true, text: async () => '# Copyable content' });
      const { unmount } = renderWithRouter(<SkillDetail />, { route: '/skill/pending-copy', path: '/skill/:id', useProvider: false });
      await screen.findByTestId('markdown-content');
      let finishCopy!: () => void;
      vi.mocked(navigator.clipboard.writeText).mockReturnValueOnce(new Promise<void>((resolve) => {
        finishCopy = resolve;
      }));

      vi.useFakeTimers();
      try {
        fireEvent.click(screen.getByRole('button', { name: 'Copy prompt' }));
        unmount();
        await act(async () => { finishCopy(); });
        expect(vi.getTimerCount()).toBe(0);
      } finally {
        vi.useRealTimers();
      }
    });

    it.each(['Copy prompt', 'Copy SKILL.md'])('reports a failed %s without claiming success', async (button) => {
      const skill = createMockSkill({ id: 'clipboard-failure', name: 'clipboard-failure' });
      (useSkills as Mock).mockReturnValue({ skills: [skill], stars: {}, loading: false });
      global.fetch = vi.fn().mockResolvedValue({ ok: true, text: async () => '# Copyable content' });
      renderWithRouter(<SkillDetail />, { route: '/skill/clipboard-failure', path: '/skill/:id', useProvider: false });
      const copy = await screen.findByRole('button', { name: button });
      vi.mocked(navigator.clipboard.writeText).mockRejectedValueOnce(new Error('clipboard permission denied'));
      fireEvent.click(copy);
      expect(await screen.findByRole('alert')).toHaveTextContent('Clipboard unavailable');
      expect(copy).toHaveTextContent(button);
      expect(copy).not.toHaveTextContent('Copied');
      const fallback = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Text to copy' });
      expect(fallback).toHaveValue(button === 'Copy prompt' ? 'Use @clipboard-failure' : '# Copyable content');
      // The alert renders before the effect focuses and selects the manual copy field.
      await waitFor(() => {
        expect(fallback).toHaveFocus();
        expect(fallback.selectionStart).toBe(0);
        expect(fallback.selectionEnd).toBe(fallback.value.length);
      });
    });

    it('should link to Core artifact review without promising composition', async () => {
      const mockSkill = createMockSkill({ id: 'click-install', name: 'click-install' });

      (useSkills as Mock).mockReturnValue({
        skills: [mockSkill],
        stars: {},
        loading: false,
      });

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        text: async () => 'Content',
      });

      renderWithRouter(<SkillDetail />, {
        route: '/skill/click-install',
        path: '/skill/:id',
        useProvider: false,
      });

      await waitFor(() => {
        expect(screen.getByRole('link', { name: /Review a stack in Workbench/i })).toBeInTheDocument();
      });

      expect(screen.getByRole('link', { name: /Review a stack in Workbench/i })).toHaveAttribute(
        'href',
        '/workbench/',
      );
    });
  });

  describe('Star button integration', () => {
    it('should render star button component with correct count', async () => {
      const mockSkill = createMockSkill({ id: 'star-integration' });

      (useSkills as Mock).mockReturnValue({
        skills: [mockSkill],
        stars: { 'star-integration': 10 },
        loading: false,
      });

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        text: async () => 'Content',
      });

      renderWithRouter(<SkillDetail />, {
        route: '/skill/star-integration',
        path: '/skill/:id',
        useProvider: false
      });

      await waitFor(() => {
        const starBtn = screen.getByTestId('star-button');
        expect(starBtn).toBeInTheDocument();
        expect(starBtn).toHaveAttribute('data-community-count', '10');
      });
    });
  });

  describe('Similar skills recommendations', () => {
    it('suggests skills that share a category or tags, excluding the current skill', async () => {
      const current = createMockSkill({
        id: 'react-patterns',
        name: 'react-patterns',
        category: 'frontend',
        tags: ['react', 'ui'],
      });
      const similar = createMockSkill({
        id: 'react-hooks',
        name: 'react-hooks',
        category: 'frontend',
        tags: ['react'],
      });
      const unrelated = createMockSkill({
        id: 'terraform',
        name: 'terraform',
        category: 'infra',
        tags: ['iac'],
      });

      (useSkills as Mock).mockReturnValue({
        skills: [current, similar, unrelated],
        stars: {},
        loading: false,
      });

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        text: async () => '# content',
      });

      renderWithRouter(<SkillDetail />, {
        route: '/skill/react-patterns',
        path: '/skill/:id',
        useProvider: false,
      });

      await waitFor(() => {
        expect(screen.getByText(/Similar skills to consider/i)).toBeInTheDocument();
      });

      expect(screen.getByText('@react-hooks')).toBeInTheDocument();
      expect(screen.queryByText('@terraform')).not.toBeInTheDocument();
    });

    it('does not render recommendations when no other skill shares category or tags', async () => {
      const current = createMockSkill({
        id: 'solo-skill',
        name: 'solo-skill',
        category: 'frontend',
        tags: ['react'],
      });

      (useSkills as Mock).mockReturnValue({
        skills: [current],
        stars: {},
        loading: false,
      });

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        text: async () => '# Solo content',
      });

      renderWithRouter(<SkillDetail />, {
        route: '/skill/solo-skill',
        path: '/skill/:id',
        useProvider: false,
      });

      await waitFor(() => {
        expect(screen.getByText('@solo-skill')).toBeInTheDocument();
      });

      expect(screen.queryByText(/Similar skills to consider/i)).not.toBeInTheDocument();
    });
  });
});
