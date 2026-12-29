// Shared by the static HTML renderer and React. Never use source URLs,
// directory names or boilerplate in a guide as evidence of relevance.
function matchScore(page, skill) {
  if (!page.editorialOnlyOutbound && page.featuredSkillIds?.includes(skill.id)) return 3;
  const text = (' ' + [skill.id, skill.name, skill.description].join(' ').toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ');
  if (page.matchTerms?.some(term => text.includes(' ' + term + ' '))) return 2;
  return page.matchCategories?.includes(skill.category) ? 1 : 0;
}

export function relatedTopics(pages, skill, limit = 3) {
  return pages.map(page => ({ page, score: matchScore(page, skill) }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(0, limit)).map(item => item.page);
}

export function curatedSkills(page, skills, byId, limit = 12) {
  const picks = (page.featuredSkillIds || []).map(id => byId.get(id)).filter(Boolean);
  if (page.editorialOnlyOutbound) return picks.slice(0, Math.max(0, limit));
  const rest = skills.map(skill => ({ skill, score: matchScore(page, skill) }))
    .filter(item => item.score > 0 && item.score < 3)
    .sort((a, b) => b.score - a.score || a.skill.id.localeCompare(b.skill.id, 'en'))
    .map(item => item.skill);
  return [...picks, ...rest].slice(0, Math.max(0, limit));
}

export function siblingTopics(pages, page) {
  return pages.filter(other => page.relatedSlugs?.includes(other.slug) && other.slug !== page.slug);
}

export function packLinks(bundles, ids) {
  return bundles.filter(bundle => ids.includes(bundle.id))
    .map(bundle => ({ label: bundle.name, to: '/plugins/?pack=' + encodeURIComponent(bundle.id) }));
}

export function skillLinks(bundles, skill) {
  const packs = bundles.filter(bundle => bundle.skills.some(entry => entry.id === skill.id));
  const links = packLinks(packs, packs.map(pack => pack.id));
  if (/\bcursor (?:agent|ide|editor|rules|skills)\b/i.test(skill.description)) {
    links.push({ label: 'Compare Cursor skills on GitHub', to: '/docs/best-cursor-skills-github/' });
  }
  const guide = {
    marketing: ['Marketing skills', 'marketing-skills'],
    security: ['Security skills', 'security-skills'],
    'application-security': ['Security skills', 'security-skills'],
    'ai-agents': ['AI agent skills', 'ai-agent-skills'],
  }[skill.category];
  if (guide) links.push({ label: guide[0], to: '/docs/' + guide[1] + '/' });
  return links;
}

// Alphabetical navigation is separate from editorial recommendations.
// Build once per catalog, and never cross a category boundary.
export function categoryNeighbors(skills) {
  const groups = new Map();
  for (const { id, category } of skills) {
    if (!category) continue;
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(id);
  }
  const neighbors = new Map();
  for (const ids of groups.values()) {
    ids.sort();
    ids.forEach((id, i) => neighbors.set(id, [ids[i - 1], ids[i + 1]].filter(Boolean)));
  }
  return neighbors;
}
