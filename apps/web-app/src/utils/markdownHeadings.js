function plainText(node) {
  return node.value ?? node.alt ?? node.children?.map(plainText).join('') ?? '';
}

// Shared by browser rendering, static HTML, and link verification.
export function assignHeadings(tree, embedded = false) {
  const used = new Set();
  const outline = [];
  const jumps = [];
  const guide = 'references/guide.md';
  let guideLinked = false;
  // A skill page supplies its own h1. Nest the source outline without
  // changing Markdown depths used for navigation and reference matching.
  const hasTitle = node => (node.type === 'heading' && node.depth === 1) || node.children?.some(hasTitle);
  const nest = embedded && hasTitle(tree);
  function visit(node) {
    if (node.type === 'heading') {
      // A few source tables of contents use explicit Markdown heading IDs.
      const last = node.children?.at(-1);
      const explicit = last?.type === 'text' && last.value.match(/\s+\{#([a-z][a-z0-9_-]{0,90})\}\s*$/);
      if (explicit) last.value = last.value.slice(0, explicit.index);
      const label = plainText(node).trim();
      const slug = explicit?.[1] || label.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-') || 'section';
      let id = slug;
      let suffix = 0;
      while (used.has(id)) id = `${slug}-${++suffix}`;
      used.add(id);
      node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id } };
      if (nest) node.data.hName = `h${Math.min(6, node.depth + 1)}`;
      if (node.depth === 2) outline.push({ label, id });
    }
    if (embedded && node.type === 'paragraph') {
      // Only a literal, empty anchor at the start of a paragraph. Do not
      // enable inline HTML or copy arbitrary attributes from skill files.
      const [start, end] = node.children;
      const anchor = start?.type === 'html' && start.value.match(/^<a id="([a-z][a-z0-9_-]{0,90})">$/);
      if (anchor && end?.type === 'html' && end.value === '</a>' && !used.has(anchor[1])) {
        node.children.splice(0, 2);
        node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id: anchor[1] } };
        used.add(anchor[1]);
      }
    }
    if (embedded && node.type === 'link') {
      if (node.url === guide) guideLinked = true;
      if (/^#[a-z][a-z0-9_-]{0,90}$/.test(node.url)) jumps.push(node);
    }
    node.children?.forEach(visit);
  }
  visit(tree);
  // Some skills are split across a summary and a linked local guide.
  // Keep the summary's own headings first. Only use the guide for the
  // explicit continuation links, never for a generic missing anchor.
  if (guideLinked && used.has('continue-the-workflow')) {
    for (const jump of jumps) {
      if (!used.has(jump.url.slice(1)) && ['#version', '#verify', '#install', '#snot-interface-table'].includes(jump.url)) {
        jump.url = guide + jump.url;
      }
    }
  }
  return outline;
}

export function remarkHeadings() {
  return (tree) => { assignHeadings(tree); };
}
