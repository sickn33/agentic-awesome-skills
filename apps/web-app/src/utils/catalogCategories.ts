import { t } from '../i18n/site';
import definitions from '../../../../data/skill-categories.json';

const categoriesById = new Map(definitions.groups.flatMap((group) => group.categories.map((row) => [row.id, row] as const)));
const technologies = new Map<string, string>(Object.entries(definitions.technologies));
const aliasIds = new Map<string, string>(Object.entries(definitions.technologyAliases ?? {}));
const aliases = new Map<string, string[]>();
for (const [name, id] of aliasIds) {
  aliases.set(id, [...(aliases.get(id) ?? []), name]);
}

function fallbackLabel(id: string) {
  return id.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function categoryLabel(id: string): string {
  return t(id === 'all' ? 'All categories' : categoriesById.get(id)?.label ?? fallbackLabel(id));
}

export function categoryScope(id: string): string | undefined {
  return categoriesById.get(id)?.scope;
}

export function technologyLabel(id: string): string {
  return technologies.get(id) ?? fallbackLabel(id);
}

export function technologyNames(id: string): string[] {
  return [technologyLabel(id), id, ...(aliases.get(id) ?? [])];
}

export function technologyId(value: string): string {
  const key = value.trim().toLowerCase();
  return aliasIds.get(key) ?? key;
}

export function categoryGroups(categories: string[]): { name: string; categories: string[] }[] {
  const available = new Set(categories);
  available.delete('all');
  const groups = definitions.groups.map((group) => ({
    name: group.name,
    categories: group.categories.map(({ id }) => id).filter((id) => available.delete(id)),
  })).filter((group) => group.categories.length);
  if (available.size) groups.push({ name: 'More categories', categories: [...available] });
  return groups;
}
