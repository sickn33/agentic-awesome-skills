import rehypeHighlight from 'rehype-highlight';
import { visit } from 'unist-util-visit';

const MAX_BLOCK_LENGTH = 4_096;
const MAX_DOCUMENT_LENGTH = 32_768;

// Keep the affected grammars out of the synchronous renderer until a fixed
// highlight.js release is available (CVE-2026-133937).
const PLAIN_TEXT_GRAMMARS = new Set([
  'bash', 'sh', 'zsh', 'livescript', 'ls', 'scilab', 'sci',
  'stan', 'stanfuncs', 'csharp', 'cs', 'c#', 'perl', 'pl', 'pm',
  // These grammars delegate to Bash or Perl for embedded text.
  'shell', 'console', 'shellsession', 'dockerfile', 'docker', 'mojolicious',
]);

export function rehypeBoundedHighlight() {
  const highlight = rehypeHighlight();

  return (...args: Parameters<typeof highlight>) => {
    const [tree] = args;
    let remaining = MAX_DOCUMENT_LENGTH;

    visit(tree, 'element', (node, _, parent) => {
      if (node.tagName !== 'code' || parent?.type !== 'element' || parent.tagName !== 'pre') return;

      const classes = Array.isArray(node.properties.className) ? node.properties.className : [];
      if (classes.some((name) => {
        const language = /^lang(?:uage)?-(.+)$/i.exec(String(name));
        return language !== null && PLAIN_TEXT_GRAMMARS.has(language[1].toLowerCase());
      })) {
        node.properties.className = ['no-highlight', ...classes];
        return;
      }

      // React Markdown emits fenced code as text. Treat unexpected children as
      // plain code too so they cannot bypass the input budget.
      let length = 0;
      for (const child of node.children) {
        length += child.type === 'text' ? child.value.length : MAX_BLOCK_LENGTH + 1;
        if (length > MAX_BLOCK_LENGTH || length > remaining) {
          node.properties.className = ['no-highlight', ...classes];
          return;
        }
      }

      remaining -= length;
    });

    highlight(...args);
  };
}
