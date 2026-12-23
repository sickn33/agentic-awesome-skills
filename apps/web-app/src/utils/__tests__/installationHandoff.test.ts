// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { buildInstallationPreview, repositoryCommands } from '../installationHandoff';

describe('repository commands', () => {
  const nested = { id: '2d-games', path: 'skills/game-development/2d-games' };
  const commit = 'a'.repeat(40);
  it('excludes separate child skills and rejects out-of-scope or unsafe patterns', () => {
    const parent = { id: 'game-development', path: 'skills/game-development' };
    const build = (child: string) => repositoryCommands(parent, '23.1.0', commit, false, [child]);
    const result = build(nested.path)!;
    expect(result.fetch).toContain("--no-cone /skills/game-development/ '!/skills/game-development/2d-games/' &&");
    expect(result.preview).toBeUndefined();
    expect(result.install).toBeUndefined();
    expect(result.localInstall).toContain('--from-local');
    for (const path of ['skills/other/demo', parent.path, parent.path + "/x'&echo", parent.path + '/a/../b', parent.path + '/*']) {
      expect(build(path)).toBeUndefined();
    }
  });

  it('pins real nested paths and stages a complete folder without overwriting an existing checkout', () => {
    const result = repositoryCommands(nested, '23.1.0', commit)!;
    expect(result.source).toBe(`https://github.com/sickn33/agentic-awesome-skills/tree/${commit}/${nested.path}`);
    expect(result.preview).toBe(`gh skill preview sickn33/agentic-awesome-skills ${nested.path}/SKILL.md@${commit}`);
    expect(result.install).toBe(`gh skill install sickn33/agentic-awesome-skills ${nested.path}/SKILL.md --agent codex --scope project --pin ${commit}`);
    expect(result.fetch).toContain('--branch v23.1.0');
    expect(result.fetch).toContain(`&& git -C .aas-review-2d-games sparse-checkout set --no-cone /${nested.path}/`);
    expect(result.fetch).toMatch(new RegExp(`&& git -C .aas-review-2d-games checkout --detach ${commit}$`));
    expect(result.localInstall).toBe(`gh skill install ./.aas-review-2d-games/${nested.path} 2d-games --from-local --agent codex --scope project`);
    expect(repositoryCommands(nested, '23.1.0')!.preview).toMatch(/@v23\.1\.0$/);
    const updated = repositoryCommands(nested, '23.1.0', commit, true)!.fetch;
    expect(updated).toContain('fetch --depth 1 origin ' + commit);
    expect(updated).toContain('checkout --detach ' + commit);
    expect(updated).not.toMatch(/--revision|--branch/);
  });
  it('never puts a path, ID or revision supplied by an untrusted source into a command', () => {
    for (const path of ['skills/../2d-games', 'skills/wrong-id', 'skills/xx;whoami/2d-games',
      'skills/2d-games\n', 'https://test/2d-games', 'skills/-bad/2d-games', 'skills/a%2fb/2d-games']) {
      expect(repositoryCommands({ ...nested, path }, '23.1.0')).toBeUndefined();
    }
    expect(repositoryCommands({ ...nested, id: '-x' }, '23.1.0')).toBeUndefined();
    expect(repositoryCommands(nested, '23.1.0;echo')).toBeUndefined();
    expect(repositoryCommands(nested, '23.1.0', 'main')).toBeUndefined();
    expect(repositoryCommands(nested, '23.1.0', undefined, true)).toBeUndefined();
  });
});

describe('installation preview text', () => {
  it('pins selection and release and always previews', () => {
    const result = buildInstallationPreview(['react', 'game-development/2d-games'], '16.8.0', '.agents/skills', 'posix');
    expect(result).toContain('./.aas-source/tools/bin/install.js');
    expect(result).toContain('--tag v16.8.0');
    expect(result).toContain("--skills 'react,game-development/2d-games'");
    expect(result).toMatch(/--dry-run$/);
  });
  it('quotes paths for each terminal without evaluating shell text', () => {
    const path = "/tmp/Nicco's $(touch nope) `oops`";
    expect(buildInstallationPreview(['react'], '16.8.0', path, 'posix')).toContain("--path '/tmp/Nicco'\\''s $(touch nope) `oops`'");
    expect(() => buildInstallationPreview(['react'], '16.8.0', path, 'powershell')).toThrow();
    expect(buildInstallationPreview(['react'], '16.8.0', "C:\\Users\\Nicco's Skills", 'powershell')).toContain("--path 'C:\\Users\\Nicco''s Skills'");
  });
  it('rejects substituted packages, unsafe inputs and ambiguous versions', () => {
    for (const version of ['latest', '16.8.0;echo', 'v16.8.0']) expect(() => buildInstallationPreview(['react'], version, '.agents/skills', 'posix')).toThrow();
    for (const ids of [[], ['../x'], ['x','x'], ['x;echo']]) expect(() => buildInstallationPreview(ids, '16.8.0', '.agents/skills', 'posix')).toThrow();
    for (const path of ['', '~/.codex/skills', '/tmp/a\nb']) expect(() => buildInstallationPreview(['react'], '16.8.0', path, 'posix')).toThrow();
    expect(() => buildInstallationPreview(['react'], '16.8.0', '.agents/skills', 'posix', 'other-package')).toThrow();
  });
});
