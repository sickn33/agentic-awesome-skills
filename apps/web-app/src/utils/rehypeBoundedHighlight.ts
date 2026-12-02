import rehypeHighlight from 'rehype-highlight';
import { visit } from 'unist-util-visit';

const MAX_BLOCK_LENGTH = 4_096;
const MAX_DOCUMENT_LENGTH = 32_768;

export function rehypeBoundedHighlight() {
  const highlight = rehypeHighlight();

  return (...args: Parameters<typeof highlight>) => {
    const [tree] = args;
    let remaining = MAX_DOCUMENT_LENGTH;

    visit(tree, 'element', (node, _, parent) => {
      if (node.tagName !== 'code' || parent?.type !== 'element' || parent.tagName !== 'pre') return;

      // React Markdown emits fenced code as text. Treat unexpected children as
      // plain code too so they cannot bypass the input budget.
      let length = 0;
      for (const child of node.children) {
        length += child.type === 'text' ? child.value.length : MAX_BLOCK_LENGTH + 1;
        if (length > MAX_BLOCK_LENGTH || length > remaining) {
          const classes = node.properties.className;
          node.properties.className = ['no-highlight', ...(Array.isArray(classes) ? classes : [])];
          return;
        }
      }

      remaining -= length;
    });

    highlight(...args);
  };
}
