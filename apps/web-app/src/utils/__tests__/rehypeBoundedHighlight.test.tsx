import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Markdown from 'react-markdown';
import { rehypeBoundedHighlight } from '../rehypeBoundedHighlight';

function fence(text: string, language = 'js') {
  return '\`\`\`' + language + '\n' + text + '\n\`\`\`';
}

describe('bounded Markdown highlighting', () => {
  it('keeps large fenced blocks intact and highlights the next small block', () => {
    const large = 'x'.repeat(4_096);
    const { container } = render(
      <Markdown rehypePlugins={[rehypeBoundedHighlight]}>
        {[fence(large), fence('const ready = true;')].join('\n\n')}
      </Markdown>,
    );
    const [plain, highlighted] = container.querySelectorAll('pre > code');

    expect(plain).toHaveClass('language-js', 'no-highlight');
    expect(plain).not.toHaveClass('hljs');
    expect(plain.textContent).toBe(large + '\n');
    expect(highlighted).toHaveClass('hljs');
  });

  it('renders affected languages, aliases and embedding grammars as plain text', () => {
    const languages = ['bash', 'SH', 'Zsh', 'LiveScript', 'ls', 'scilab', 'sci',
      'stan', 'stanfuncs', 'csharp', 'cs', 'c#', 'perl', 'pl', 'pm',
      'shell', 'console', 'shellsession', 'dockerfile', 'docker', 'mojolicious'];
    const { container } = render(
      <Markdown rehypePlugins={[rehypeBoundedHighlight]}>
        {languages.map((language) => fence('sample text', language)).join('\n\n')}
      </Markdown>,
    );
    const blocks = [...container.querySelectorAll('pre > code')];
    expect(blocks).toHaveLength(languages.length);
    blocks.forEach((code) => {
      expect(code).toHaveClass('no-highlight');
      expect(code).not.toHaveClass('hljs');
      expect(code.textContent).toBe('sample text\n');
    });
  });

  it('uses a document budget for individually short blocks', () => {
    const smallFence = fence('//' + 'x'.repeat(4_093));
    const { container } = render(
      <Markdown rehypePlugins={[rehypeBoundedHighlight]}>
        {Array(9).fill(smallFence).join('\n\n')}
      </Markdown>,
    );

    expect(container.querySelectorAll('pre > code.hljs')).toHaveLength(8);
    expect(container.querySelectorAll('pre > code.no-highlight')).toHaveLength(1);
  });
});
