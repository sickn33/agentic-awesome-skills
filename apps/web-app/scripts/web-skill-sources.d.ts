export type WebSkillSources = {
  commit: string;
  updated: string[];
  pending: string[];
  releaseCommit?: string;
  nested?: Record<string, string[]>;
  releaseNested?: Record<string, string[]>;
};
export function webSkillSources(skills: { path: string }[], version: string, cwd?: string): WebSkillSources;
