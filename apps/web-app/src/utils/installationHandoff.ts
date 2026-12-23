import { skillSourcePath } from './releaseLinks.js';

export type CommandShell = 'posix' | 'powershell';
const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const ID = /^[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*$/;

/** Source location and commands only. Neither route parameters nor guide text supply shell arguments. */
export function repositoryCommands(skill: { id: string; path: string }, version: string, commit?: string, unreleased = false, nested: string[] = []) {
  const file = skillSourcePath(skill.path);
  if (!/^skills\/(?:[a-z0-9][a-z0-9_-]*\/)+SKILL\.md$/.test(file) ||
      file.split('/').at(-2) !== skill.id || !VERSION.test(version) ||
      (commit !== undefined && !/^[a-f0-9]{40}$/.test(commit)) || (unreleased && !commit)) return;
  const repo = 'sickn33/agentic-awesome-skills';
  const tag = 'v' + version;
  const pin = commit ?? tag;
  const folder = file.slice(0, -'/SKILL.md'.length);
  if (nested.some(child => !child.startsWith(folder + '/') || !/^skills\/[a-z0-9][a-z0-9_-]*(?:\/[a-z0-9][a-z0-9_-]*)+$/.test(child))) return;
  const exclusions = nested.map(child => " '!/" + child + "/'").join('');
  const checkout = '.aas-review-' + skill.id;
  const branch = unreleased ? '' : `--branch ${tag} `;
  // Avoid requiring support for "git clone --revision" on older installations.
  const fetchCommit = unreleased ? ` && git -C ${checkout} fetch --depth 1 origin ${pin}` : '';
  return {
    pin,
    folder,
    source: `https://github.com/${repo}/tree/${pin}/${folder}`,
    // The remote CLI can install the entire subtree. Offer only the
    // reviewed sparse folder when this skill contains separate skills.
    preview: nested.length ? undefined : `gh skill preview ${repo} ${file}@${pin}`,
    install: nested.length ? undefined : `gh skill install ${repo} ${file} --agent codex --scope project --pin ${pin}`,
    // Contents API directory listings can omit an existing skill in a large collection.
    // Set the sparse path before checkout so Git batches missing blobs, even for large kits.
    fetch: `git clone --filter=blob:none --depth 1 --no-checkout ${branch}https://github.com/${repo}.git ${checkout}${fetchCommit} && git -C ${checkout} sparse-checkout set --no-cone /${folder}/${exclusions} && git -C ${checkout} checkout --detach ${commit ?? 'HEAD'}`,
    localFolder: `./${checkout}/${folder}`,
    localInstall: `gh skill install ./${checkout}/${folder} ${skill.id} --from-local --agent codex --scope project`,
  };
}

/** Prepare text only. Never executes, downloads, or treats a Core plan as installer state. */
export function buildInstallationPreview(ids: string[], version: string, destination: string, shell: CommandShell, packageName?: string): string {
  const expectedPackage = Number(version.split('.', 1)[0]) >= 22 ? 'aas_core' : 'agentic-awesome-skills';
  if (!VERSION.test(version) || (packageName !== undefined && packageName !== expectedPackage)) throw new Error('An exact AAS release version is required.');
  if (!ids.length || ids.length > 128 || ids.some((id) => !ID.test(id) || id.length > 200 || id.split('/').some((part) => part === '.' || part === '..')) || new Set(ids).size !== ids.length) throw new Error('Choose between 1 and 128 distinct skill IDs.');
  if (!destination.trim() || destination.length > 1000 || /^[~-]/.test(destination) || Array.from(destination).some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) throw new Error('Enter a skill directory using a full path or a project-relative path; expand ~ yourself.');
  if (shell === 'powershell' && /["&|<>^%!`$()]/.test(destination)) throw new Error('Use a directory without PowerShell metacharacters.');
  const quote = (value: string) => shell === 'powershell' ? `'${value.split("'").join( "''")}'` : `'${value.split("'").join( "'\\''")}'`;
  return `node ${quote("./.aas-source/tools/bin/install.js")} --tag v${version} --path ${quote(destination)} --skills ${quote(ids.join(','))} --dry-run`;
}
