export type WebSkillSources = { commit: string; updated: string[]; pending: string[] };
export function webSkillSources(skills: { path: string }[], version: string, cwd?: string): WebSkillSources;
