// These labels describe the page in search results. Keep shorter navigation
// labels and headings independent from them.
export function catalogMetadata(count) {
  const size = count > 0 ? count.toLocaleString('en-US') + '+ ' : '';
  return {
    title: 'AI Agent Skill Catalog for Claude Code, Codex & Cursor | AAS',
    description: `Search ${size}reusable agent skills by task. Compare instructions, inspect requirements and sources, and copy skill IDs for your agent.`,
  };
}

export function guideTitle(doc) {
  if (!doc) return 'AI Agent Setup Guides | Agentic Awesome Skills';
  if (doc.slug === 'aas-core') return 'AAS Core Setup Guide | Local MCP Server and CLI';
  return `${doc.title} | Agentic Awesome Skills`;
}

export function informationMetadata(page) {
  const title = page.path === '/aas-core/'
    ? 'AAS Core | Find and Compare Skills with Your AI Agent'
    : `${page.title} | Agentic Awesome Skills`;
  return { title, description: page.description, canonicalPath: page.path };
}
