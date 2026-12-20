import { visit } from 'unist-util-visit';

import selections from '../data/skillReferences.json' with { type: 'json' };

// The editorial list alone cannot create a link. The destination must still
// exist and the author must still recommend it in the current document.
export function reviewedTargets(source, catalog) {
  const targets = Object.hasOwn(selections, source) ? selections[source] : [];
  return new Set(targets.filter(id => id !== source && catalog.has(id)));
}

// Only link explicit recommendations with a rationale. Ordinary mentions of
// catalog names (e.g. "base" or "design-system") are often unrelated.
function recommendation(children) {
  const [first, code, rest] = children;
  if (first?.type !== 'text') return;
  const mention = /^@([a-z0-9][a-z0-9_-]*)\s+[-–—]\s+\S/.exec(first.value);
  if (mention) return mention[1];
  if (code?.type === 'inlineCode' && /^[a-z0-9][a-z0-9_-]*$/.test(code.value)
      && first.value === code.value + ' (' && rest?.type === 'text' && /^\)\s+[-–—]\s+\S/.test(rest.value)) {
    return code.value;
  }
}

export function linkSkillReferences(tree, { source, catalog, base }) {
  const linked = new Set();
  if (!catalog.size) return linked;
  const reserved = new Set([source]);
  visit(tree, ['link', 'definition'], ({ url }) => {
    const id = url.match(/(?:^|\/)([a-z0-9_-]+)(?:\/SKILL\.md|\/)?(?:[?#].*)?$/)?.[1];
    if (id) reserved.add(id);
  });
  function add(children, id, start = 0) {
    if (!id || !catalog.has(id) || reserved.has(id) || linked.size >= 5) return;
    const text = children[0].value;
    const end = start + id.length + Number(text.startsWith('@'));
    const anchor = { type: 'text', value: text.slice(start, end) };
    const link = { type: 'link', url: base + id + '/', children: [anchor] };
    const prefix = start ? [{ type: 'text', value: text.slice(0, start) }] : [];
    children.splice(0, 1, ...prefix, link, { type: 'text', value: text.slice(end) });
    reserved.add(id);
    linked.add(id);
  }

  let related = false;
  for (const block of tree.children) {
    if (block.type === 'heading') {
      related = block.depth === 2 && block.children.length === 1 && block.children[0].type === 'text'
        && block.children[0].value === 'Related Skills';
    } else if (related && block.type === 'list') {
      for (const item of block.children) {
        const paragraph = item.children[0];
        if (paragraph?.type === 'paragraph') add(paragraph.children, recommendation(paragraph.children));
      }
    } else if (block.type === 'paragraph' && block.children[0]?.type === 'text') {
      const pair = /^Pair this skill with ([a-z0-9][a-z0-9_-]*) when both are installed:/.exec(block.children[0].value);
      if (pair) add(block.children, pair[1], 'Pair this skill with '.length);
    }
  }
  return linked;
}

export function remarkSkillReferences(options) {
  return (tree) => { linkSkillReferences(tree, options); };
}
