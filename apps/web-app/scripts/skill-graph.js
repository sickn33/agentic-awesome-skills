import { relatedTopics, curatedSkills } from '../src/utils/topicLinks.js';

// A graph of public pages. Keep algorithmic links separate from membership.
// No source text, private searches or inferred dependencies are exported.
export function skillGraph({ skills, pages, bundles, comparisons, siteBaseUrl }) {
  const base = siteBaseUrl.replace(/\/+$/, '');
  const skillUrl = id => base + '/skill/' + encodeURIComponent(id) + '/';
  const topicUrl = page => base + '/topics/' + encodeURIComponent(page.slug) + '/';
  const byId = new Map(skills.map(skill => [skill.id, skill]));
  const ref = skill => ({ '@id': skillUrl(skill.id) });
  const nodes = skills.map(skill => ({
    '@type': 'WebPage', '@id': skillUrl(skill.id), name: skill.name || skill.id,
    identifier: skill.id,
    relatedLink: comparisons.get(skill.id).map(ref),
    significantLink: relatedTopics(pages, skill).map(page => ({ '@id': topicUrl(page) })),
  }));
  for (const page of pages) {
    nodes.push({
      '@type': 'CollectionPage', '@id': topicUrl(page), name: page.h1,
      mentions: curatedSkills(page, skills, byId).map(ref),
    });
  }
  for (const bundle of bundles) {
    nodes.push({
      '@type': 'CollectionPage', '@id': base + '/plugins/?pack=' + encodeURIComponent(bundle.id),
      name: bundle.name, hasPart: bundle.skills.filter(item => byId.has(item.id)).map(ref),
    });
  }
  return { '@context': 'https://schema.org', '@graph': nodes };
}
