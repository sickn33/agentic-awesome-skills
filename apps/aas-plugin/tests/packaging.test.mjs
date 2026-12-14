import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { copySupportFiles, writeArchive } from '../scripts/package.mjs';

function fixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'aas packaging '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, 'skills/example');
  mkdirSync(dir, { recursive: true });
  const bytes = Buffer.from([0, 255, 13, 10]);
  const file = { type: 'file', path: 'run', size: bytes.length, sha256: 'sha256-' + createHash('sha256').update(bytes).digest('hex') };
  const skill = { untrustedContentPath: 'skills/example/SKILL.md', untrustedFiles: [file] };
  const core = path.join(root, 'core');
  mkdirSync(core);
  return { root, dir, core, bytes, file, skill, copy: () => copySupportFiles(root, core, [skill]) };
}

test('verified binary bytes, permissions and sorted ZIP entries are reproducible', async (t) => {
  const { root, dir, core, bytes, file, skill, copy } = fixture(t);
  mkdirSync(path.join(dir, 'a'));
  writeFileSync(path.join(dir, 'run'), bytes);
  chmodSync(path.join(dir, 'run'), 0o755);
  writeFileSync(path.join(dir, 'a/data'), bytes);
  skill.untrustedFiles.push({ ...file, path: 'a/data' });
  const assets = await copy();
  assert.deepEqual(assets[0], { path: 'core/skills/example/run', size: bytes.length, sha256: file.sha256 });
  const first = path.join(root, 'first.zip');
  const second = path.join(root, 'second.zip');
  writeArchive(core, first);
  writeArchive(core, second);
  assert.deepEqual(readFileSync(first), readFileSync(second));
  execFileSync('python3', ['-c', `import sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    assert z.namelist() == ['skills/example/a/data', 'skills/example/run']
    assert all(z.read(name) == bytes.fromhex(sys.argv[2]) for name in z.namelist())
    assert (z.getinfo('skills/example/run').external_attr >> 16) & 0o777 == 0o755
`, first, bytes.toString('hex')]);
});

test('rejects same-size digest mismatch', async (t) => {
  const { dir, bytes, copy } = fixture(t);
  writeFileSync(path.join(dir, 'run'), Buffer.alloc(bytes.length));
  await assert.rejects(copy(), /integrity mismatch/);
});

test('rejects traversal in both catalog paths', async (t) => {
  const { file, skill, copy } = fixture(t);
  file.path = '../run';
  await assert.rejects(copy(), { code: 'AAS_SKILL_FILE_PATH_INVALID' });
  file.path = 'run';
  skill.untrustedContentPath = 'skills/../outside/SKILL.md';
  await assert.rejects(copy(), { code: 'AAS_SKILL_FILE_PATH_INVALID' });
});

test('rejects linked files and directories during copy and archiving', async (t) => {
  const { root, dir, file, bytes, copy } = fixture(t);
  writeFileSync(path.join(root, 'run'), bytes);
  symlinkSync(path.join(root, 'run'), path.join(dir, 'run'));
  await assert.rejects(copy(), /Unsafe catalog support file/);
  assert.throws(() => writeArchive(dir, path.join(root, 'bad.zip')), /symlink in plugin/);
  const nested = fixture(t);
  symlinkSync(root, path.join(nested.dir, 'linked'), 'dir');
  nested.file.path = 'linked/' + file.path;
  await assert.rejects(nested.copy(), /Unsafe support directory/);
  assert.throws(() => writeArchive(nested.dir, path.join(root, 'bad-dir.zip')), /symlink in plugin/);
});
