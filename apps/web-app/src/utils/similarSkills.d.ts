import type { Skill } from '../types';

export function buildSimilarSkills(skills: readonly Skill[]): (id: string, linked?: ReadonlySet<string>) => Skill[];
export function writingAlternative(id: string, catalog: Pick<ReadonlySet<string>, 'has'>): { id: string; label: string } | undefined;
