import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import '../../scripts/locale-data.js';
import { LocalProse, ProseProvider } from './LocalProse';

const source = 'Use React to test your component.';
const translated = 'Teste deine Komponente mit React.';
function Example() {
  return <MemoryRouter initialEntries={['/de/core/']}>
    <ProseProvider><LocalProse text={source} /><code>npm install</code></ProseProvider>
  </MemoryRouter>;
}

describe('public translation fallback', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState(null, '', '/');
  });
  it('does not request a model when the browser lacks support', () => {
    window.history.replaceState(null, '', '/de/core/');
    vi.stubGlobal('Translator', undefined);
    render(<Example />);
    expect(screen.getByText(source)).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });
  it.each(['downloadable', 'available'])('translates with a %s model, with the original always accessible', async state => {
    window.history.replaceState(null, '', '/de/core/');
    const engine = { translate: vi.fn().mockResolvedValue(translated), destroy: vi.fn() };
    const create = vi.fn().mockResolvedValue(engine);
    vi.stubGlobal('Translator', { availability: vi.fn().mockResolvedValue(state), create });
    const view = render(<Example />);
    if (state === 'downloadable') {
      const button = await screen.findByRole('button', { name: /auf diesem Gerät/ });
      expect(create).not.toHaveBeenCalled();
      fireEvent.click(button);
    }
    expect(await screen.findByText(translated)).toHaveAttribute('title', source);
    expect(create).toHaveBeenCalledWith({ sourceLanguage: 'en', targetLanguage: 'de' });
    expect(engine.translate).toHaveBeenCalledTimes(1);
    expect(screen.getByText('npm install')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Original anzeigen' }));
    expect(screen.getByText(source)).toBeInTheDocument();
    view.unmount();
    expect(engine.destroy).toHaveBeenCalledOnce();
  });
});
