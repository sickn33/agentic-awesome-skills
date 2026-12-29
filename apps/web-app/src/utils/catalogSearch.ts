import { t } from '../i18n/site';
import searchText from 'aas-search-text';
import type { CategoryStats, Skill } from '../types';
import { technologyLabel } from './catalogCategories';

const { normalizeSearchText, normalizeToken, tokenize } = searchText;
export const categoryFacet = searchText.normalizeCategory;
export const MAX_QUERY_LENGTH = 256;
export const MAX_REQUIRED_LENGTH = 1024;

export function categoryCounts(skills: readonly Skill[]): CategoryStats {
  const counts: CategoryStats = Object.create(null);
  for (const skill of skills) {
    const category = categoryFacet(skill.category);
    counts[category] = (counts[category] || 0) + 1;
  }
  return counts;
}

type CatalogFilters = {
  risk: string;
  source: string;
  shortlist: ReadonlySet<string> | null;
  technologies?: readonly string[];
};

/** Leave category out so each option predicts the size of that result set. */
export function filterCatalogScope(skills: readonly Skill[], { risk, source, shortlist, technologies = [] }: CatalogFilters) {
  if (risk === 'all' && source === 'all' && !shortlist && !technologies.length) return skills;
  return skills.filter((skill) => (
    (risk === 'all' || (skill.risk || 'unknown') === risk)
    && (source === 'all' || (skill.source_type || 'community') === source)
    && (!shortlist || shortlist.has(skill.id))
    && technologies.every((id) => skill.technologies?.includes(id))
  ));
}

export type SearchMode = 'all' | 'any' | 'fuzzy';
export function searchMode(value: string | null): SearchMode {
  return value === 'any' || value === 'fuzzy' ? value : 'all';
}

function fields(skill: Skill): string[] {
  return [skill.id, skill.name, skill.description, skill.category, ...(skill.former_category ? [skill.former_category] : []),
    ...(skill.tags || []),
    ...(skill.technologies || []).flatMap((id) => [id, technologyLabel(id)])];
}

function terms(value: string): string[] {
  return [...new Set(normalizeSearchText(value).trim().split(/\s+/u).map(normalizeToken).filter(Boolean))];
}

function fuzzyMatch(needle: string, haystack: string): boolean {
  let cursor = 0;
  for (const character of needle) {
    const found = haystack.indexOf(character, cursor);
    if (found === -1) return false;
    cursor = found + character.length;
  }
  return true;
}

type SearchResult = {
  skills: readonly Skill[];
  explanation: (skill: Skill) => string;
};

/**
 * Own the index for exactly one catalog snapshot. Browsing without text needs
 * no index, and a refresh with the same IDs can still change every description.
 */
export function createCatalogSearch(skills: readonly Skill[]) {
  const missing = new Set<Skill>();
  const fuzzyFields = new Map<Skill, string[]>();
  let postings: Map<string, Set<Skill>> | undefined;

  function lookup(term: string) {
    if (!postings) {
      postings = new Map();
      for (const skill of skills) {
        for (const word of tokenize(fields(skill))) {
          const matches = postings.get(word);
          if (matches) matches.add(skill);
          else postings.set(word, new Set([skill]));
        }
      }
    }
    return postings.get(term) ?? missing;
  }

  function foldedFields(skill: Skill) {
    let folded = fuzzyFields.get(skill);
    if (!folded) {
      folded = fields(skill).map((field) => normalizeSearchText(field).toLowerCase());
      fuzzyFields.set(skill, folded);
    }
    return folded;
  }

  return (query: string, mode: SearchMode, required = ''): SearchResult => {
    // Shared URLs can bypass the inputs' maxLength. Never silently drop
    // required terms or run an unbounded fuzzy match on a pasted URL.
    if (query.length > MAX_QUERY_LENGTH || required.length > MAX_REQUIRED_LENGTH) {
      return { skills: [], explanation: () => '' };
    }
    if (!query.trim() && !required.trim()) return { skills, explanation: () => '' };
    const requiredTerms = terms(required);
    const fuzzy = mode === 'fuzzy';
    const queryTerms = fuzzy
      ? normalizeSearchText(query).trim().toLowerCase().split(/\s+/u).filter(Boolean)
      : terms(query);
    if ((required.trim() && !requiredTerms.length) || (query.trim() && !queryTerms.length)) {
      return { skills: [], explanation: () => '' };
    }

    const mandatory = requiredTerms.map(lookup);
    const literal = fuzzy ? [] : queryTerms.map(lookup);
    if (mode === 'all') mandatory.push(...literal);
    // Posting sets iterate in catalog order. Start with the narrowest required
    // set and keep that order even when the caller supplied terms in reverse.
    const smallest = mandatory.sort((a, b) => a.size - b.size)[0];
    const candidates = smallest ? [...smallest] : skills;
    const matches = candidates.filter((skill) => {
      if (!mandatory.every((set) => set.has(skill))) return false;
      if (mode === 'any' && literal.length) return literal.some((set) => set.has(skill));
      if (fuzzy && queryTerms.length) {
        const values = foldedFields(skill);
        return queryTerms.every((term) => values.some((field) => fuzzyMatch(term, field)));
      }
      return true;
    });

    // The grid needs explanations only for visible results.
    function explanation(skill: Skill): string {
      const matched = mode === 'any' ? queryTerms.filter((_, i) => literal[i].has(skill)) : queryTerms;
      return [matched.length ? `${t(fuzzy ? 'Approximate match' : 'Matched terms')}: ${matched.join(', ')}` : '',
        requiredTerms.length ? `${t('Required')}: ${requiredTerms.join(', ')}` : ''].filter(Boolean).join(' · ');
    }
    return { skills: matches, explanation };
  };
}

export function matchCatalogSkill(skill: Skill, query: string, mode: SearchMode, required = '') {
  const result = createCatalogSearch([skill])(query, mode, required);
  const matches = result.skills.length > 0;
  return { matches, explanation: matches ? result.explanation(skill) : '' };
}
