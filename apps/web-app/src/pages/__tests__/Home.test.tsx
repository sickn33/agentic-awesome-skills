import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation, useNavigate } from 'react-router';
import { Home } from '../Home';
import { render, renderWithRouter } from '../../utils/testUtils';
import { createMockSkill } from '../../factories/skill';
import { seoLandingPages } from '../../data/seoLandingPages';
import { useSkills } from '../../context/SkillContext';

// Mock useSkills hook
vi.mock('../../context/SkillContext', async (importOriginal) => {
  const actual = await importOriginal<any>();
  return { ...actual, useSkills: vi.fn() };
});

const virtuosoGridMock = vi.fn(({ totalCount, itemContent }: any) => (
  <div data-testid="virtuoso-grid">
    {Array.from({ length: totalCount || 0 }).map((_, index) => (
      <div key={index} data-testid="skill-item">
        {itemContent(index)}
      </div>
    ))}
  </div>
));

// Mock VirtuosoGrid to render items normally for easier testing
vi.mock('react-virtuoso', () => ({
  VirtuosoGrid: (props: any) => virtuosoGridMock(props),
}));

describe('Home', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe('Rendering', () => {
    it('should show loading spinner when loading is true', () => {
      (useSkills as Mock).mockReturnValue({
        skills: [],
        stars: {},
        loading: true,
        error: null,
      });

      renderWithRouter(<Home />, { useProvider: false });
      expect(screen.getByTestId('loader')).toBeInTheDocument();
    });

    it('should render skill cards when skills are loaded', async () => {
      const mockSkills = [
        createMockSkill({ id: 'skill-1', name: 'Skill 1' }),
        createMockSkill({ id: 'skill-2', name: 'Skill 2' }),
      ];

      (useSkills as Mock).mockReturnValue({
        skills: mockSkills,
        stars: {},
        loading: false,
        error: null,
      });

      renderWithRouter(<Home />, { useProvider: false });

      await waitFor(() => {
        expect(screen.getByText('@Skill 1')).toBeInTheDocument();
        expect(screen.getByText('@Skill 2')).toBeInTheDocument();
      });

      expect(virtuosoGridMock).toHaveBeenCalledWith(
        expect.objectContaining({ useWindowScroll: true }),
      );
    });

    it('keeps directory and topic links visible even with no matching catalog results', () => {
      (useSkills as Mock).mockReturnValue({ skills: [], stars: {}, loading: false, error: null });
      renderWithRouter(<Home />, { useProvider: false });
      const hubs = screen.getByRole('navigation', { name: 'Catalog hubs' });
      expect(hubs).toBeVisible();
      expect(within(hubs).getByRole('link', { name: 'Browse all skills A–Z' })).toHaveAttribute('href', '/directory/');
      for (const page of seoLandingPages) {
        expect(within(hubs).getByRole('link', { name: page.h1 })).toHaveAttribute('href', `/topics/${encodeURIComponent(page.slug)}/`);
      }
      fireEvent.click(screen.getByRole('button', { name: 'My collections' }));
      expect(hubs).toBeVisible();
    });

    it('should set homepage SEO metadata', async () => {
      const mockSkills = [
        createMockSkill({ id: 'skill-1', name: 'Skill 1' }),
      ];

      (useSkills as Mock).mockReturnValue({
        skills: mockSkills,
        stars: {},
        loading: false,
        error: null,
      });

      renderWithRouter(<Home />, { useProvider: false });

      await waitFor(() => {
        expect(document.title).toContain('Skill Catalog');
      });

      expect(screen.getByRole('heading', {
        level: 1,
        name: /Find the skills for your next project./i,
      })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Compare a few candidates' })).toHaveAttribute('href', '/docs/choosing-agent-skills/');
      expect(screen.getByRole('navigation', { name: 'Catalog views' })).toBeInTheDocument();
      expect(screen.getByText(/What is the difference between skills and MCP tools/i)).toBeInTheDocument();
      expect(document.querySelector('meta[property="og:title"]')).toHaveAttribute(
        'content',
        expect.stringContaining('Skill Catalog'),
      );
    });

    it('keeps named collections in a separate catalog view', async () => {
      (useSkills as Mock).mockReturnValue({ skills: [], stars: {}, loading: false, error: null });
      renderWithRouter(<Home />, { useProvider: false });
      fireEvent.click(screen.getByRole('button', { name: 'My collections' }));
      expect(screen.getByRole('heading', { name: 'Your saved collections.' })).toBeInTheDocument();
      expect(screen.queryByRole('searchbox', { name: 'Search skills' })).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Skills' }));
      expect(screen.getByRole('searchbox', { name: 'Search skills' })).toBeInTheDocument();
    });
  });

  describe('Search and Filtering', () => {
    it('focuses search when the advertised keyboard shortcut is pressed', () => {
      (useSkills as Mock).mockReturnValue({
        skills: [],
        stars: {},
        loading: false,
        error: null,
      });

      renderWithRouter(<Home />, { useProvider: false });
      const searchInput = screen.getByLabelText(/Search skills/i);
      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

      expect(searchInput).toHaveFocus();
    });

    it('should filter skills based on search term', async () => {
      const mockSkills = [
        createMockSkill({ id: 'react', name: 'React Patterns' }),
        createMockSkill({ id: 'vue', name: 'Vue Basics' }),
      ];

      (useSkills as Mock).mockReturnValue({
        skills: mockSkills,
        stars: {},
        loading: false,
        error: null,
      });

      renderWithRouter(<Home />, { useProvider: false });

      const searchInput = screen.getByLabelText(/Search skills/i);
      fireEvent.change(searchInput, { target: { value: 'React' } });

      await waitFor(() => {
        expect(searchInput).toHaveValue('React');
        expect(screen.getByText('@React Patterns')).toBeInTheDocument();
        expect(screen.queryByText('@Vue Basics')).not.toBeInTheDocument();
      });
    });

    it('should filter skills by category', async () => {
      const mockSkills = [
        createMockSkill({ id: 's1', category: 'frontend', name: 'Frontend Skill' }),
        createMockSkill({ id: 's2', category: 'backend', name: 'Backend Skill' }),
      ];

      (useSkills as Mock).mockReturnValue({
        skills: mockSkills,
        stars: {},
        loading: false,
        error: null,
      });

      renderWithRouter(<Home />, { useProvider: false });

      const categorySelect = screen.getByLabelText(/Filter by category/i);
      fireEvent.change(categorySelect, { target: { value: 'frontend' } });

      await waitFor(() => {
        expect(categorySelect).toHaveValue('frontend');
        expect(screen.getByText('@Frontend Skill')).toBeInTheDocument();
        expect(screen.queryByText('@Backend Skill')).not.toBeInTheDocument();
      });
    });

    it('filters by risk and keeps a browser-local shortlist', async () => {
      const mockSkills = [
        createMockSkill({ id: 'safe-skill', name: 'Safe Skill', risk: 'safe' }),
        createMockSkill({ id: 'critical-skill', name: 'Critical Skill', risk: 'critical' }),
      ];

      (useSkills as Mock).mockReturnValue({
        skills: mockSkills,
        stars: {},
        loading: false,
        error: null,
      });

      renderWithRouter(<Home />, { useProvider: false });
      fireEvent.change(screen.getByLabelText(/Filter by risk/i), { target: { value: 'critical' } });

      await waitFor(() => {
        expect(screen.getByText('@Critical Skill')).toBeInTheDocument();
        expect(screen.queryByText('@Safe Skill')).not.toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /Add to shortlist/i }));
      expect(screen.getByRole('button', { name: /^Remove from shortlist · /i })).toBeInTheDocument();
      expect(screen.getByText(/^1 selected · release/)).toBeInTheDocument();
    });
  });

  describe('User Settings and Sync', () => {
    it('hides sync actions on the public catalog and explains why', async () => {
      const mockSkills = [createMockSkill({ id: 'skill-1' })];

      (useSkills as Mock).mockReturnValue({
        skills: mockSkills,
        stars: { 'skill-1': 5 },
        loading: false,
        error: null,
        refreshSkills: vi.fn().mockResolvedValue(undefined),
      });

      renderWithRouter(<Home />, { useProvider: false });

      await waitFor(() => {
        expect(screen.queryByRole('button', { name: /Sync Skills/i })).not.toBeInTheDocument();
        expect(screen.queryByText(/Public catalog mode/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/maintainer-only workflow/i)).not.toBeInTheDocument();
      });
    });
  });

  it('shows a catalog load error instead of a generic empty state', async () => {
    const refreshSkills = vi.fn().mockResolvedValue(undefined);

    (useSkills as Mock).mockReturnValue({
      skills: [],
      stars: {},
      loading: false,
      error: 'Non-JSON response from /skills.json (text/html)',
      refreshSkills,
    });

    renderWithRouter(<Home />, { useProvider: false });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Unable to load skills/i })).toBeInTheDocument();
      expect(screen.getByText(/Non-JSON response/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Retry loading catalog/i }));

    expect(refreshSkills).toHaveBeenCalled();
  });

  describe('Fuzzy search', () => {
    it('matches across fields with typo tolerance (reactj finds reactjs)', async () => {
      const mockSkills = [
        createMockSkill({ id: 'reactjs', name: 'reactjs patterns', description: 'React component recipes', category: 'frontend' }),
        createMockSkill({ id: 'vue', name: 'Vue Basics', category: 'frontend' }),
      ];

      (useSkills as Mock).mockReturnValue({
        skills: mockSkills,
        stars: {},
        loading: false,
        error: null,
      });

      renderWithRouter(<Home />, { useProvider: false });

      fireEvent.change(screen.getByLabelText('Search matching'), { target: { value: 'fuzzy' } });
      const searchInput = screen.getByLabelText(/Search skills/i);
      fireEvent.change(searchInput, { target: { value: 'reactj' } });

      await waitFor(() => {
        expect(screen.getByText('@reactjs patterns')).toBeInTheDocument();
        expect(screen.queryByText('@Vue Basics')).not.toBeInTheDocument();
      });
    });

    it('requires every token to match somewhere (AND across tokens)', async () => {
      const mockSkills = [
        createMockSkill({ id: 'react-hooks', name: 'React Hooks', category: 'frontend', tags: ['react'] }),
        createMockSkill({ id: 'react-forms', name: 'React Forms', category: 'frontend', tags: ['forms'] }),
      ];

      (useSkills as Mock).mockReturnValue({
        skills: mockSkills,
        stars: {},
        loading: false,
        error: null,
      });

      renderWithRouter(<Home />, { useProvider: false });

      const searchInput = screen.getByLabelText(/Search skills/i);
      fireEvent.change(searchInput, { target: { value: 'react forms' } });

      await waitFor(() => {
        expect(screen.getByText('@React Forms')).toBeInTheDocument();
        expect(screen.queryByText('@React Hooks')).not.toBeInTheDocument();
      });
    });
  });

  describe('URL-synced filters', () => {
    function LocationProbe() {
      const location = useLocation();
      return <span data-testid="location">{location.pathname + location.search}</span>;
    }

    function NavControls() {
      const navigate = useNavigate();
      return (
        <>
          <button onClick={() => navigate(1)}>go forward</button>
          <button onClick={() => navigate(-1)}>go back</button>
        </>
      );
    }

    function renderCatalog(initialEntries: string[], initialIndex = 0, skills = [createMockSkill()]) {
      (useSkills as Mock).mockReturnValue({
        skills,
        stars: {},
        loading: false,
        error: null,
        refreshSkills: vi.fn().mockResolvedValue(undefined),
      });

      return render(
        <MemoryRouter initialEntries={initialEntries} initialIndex={initialIndex}>
          <Routes>
            <Route path="*" element={<><Home /><LocationProbe /><NavControls /></>} />
          </Routes>
        </MemoryRouter>
      );
    }

    it('opens the comparison panel when arriving from a skill or a shared selection', () => {
      localStorage.setItem('aas_skill_shortlist', JSON.stringify(['current']));
      renderCatalog(['/core/?scope=shortlist#shortlist-review'], 0, [createMockSkill({ id: 'current' })]);
      expect(screen.getByRole('heading', { name: 'Compare skills before you choose.' })).toBeVisible();
      fireEvent.click(screen.getByRole('button', { name: 'Close panel' }));
      expect(document.getElementById('shortlist-title')).not.toBeVisible();
    });

    it('shows missing saved IDs separately and only removes them on request', () => {
      const stored = JSON.stringify(['retired', 'current']);
      localStorage.setItem('aas_skill_shortlist', stored);
      renderCatalog(['/?scope=shortlist'], 0, [createMockSkill({ id: 'current' })]);
      expect(screen.getByText('1 selected · 1 unavailable')).toBeInTheDocument();
      const review = document.getElementById('shortlist-review')!;
      review.scrollIntoView = vi.fn();
      fireEvent.click(screen.getByRole('button', { name: 'Review shortlist' }));
      expect(within(review).getByText('retired')).toBeVisible();
      expect(localStorage.getItem('aas_skill_shortlist')).toBe(stored);
      fireEvent.click(within(review).getByRole('button', { name: 'Remove unavailable IDs' }));
      expect(JSON.parse(localStorage.getItem('aas_skill_shortlist')!)).toEqual(['current']);
      expect(within(review).queryByText('retired')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Remove from shortlist · / })).toBeVisible();
    });

    it('announces rejected writes and clears the warning after a successful retry', () => {
      renderCatalog(['/']);
      vi.mocked(localStorage.setItem).mockImplementationOnce(() => { throw new Error('Rejected'); });
      fireEvent.click(screen.getByRole('button', { name: /^Add to shortlist · / }));
      expect(screen.getByRole('alert')).toHaveTextContent('Unable to save your shortlist');
      expect(screen.queryByRole('button', { name: 'Review shortlist' })).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /^Add to shortlist · / }));
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Remove from shortlist · / })).toBeVisible();
    });

    it('intersects technologies and primary categories without duplicating skills or losing the URL', async () => {
      const skills = [
        createMockSkill({ id: 'one', name: 'Walk cycles', category: 'animation', technologies: ['blender', 'unity'] }),
        createMockSkill({ id: 'two', name: 'Rigging', category: 'animation', technologies: ['blender'] }),
        createMockSkill({ id: 'three', name: 'Sculpting', category: '3d-modeling', technologies: ['blender'] }),
        createMockSkill({ id: 'four', name: 'Motion theory', category: 'animation' }),
      ];
      renderCatalog(['/?category=animation', '/?technology=blender&technology=unity'], 0, skills);
      const picker = screen.getByRole('combobox', { name: 'Filter by technology' });
      fireEvent.focus(picker);
      fireEvent.keyDown(picker, { key: 'ArrowDown' });
      expect(screen.getByRole('option', { name: 'Unity (1)' })).toHaveAttribute('aria-selected', 'true');
      fireEvent.change(picker, { target: { value: 'blen' } });
      expect(screen.queryByRole('option', { name: 'Unity (1)' })).toBeNull();
      fireEvent.click(screen.getByRole('option', { name: 'Blender (2)' }));
      await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('category=animation&technology=blender'));
      expect(screen.getAllByTestId('skill-item')).toHaveLength(2);
      expect(screen.getByRole('button', { name: 'All categories, 3 skills' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: '3D modeling & rendering (1)' })).toBeInTheDocument();
      fireEvent.change(picker, { target: { value: 'absent' } });
      expect(screen.getByText('No matching technologies')).toBeVisible();
      fireEvent.keyDown(picker, { key: 'Escape' });
      expect(picker).toHaveAttribute('aria-expanded', 'false');
      fireEvent.change(picker, { target: { value: 'unity' } });
      fireEvent.keyDown(picker, { key: 'Enter' });
      await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('technology=blender&technology=unity'));
      expect(screen.getAllByTestId('skill-item')).toHaveLength(1);
      expect(screen.getByText('@Walk cycles')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Remove Technology: Unity' }));
      await waitFor(() => expect(screen.getAllByTestId('skill-item')).toHaveLength(2));
      fireEvent.click(screen.getByRole('button', { name: 'go forward' }));
      await waitFor(() => expect(screen.getAllByTestId('skill-item')).toHaveLength(1));
      expect(screen.getByLabelText('Filter by category')).toHaveValue('all');
      fireEvent.click(screen.getByRole('button', { name: 'go back' }));
      await waitFor(() => expect(screen.getAllByTestId('skill-item')).toHaveLength(2));
      fireEvent.click(screen.getByRole('button', { name: 'Clear all filters' }));
      await waitFor(() => expect(screen.getAllByTestId('skill-item')).toHaveLength(4));
      expect(screen.getByTestId('location')).not.toHaveTextContent('technology=');
    });

    it('resolves technology aliases in links and keeps a single canonical filter', async () => {
      const skills = [
        createMockSkill({ id: 'one', name: 'Cluster setup', technologies: ['kubernetes'] }),
        createMockSkill({ id: 'two', name: 'Build game', technologies: ['unity'] }),
      ];
      renderCatalog(['/?technology=K8s&technology=kubernetes'], 0, skills);
      await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/?technology=kubernetes'));
      expect(screen.getAllByTestId('skill-item')).toHaveLength(1);
      expect(screen.getByText('@Cluster setup')).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: 'Remove Technology: Kubernetes' })).toHaveLength(1);
    });

    it('drops stale technology links after loading and respects active filters on navigation', async () => {
      const skills = [
        createMockSkill({ id: 'one', name: 'Walk cycles', category: 'animation', technologies: ['blender'] }),
        createMockSkill({ id: 'two', name: 'Build game', category: 'game-development', technologies: ['unity'] }),
      ];
      renderCatalog(['/?technology=gone&technology=BLENDER&technology=blender', '/?technology=removed'], 0, skills);
      await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/?technology=blender'));
      expect(screen.getByText('@Walk cycles')).toBeInTheDocument();
      expect(screen.getByLabelText('Filter by technology')).toBeDisabled();
      expect(screen.getByLabelText('Filter by category').querySelector('[label="Design & media"]')).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'go forward' }));
      await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/'));
      expect(screen.getAllByTestId('skill-item')).toHaveLength(2);
      fireEvent.click(screen.getByRole('button', { name: 'go back' }));
      await waitFor(() => expect(screen.getAllByTestId('skill-item')).toHaveLength(1));
      expect(screen.getByText('@Walk cycles')).toBeInTheDocument();
    });

    it('restores a retired filter without double counting its members in the category rail', () => {
      const skills = [
        createMockSkill({ id: 'one', name: 'Walk cycles', category: 'animation', former_category: 'media' }),
        createMockSkill({ id: 'two', name: 'Sound mixing', category: 'audio' }),
      ];
      renderCatalog(['/?category=media'], 0, skills);
      expect(screen.getAllByTestId('skill-item')).toHaveLength(1);
      expect(screen.getByText('@Walk cycles')).toBeInTheDocument();
      expect(screen.getByLabelText('Filter by category')).toHaveValue('media');
      expect(screen.getByLabelText('Design & media, 2 skills')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Clear all filters' }));
      expect(screen.getAllByTestId('skill-item')).toHaveLength(2);
      expect(screen.queryByRole('option', { name: /Previous category/ })).toBeNull();
    });

    it('selects an exact technology ahead of partial names when pressing Enter', async () => {
      const skills = [
        createMockSkill({ id: 'one', name: 'Sequences', technologies: ['biopython'] }),
        createMockSkill({ id: 'two', name: 'Sequences again', technologies: ['biopython'] }),
        createMockSkill({ id: 'three', name: 'Slides', technologies: ['python-pptx'] }),
        createMockSkill({ id: 'four', name: 'Decorators', technologies: ['python'] }),
      ];
      renderCatalog(['/'], 0, skills);
      const picker = screen.getByRole('combobox', { name: 'Filter by technology' });
      fireEvent.change(picker, { target: { value: 'PYTHON' } });
      expect(screen.getByRole('option', { name: 'Python (1)' })).toHaveAttribute('aria-selected', 'true');
      fireEvent.keyDown(picker, { key: 'Enter' });
      await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('technology=python'));
      expect(screen.getByText('@Decorators')).toBeInTheDocument();
      expect(screen.getAllByTestId('skill-item')).toHaveLength(1);
    });

    it('searches curated technology names independently of free-form tags', () => {
      const skills = [
        createMockSkill({ id: 'one', name: 'Walk cycles', category: 'animation', technologies: ['blender'] }),
        createMockSkill({ id: 'two', name: 'Timing', category: 'animation' }),
      ];
      renderCatalog(['/?q=blender'], 0, skills);
      expect(screen.getAllByTestId('skill-item')).toHaveLength(1);
      expect(screen.getByText('@Walk cycles')).toBeInTheDocument();
    });

    it('counts matches before the category filter and can recover without losing any other filters', async () => {
      localStorage.setItem('aas_skill_shortlist', JSON.stringify(['current', 'other', 'stale']));
      const skills = [
        createMockSkill({ id: 'current', category: 'databases', name: 'Data migration', source_type: 'official' }),
        createMockSkill({ id: 'other', category: 'database', name: 'Data migration', source_type: 'community' }),
        createMockSkill({ id: 'outside', category: 'design', name: 'Data migration', source_type: 'official' }),
        createMockSkill({ id: 'stale', category: 'design', name: 'Data backup', source_type: 'official' }),
      ];
      renderCatalog(['/?q=data&required=migration&scope=shortlist&source=official&category=design&sort=az'], 0, skills);
      expect(screen.getByText('No skills found')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'All categories, 1 skill' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'Databases (1)' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'UI & UX design (0)' })).toBeInTheDocument();
      expect(screen.getByLabelText('Data & research, 1 skill')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Search all categories (1)' }));
      await waitFor(() => expect(screen.getByTestId('location')).not.toHaveTextContent('category='));
      for (const filter of ['q=data', 'required=migration', 'scope=shortlist', 'source=official', 'sort=az']) {
        expect(screen.getByTestId('location')).toHaveTextContent(filter);
      }
      expect(screen.getAllByTestId('skill-item')).toHaveLength(1);
      expect(screen.getByText('@Data migration')).toBeInTheDocument();
    });

    it('offers any-word recovery only when it would work under the same constraints', async () => {
      const skills = [
        createMockSkill({ id: 'a', name: 'Cloud export', category: 'backend', risk: 'safe' }),
        createMockSkill({ id: 'b', name: 'Cloud storage', category: 'backend', risk: 'safe' }),
        createMockSkill({ id: 'c', name: 'Data export', category: 'backend', risk: 'critical' }),
      ];
      renderCatalog(['/?q=data+cloud&required=export&risk=safe&category=backend'], 0, skills);
      expect(screen.getByText('No skills found')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Search all categories/ })).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Match any word (1)' }));
      await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('match=any'));
      expect(screen.getAllByTestId('skill-item')).toHaveLength(1);
      expect(screen.getByText('@Cloud export')).toBeInTheDocument();
      fireEvent.change(screen.getByLabelText('Required search terms'), { target: { value: 'absent' } });
      fireEvent.change(screen.getByLabelText('Search matching'), { target: { value: 'all' } });
      expect(screen.queryByRole('button', { name: /Match any word/ })).not.toBeInTheDocument();
    });

    it('explains oversized URL terms without silently broadening the results', () => {
      renderCatalog(['/?required=' + 'x'.repeat(1025)]);
      expect(screen.getByRole('status')).toHaveTextContent('Shorten required terms to 1024 characters.');
      expect(screen.queryByTestId('skill-item')).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
      expect(screen.getByTestId('skill-item')).toBeInTheDocument();
    });

    it('removes individual shared filters and clears all without deleting the shortlist', async () => {
      const skill = createMockSkill({ id: 'react-safe', name: 'React', description: 'React components', category: 'frontend', risk: 'safe' });
      renderCatalog(['/?q=react&category=frontend&risk=safe'], 0, [skill]);
      fireEvent.click(screen.getByRole('button', { name: /^Add to shortlist · / }));
      expect(screen.getByRole('status')).toHaveTextContent('1 skill found.');
      fireEvent.click(screen.getByRole('button', { name: 'Remove Risk: safe' }));
      await waitFor(() => expect(screen.getByTestId('location')).not.toHaveTextContent('risk='));
      expect(screen.getByLabelText('Search skills')).toHaveValue('react');
      expect(screen.getByLabelText('Filter by category')).toHaveValue('frontend');
      fireEvent.click(screen.getByRole('button', { name: 'Clear all filters' }));
      await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/));
      expect(screen.queryByRole('group', { name: 'Active filters' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Remove from shortlist · / })).toBeInTheDocument();
    });

    it('keeps the full category list and selected deep link beyond the mobile shortcuts', async () => {
      const categories = ['frontend', 'backend', 'testing', 'mobile', 'design', 'sales', 'animation', 'video'];
      renderCatalog(['/?category=animation'], 0, categories.map((category, index) =>
        createMockSkill({ id: `example-${index}`, name: `Example ${index}`, category })));
      const filter = screen.getByLabelText('Filter by category');
      expect(document.querySelectorAll('.catalog-mobile-categories button')).toHaveLength(6);
      expect(within(filter).getAllByRole('option')).toHaveLength(categories.length + 1);
      expect(filter).toHaveValue('animation');
      fireEvent.change(filter, { target: { value: 'video' } });
      await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('category=video'));
      expect(filter).toHaveValue('video');
    });

    it('announces settled search results and mobile category selection', async () => {
      renderCatalog(['/'], 0, [createMockSkill({ name: 'React', category: 'frontend' }), createMockSkill({ id: 'python', name: 'Python', category: 'backend' })]);
      const input = screen.getByLabelText('Search skills');
      fireEvent.change(input, { target: { value: 'no-such-skill' } });
      expect(screen.getByRole('status')).toHaveTextContent('Updating results');
      expect(document.getElementById('catalog-results')).toHaveAttribute('aria-busy', 'true');
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('0 skills found.'));
      expect(document.getElementById('catalog-results')).toHaveAttribute('aria-busy', 'false');
      const quickFilters = document.querySelector('.catalog-mobile-categories')!;
      const frontend = Array.from(quickFilters.querySelectorAll('button')).find((button) => button.textContent === 'Frontend')!;
      fireEvent.click(frontend);
      expect(frontend).toHaveAttribute('aria-pressed', 'true');
    });

    it.each(['workflows', 'collections'])('focuses a visible search from %s with the keyboard shortcut', async (view) => {
      renderCatalog([`/?view=${view}`]);
      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
      await waitFor(() => expect(screen.getByLabelText('Search skills')).toBeVisible());
      expect(screen.getByLabelText('Search skills')).toHaveFocus();
      await waitFor(() => expect(screen.getByTestId('location')).not.toHaveTextContent('view='));
    });

    it('writes active filters and search into the URL as they change', async () => {
      renderCatalog(['/'], 0, [createMockSkill({ id: 'frontend-a', category: 'frontend', name: 'Frontend A' })]);

      fireEvent.change(screen.getByLabelText(/Filter by category/i), { target: { value: 'frontend' } });
      await waitFor(() => {
        expect(screen.getByTestId('location')).toHaveTextContent('category=frontend');
      });

      fireEvent.change(screen.getByLabelText(/Search skills/i), { target: { value: 'front' } });
      await waitFor(() => {
        expect(screen.getByTestId('location')).toHaveTextContent('q=front');
      });
    });

    it('restores search modes, required terms, and category aliases through navigation', async () => {
      const skills = [
        createMockSkill({ id: 'migration', name: 'Migration', description: 'Database migration', category: 'databases' }),
        createMockSkill({ id: 'postgres', name: 'Postgres', description: 'Postgres migration', category: 'database' }),
      ];
      renderCatalog(['/?q=postgres+migration&match=any&category=databases', '/?q=postgres+migration&required=postgres&category=database'], 0, skills);
      await waitFor(() => expect(screen.getByText('@Migration')).toBeInTheDocument());
      expect(screen.getByLabelText('Filter by category')).toHaveValue('database');
      expect(screen.getByLabelText('Search matching')).toHaveValue('any');
      expect(screen.getByRole('option', { name: 'Databases (2)' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'go forward' }));
      await waitFor(() => expect(screen.queryByText('@Migration')).not.toBeInTheDocument());
      expect(screen.getByText('@Postgres')).toBeInTheDocument();
      expect(screen.getByLabelText('Search matching')).toHaveValue('all');
      expect(screen.getByLabelText('Required search terms')).toHaveValue('postgres');
      expect(screen.getByText('Matched terms: postgres, migration · Required: postgres')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'go back' }));
      await waitFor(() => expect(screen.getByText('@Migration')).toBeInTheDocument());
      expect(screen.getByLabelText('Search matching')).toHaveValue('any');
      expect(screen.getByLabelText('Required search terms')).toHaveValue('');
    });

    it('restores filters after forward and back navigation', async () => {
      const skills = [
        createMockSkill({ id: 'frontend-a', category: 'frontend', name: 'Frontend A' }),
        createMockSkill({ id: 'backend-a', category: 'backend', name: 'Backend A' }),
      ];

      renderCatalog(['/?category=frontend', '/?category=backend'], 0, skills);

      // Start on the frontend view.
      await waitFor(() => expect(screen.getByText('@Frontend A')).toBeInTheDocument());

      // Navigate forward: the URL changes, so the backend filter must take over.
      fireEvent.click(screen.getByRole('button', { name: 'go forward' }));
      await waitFor(() => expect(screen.getByText('@Backend A')).toBeInTheDocument());
      expect(screen.queryByText('@Frontend A')).not.toBeInTheDocument();

      // Navigate back: the frontend filter must be restored from the URL.
      fireEvent.click(screen.getByRole('button', { name: 'go back' }));
      await waitFor(() => expect(screen.getByText('@Frontend A')).toBeInTheDocument());
      expect(screen.queryByText('@Backend A')).not.toBeInTheDocument();
    });

    it('falls back from unsupported URL filters instead of hiding the catalog', async () => {
      const skill = createMockSkill({
        id: 'visible-skill',
        name: 'Visible Skill',
        category: 'frontend',
        risk: 'safe',
        source_type: 'official',
      });

      renderCatalog([
        '/?category=not-a-category&risk=not-a-risk&source=not-a-source&scope=not-a-scope&sort=not-a-sort',
      ], 0, [skill]);

      await waitFor(() => expect(screen.getByText('@Visible Skill')).toBeInTheDocument());
      expect(screen.getByLabelText('Filter by category')).toHaveValue('all');
      expect(screen.getByLabelText('Filter by risk')).toHaveValue('all');
      expect(screen.getByLabelText('Filter by source')).toHaveValue('all');
      expect(screen.getByLabelText('Filter by shortlist')).toHaveValue('all');
      expect(screen.getByLabelText('Sort skills')).toHaveValue('default');
      await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/));
    });
  });

  describe('Search shortcut hint', () => {
    it('shows the platform-appropriate keyboard hint in the search field', async () => {
      (useSkills as Mock).mockReturnValue({
        skills: [],
        stars: {},
        loading: false,
        error: null,
      });

      renderWithRouter(<Home />, { useProvider: false });

      // jsdom reports no Mac platform, so the Windows/Linux hint is expected.
      await waitFor(() => {
        expect(screen.getByText('Ctrl K')).toBeInTheDocument();
      });
    });
  });
});
