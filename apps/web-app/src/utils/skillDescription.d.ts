export function buildSkillDescription(skill: { description?: string; name?: string; id?: string }): string;
export function exampleForSkill(id: string): { label: string; path: string } | undefined;
export function skillPageSchema(skill: import('../types').Skill, url: string): Record<string, unknown>;
