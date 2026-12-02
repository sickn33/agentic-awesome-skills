import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Markdown from 'react-markdown';
import { rehypeBoundedHighlight } from '../rehypeBoundedHighlight';

function bashFence(text: string) {
  return '\`\`\`bash\n' + text + '\n\`\`\`';
}

describe('bounded Markdown highlighting', () => {
  it('keeps large fenced blocks intact and highlights the next small block', () => {
    const large = 'x'.repeat(4_096);
    const { container } = render(
      <Markdown rehypePlugins={[rehypeBoundedHighlight]}>
        {[bashFence(large), bashFence('echo "ready"')].join('\n\n')}
      </Markdown>,
    );
    const [plain, highlighted] = container.querySelectorAll('pre > code');

    expect(plain).toHaveClass('language-bash', 'no-highlight');
    expect(plain).not.toHaveClass('hljs');
    expect(plain.textContent).toBe(large + '\n');
    expect(highlighted).toHaveClass('hljs');
  });

  it('uses a document budget for individually short blocks', () => {
    const smallFence = bashFence('#' + 'x'.repeat(4_094));
    const { container } = render(
      <Markdown rehypePlugins={[rehypeBoundedHighlight]}>
        {Array(9).fill(smallFence).join('\n\n')}
      </Markdown>,
    );

    expect(container.querySelectorAll('pre > code.hljs')).toHaveLength(8);
    expect(container.querySelectorAll('pre > code.no-highlight')).toHaveLength(1);
  });
});
