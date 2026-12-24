import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { skillSourcePath } from '../src/utils/releaseLinks.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

// A selected parent keeps its own support files. A nested skill has its
// own selection boundary, just as it does in the repository installer.
function nestedSkills(roots) {
  const children = {};
  for (const dir of roots) {
    let parent = path.posix.dirname(dir);
    while (parent.startsWith('skills/')) {
      if (roots.has(parent)) {
        (children[parent] ??= []).push(dir);
        break;
      }
      parent = path.posix.dirname(parent);
    }
  }
  return children;
}

function nestedSources(current, released = current) {
  const nested = nestedSkills(current);
  const releaseNested = current === released ? nested : nestedSkills(released);
  return Object.keys(nested).length || Object.keys(releaseNested).length ? { nested, releaseNested } : {};
}

// The web build can regenerate its index between releases. Keep the tag for
// unchanged trees. A file added to an existing bundle also needs a source
// link that matches the actual build, even if its ID was already released.
export function webSkillSources(skills, version, cwd = root) {
  // A source archive has no commit to verify. Keep the release default
  // and avoid resolving an unrelated enclosing checkout.
  const none = { commit: '', updated: [], pending: [] };
  if (!existsSync(path.join(cwd, '.git'))) return { ...none, ...nestedSources(new Set(skills.map(skill => skill.path))) };
  function git(...args) {
    return execFileSync('git', args, {
      cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  }
  const commit = git('rev-parse', 'HEAD');
  const tag = 'v' + version;
  // A shallow checkout can lack tags. The tracked release index predates
  // the ephemeral index step and can also be read from HEAD.
  const ref = git('tag', '--list', tag) === tag ? 'refs/tags/' + tag : commit;
  const released = new Set(JSON.parse(git('show', ref + ':skills_index.json')).map(skill => skill.path));
  const files = new Set(git('ls-tree', '-r', '--name-only', commit, '--', 'skills').split('\n'));
  const roots = new Set(skills.map(skill => skill.path).filter(dir => files.has(skillSourcePath(dir))));
  const pending = [...roots].filter(dir => !released.has(dir));
  const updated = new Set(pending);
  if (ref !== commit) {
    for (const file of git('diff', '--name-only', ref, commit, '--', 'skills').split('\n')) {
      // Assign support files to the nearest enclosing skill, including nested bundles.
      let dir = path.posix.dirname(file);
      while (dir.startsWith('skills/') && !roots.has(dir)) dir = path.posix.dirname(dir);
      if (roots.has(dir)) updated.add(dir);
    }
  }
  // Pin installation to the tagged commit when the build can verify it.
  // A documentation build's HEAD may already be ahead of that release.
  return { commit, updated: [...updated], pending, ...nestedSources(roots, released),
    ...(ref !== commit && { releaseCommit: git('rev-parse', '--verify', ref + '^{commit}') }) };
}
