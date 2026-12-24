import { version } from '../../../../package.json';

import { releaseFileUrl as resolveReleaseFileUrl, skillSourcePath } from './releaseLinks.js';
export const catalogVersion = version;
export const releaseCommit = __AAS_WEB_SKILLS__.releaseCommit;
export { skillSourcePath };

const { commit, updated, pending } = __AAS_WEB_SKILLS__;
const webFiles = new Set(updated.map(skillSourcePath));
const webOnly = new Set(pending.map(skillSourcePath));

export function nestedSkillPaths(path: string, useWebCommit: boolean): string[] {
  const children = useWebCommit ? __AAS_WEB_SKILLS__.nested : __AAS_WEB_SKILLS__.releaseNested;
  return children?.[skillSourcePath(path).replace(/\/SKILL\.md$/, '')] ?? [];
}

export function isWebOnly(path: string): boolean {
  return webOnly.has(skillSourcePath(path));
}

export function releaseFileUrl(path: string, from = '', image = false): string {
  return resolveReleaseFileUrl(path, from, image, webFiles.has(from) ? commit : version);
}

export function webSkillCommit(path: string): string | undefined {
  return webFiles.has(skillSourcePath(path)) ? commit : undefined;
}

export function skillBundleUrl(path: string): string {
  const source = skillSourcePath(path);
  return source ? resolveReleaseFileUrl(source, '', false, webSkillCommit(path) ?? version).replace('/blob/', '/tree/').replace(/\/SKILL\.md$/, '') : '';
}
