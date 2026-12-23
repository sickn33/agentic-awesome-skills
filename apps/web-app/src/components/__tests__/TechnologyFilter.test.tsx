import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TechnologyFilter } from '../TechnologyFilter';

function renderPicker(ids: string[]) {
  const select = vi.fn();
  render(<TechnologyFilter options={ids.map((id) => [id, 1])} adding={false} onSelect={select} />);
  const input = screen.getByRole('combobox', { name: 'Filter by technology' });
  fireEvent.focus(input);
  return { input, select };
}

describe('technology filter', () => {
  it('only mounts the first options initially and keeps the full list reachable', () => {
    const { input, select } = renderPicker(Array.from({ length: 270 }, (_, i) => `tool-${i}`));
    const list = screen.getByRole('listbox');
    const initial = within(list).getAllByRole('option');
    expect(initial.length).toBeLessThan(100);
    expect(initial[0]).toHaveAttribute('aria-setsize', '270');
    expect(screen.getByRole('status')).toHaveTextContent('270 matching technologies');
    expect(fireEvent.mouseDown(list)).toBe(false);
    fireEvent.scroll(list);
    expect(within(list).getAllByRole('option').length).toBeGreaterThan(initial.length);
    fireEvent.keyDown(input, { key: 'End' });
    const last = screen.getByRole('option', { name: 'Tool 269 (1)' });
    expect(input).toHaveAttribute('aria-activedescendant', last.id);
    expect(last).toHaveAttribute('aria-posinset', '270');
    fireEvent.keyDown(input, { key: 'Home' });
    expect(input).toHaveAttribute('aria-activedescendant', initial[0].id);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(select).toHaveBeenCalledWith('tool-269');
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it.each([
    ['K8s', 'kubernetes'], ['React Query', 'tanstack-query'], ['Golang', 'go'],
    ['Node JS', 'nodejs'], ['next.js', 'nextjs'], ['VS Code', 'vscode'],
    ['Go', 'go'], ['C++', 'cpp'], ['C#', 'csharp'], ['.NET', 'dotnet'],
  ])('finds %s by product name or slug', (query, expected) => {
    const { input, select } = renderPicker([
      'google', 'cpp', 'csharp', 'go', 'nodejs', 'dotnet', 'nextjs', 'vscode', 'kubernetes', 'tanstack-query',
    ]);
    fireEvent.change(input, { target: { value: query } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(select).toHaveBeenCalledWith(expected);
  });

  it('searches beyond the mounted options and does not apply a nonexistent technology', () => {
    const { input, select } = renderPicker([...Array.from({ length: 100 }, (_, i) => `tool-${i}`), 'blender']);
    for (const value of ['absent', '!!!']) {
      fireEvent.change(input, { target: { value } });
      expect(screen.getByText('No matching technologies')).toHaveAttribute('aria-disabled', 'true');
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(select).not.toHaveBeenCalled();
    }
    fireEvent.change(input, { target: { value: 'blen' } });
    fireEvent.click(screen.getByRole('option', { name: 'Blender (1)' }));
    expect(select).toHaveBeenCalledWith('blender');
  });
});
