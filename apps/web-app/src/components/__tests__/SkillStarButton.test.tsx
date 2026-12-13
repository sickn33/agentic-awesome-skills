import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SkillStarButton } from '../SkillStarButton';

describe('local save feedback', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it.each(['default', 'compact'] as const)('reports a rejected %s save and acknowledges only a successful retry', async (variant) => {
    const saved = vi.fn();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(localStorage.setItem).mockImplementationOnce(() => { throw new Error('Storage full'); });
    render(<SkillStarButton skillId="constructor" variant={variant} onSaveClick={saved} />);
    const button = screen.getByRole('button', { name: 'Save locally' });
    fireEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to save');
    expect(button).toHaveAccessibleDescription('Unable to save. Check browser storage and try again.');
    expect(saved).not.toHaveBeenCalled();
    expect(localStorage.getItem('saved_skills')).toBeNull();
    fireEvent.click(button);
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(button).not.toHaveAttribute('aria-describedby');
    expect(screen.getByRole('button', { name: 'Saved locally' })).toBeDisabled();
    expect(localStorage.getItem('saved_skills')).toBe('{"constructor":true}');
  });

  it('leaves an unrecognized save format intact', async () => {
    localStorage.setItem('saved_skills', '["existing"]');
    render(<SkillStarButton skillId="new" />);
    fireEvent.click(screen.getByRole('button', { name: 'Save locally' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to save');
    expect(localStorage.getItem('saved_skills')).toBe('["existing"]');
  });
});
