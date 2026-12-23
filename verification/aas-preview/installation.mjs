import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// Exercise the installed candidate's real CLI and copier before publication.
// Only the external Git source is a fixture.
export function verifyInstallation(options) {
  const primary = verifyInstallationWithShell(options);
  primary.offlineRuntime = verifyOfflineRuntime(options);
  if (process.platform === 'win32') {
    primary.windowsPowerShell51 = verifyInstallationWithShell({ ...options, windowsShell: 'powershell.exe' });
  }
  return primary;
}

function verifyOfflineRuntime({ packageRoot, workRoot, manifest }) {
  const root = path.join(workRoot, 'offline-runtime');
  const source = path.join(root, 'checkout');
  fs.mkdirSync(root, { mode: 0o700 });
  // Use the candidate's actual runtime and catalog with the selected skill
  // trees so this probe does not re-promote the entire packed skill library.
  for (const relative of [
    'package.json', 'tools/bin/aas-mcp.js', 'tools/lib/aas-v1', 'data/aas-v1',
    'data/catalog.json', 'data/plugin-compatibility.json', 'skills_index.json', 'schemas/aas-v1', 'node_modules',
    ...manifest.skills.map(({ id }) => `skills/${id}`),
  ]) {
    const destination = path.join(source, relative);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.cpSync(path.join(packageRoot, relative), destination, { recursive: true });
  }
  const config = path.join(root, '.mcp.json');
  const cache = path.join(root, 'cache');
  const backups = path.join(root, 'backups');
  const manifestPath = path.join(root, 'manifest.json');
  const planPath = path.join(root, 'plan.json');
  const blocker = path.join(root, 'block-network.cjs');
  fs.writeFileSync(config, '{"mcpServers":{}}\n', { mode: 0o600 });
  if (process.platform === 'win32') {
    // Hosted runners can create these paths with the Administrators group as owner.
    const require = createRequire(import.meta.url);
    const { hardenWindowsPrivatePath } = require(path.join(packageRoot, 'tools/lib/aas-v1/adapters/safety.js'));
    hardenWindowsPrivatePath(root, true);
    hardenWindowsPrivatePath(config);
  }
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  fs.writeFileSync(blocker, 'require("node:net").Socket.prototype.connect = global.fetch = () => { throw new Error("offline runtime verification"); };\n');
  const env = { ...process.env };
  delete env.NODE_PATH;
  const node = (args, input) => spawnSync(process.execPath, ['--require', blocker, ...args], {
    cwd: root, env, input, encoding: 'utf8', timeout: 240000, windowsHide: true,
  });
  const cli = (...args) => {
    const result = node([path.join(packageRoot, 'tools/bin/aas.js'), ...args]);
    assert.equal(result.status, 0, result.stderr || result.error?.message);
    return JSON.parse(result.stdout);
  };
  const configure = ['mcp', 'configure', '--host', 'claude', '--scope', 'project', '--config', config,
    '--cache-root', cache, '--backup-dir', backups, '--source-root', source];
  const preview = cli(...configure);
  assert.equal(preview.status, 'approvalRequired');
  assert.equal(fs.existsSync(cache), false);
  assert.equal(fs.existsSync(backups), false);
  // The packed Windows harness covers verified-runtime reads. Full durable
  // promotion needs a native directory flush for every staged directory.
  if (process.platform === 'win32') return { previewed: true };
  const approved = cli(...configure, '--approve', preview.approvalDigest);
  assert.equal(approved.status, 'configured');
  assert.equal(approved.config.backupCreated, true);
  assert.deepEqual(approved.runtime, preview.runtime);
  assert.equal(cli('stack', 'validate', '--manifest', manifestPath).ok, true);
  assert.equal(cli('stack', 'plan', '--manifest', manifestPath, '--target', 'codex:project',
    '--target-root', root, '--cache-root', cache, '--out', planPath).ok, true);
  assert.deepEqual(JSON.parse(fs.readFileSync(planPath)).payload.runtime, approved.runtime);
  const server = JSON.parse(fs.readFileSync(config)).mcpServers.aas;
  const initialization = node(server.args, JSON.stringify({
    jsonrpc: '2.0', id: 1, method: 'initialize',
    params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'offline-runtime-check', version: '1' } },
  }) + '\n');
  assert.equal(initialization.status, 0, initialization.stderr || initialization.error?.message);
  const response = JSON.parse(initialization.stdout.trim());
  assert.equal(response.id, 1);
  assert.ok(response.result?.serverInfo?.name, initialization.stdout);
  return { previewed: true, configured: true, backupCreated: true, stackValidated: true, stackPlanned: true, mcpInitialized: true };
}

function verifyInstallationWithShell({ packageRoot, workRoot, manifest, snapshotTree, windowsShell = 'pwsh' }) {
  const windows = process.platform === 'win32';
  const root = path.join(workRoot, windows && windowsShell === 'powershell.exe' ? 'installation-powershell51' : 'installation-roundtrip');
  let shellVersion;
  if (windows) {
    const version = spawnSync(windowsShell, ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.ToString()'], { encoding: 'utf8', timeout: 60000 });
    assert.equal(version.status, 0, version.stderr);
    shellVersion = version.stdout.trim();
    assert.match(shellVersion, windowsShell === 'powershell.exe' ? /^5\.1\./ : /^7\./);
  }
  const bin = path.join(root, 'bin');
  const target = path.join(root, "Nicco's skills");
  const manifestPath = path.join(root, 'manifest.json');
  fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  const ids = manifest.skills.map(({ id }) => id);
  const packageHead = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8')).gitHead;
  let head = packageHead || '1234567890123456789012345678901234567890';
  // Windows uses real Git against a disposable local release. This avoids
  // pretending a POSIX executable shim proves Windows process behavior.
  const source = path.join(root, 'release-source');
  if (windows) {
    fs.mkdirSync(source);
    const git = (args) => {
      const result = spawnSync('git', ['-C', source, ...args], { encoding: 'utf8', timeout: 60000 });
      assert.equal(result.status, 0, result.stderr);
      return result.stdout.trim();
    };
    git(['init', '--initial-branch=main']);
    git(['config', 'core.autocrlf', 'false']);
    git(['config', 'user.name', 'AAS test fixture']);
    git(['config', 'user.email', 'fixture@example.invalid']);
    for (const id of ids) fs.cpSync(path.join(packageRoot, 'skills', id), path.join(source, 'skills', id), { recursive: true });
    git(['add', 'skills']);
    git(['commit', '-m', 'Local candidate release fixture']);
    git(['tag', 'v' + manifest.catalog.version]);
    head = git(['rev-parse', 'HEAD']);
  }
  const env = { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH || ''}`,
    AAS_FIXTURE_PACKAGE: packageRoot, AAS_FIXTURE_IDS: JSON.stringify(ids),
    AAS_FIXTURE_HEAD: head };
  if (windows) {
    for (const key of Object.keys(env)) if (key !== 'PATH' && key.toUpperCase() === 'PATH') delete env[key];
    env.GIT_CONFIG_COUNT = '2';
    env.GIT_CONFIG_KEY_0 = `url.${pathToFileURL(source).href}.insteadOf`;
    env.GIT_CONFIG_VALUE_0 = 'https://github.com/sickn33/agentic-awesome-skills.git';
    env.GIT_CONFIG_KEY_1 = 'core.autocrlf';
    env.GIT_CONFIG_VALUE_1 = 'false';
  }
  if (!windows) fs.writeFileSync(path.join(bin, 'git'), `#!${process.execPath}

const fs = require('node:fs');
const path = require('node:path');
const args = process.argv.slice(2);
if (args[0] === 'clone') {
  const target = args.at(-1);
  for (const id of JSON.parse(process.env.AAS_FIXTURE_IDS)) {
    fs.cpSync(path.join(process.env.AAS_FIXTURE_PACKAGE, 'skills', id), path.join(target, 'skills', id), { recursive: true });
  }
} else if (args[2] === 'rev-parse' && args[3] === 'HEAD') {
  process.stdout.write(process.env.AAS_FIXTURE_CLONED_HEAD || process.env.AAS_FIXTURE_HEAD);
} else if (!(args[2] === 'sparse-checkout' && args[3] === 'set')) process.exit(1);
`, { mode: 0o700 });
  const cli = (args) => spawnSync(process.execPath, [path.join(packageRoot, 'tools/bin/aas.js'), ...args], { cwd: root, env, encoding: 'utf8', timeout: 60000 });
  const preview = () => {
    const result = cli(['stack', 'install-preview', '--manifest', manifestPath, '--destination', target, '--shell', windows ? 'powershell' : 'posix']);
    assert.equal(result.status, 0, result.stderr);
    const parsed = JSON.parse(result.stdout);
    if (packageHead) {
      assert.ok(parsed.preview.args.includes(packageHead));
    } else {
      // Unsealed candidates cannot supply a release identity. Bind both
      // the preview and the subsequent write to the known local fixture.
      assert.match(head, /^[a-f0-9]{40}$/);
      assert.ok(!parsed.preview.args.includes('--commit'));
      assert.ok(parsed.preview.command.endsWith(' --dry-run'));
      parsed.preview.command = parsed.preview.command.slice(0, -' --dry-run'.length)
        + ` --commit ${head} --dry-run`;
    }
    return parsed;
  };
  const execute = (command, extraEnv = {}) => {
    const expected = extraEnv.AAS_FIXTURE_CLONED_HEAD || head;
    if (windows) command = command.replace(`--commit ${packageHead || head}`, `--commit ${expected}`);
    return spawnSync(windows ? windowsShell : '/bin/sh', windows ? ['-NoProfile', '-NonInteractive', '-Command', command + '; exit $LASTEXITCODE'] : ['-c', command], { cwd: root, env: { ...env, ...extraEnv }, encoding: 'utf8', timeout: 60000 });
  };
  const handoff = preview();
  assert.deepEqual(handoff.selectedSkillIds, ids);
  const dryRun = execute(handoff.preview.command);
  assert.equal(dryRun.status, 0, dryRun.stderr);
  assert.equal(fs.existsSync(target), false);
  assert.match(dryRun.stdout, new RegExp(`Exact skill set \\(${ids.length}\\)`));
  assert.ok(handoff.preview.command.endsWith(' --dry-run'));
  const installCommand = handoff.preview.command.slice(0, -' --dry-run'.length);
  const installed = execute(installCommand);
  assert.equal(installed.status, 0, installed.stderr);
  assert.deepEqual(fs.readdirSync(target).sort(), [...ids, '.antigravity-install-manifest.json'].sort());
  for (const id of ids) assert.equal(snapshotTree(path.join(target, id)), snapshotTree(path.join(packageRoot, 'skills', id)));
  const owned = JSON.parse(fs.readFileSync(path.join(target, '.antigravity-install-manifest.json')));
  assert.deepEqual(owned.entries, [...ids].sort());
  fs.writeFileSync(path.join(target, 'user-note.txt'), 'preserve this file');
  const repeated = execute(installCommand);
  assert.equal(repeated.status, 0, repeated.stderr);
  for (const id of ids) assert.equal(snapshotTree(path.join(target, id)), snapshotTree(path.join(packageRoot, 'skills', id)));
  assert.equal(fs.readFileSync(path.join(target, 'user-note.txt'), 'utf8'), 'preserve this file');
  const beforeFailure = snapshotTree(target);
  const movedRelease = execute(installCommand, { AAS_FIXTURE_CLONED_HEAD: 'f'.repeat(40) });
  assert.notEqual(movedRelease.status, 0);
  assert.match(movedRelease.stderr, /release identity mismatch/i);
  assert.equal(snapshotTree(target), beforeFailure);
  const remaining = ids.slice(0, 1);
  fs.writeFileSync(manifestPath, JSON.stringify({ ...manifest, skills: remaining.map((id) => ({ id })) }));
  const reduced = preview();
  const reducedDryRun = execute(reduced.preview.command);
  assert.equal(reducedDryRun.status, 0, reducedDryRun.stderr);
  assert.equal(snapshotTree(target), beforeFailure);
  const reducedInstall = execute(reduced.preview.command.slice(0, -' --dry-run'.length));
  assert.equal(reducedInstall.status, 0, reducedInstall.stderr);
  assert.deepEqual(fs.readdirSync(target).sort(), [...remaining, '.antigravity-install-manifest.json', 'user-note.txt'].sort());
  assert.equal(fs.readFileSync(path.join(target, 'user-note.txt'), 'utf8'), 'preserve this file');
  const saved = path.join(root, 'saved');
  fs.renameSync(target, saved);
  fs.symlinkSync(saved, target, windows ? 'junction' : 'dir');
  const beforeLink = snapshotTree(saved);
  const linked = execute(reduced.preview.command);
  assert.notEqual(linked.status, 0);
  assert.match(linked.stderr, /symlink/i);
  assert.equal(snapshotTree(saved), beforeLink);
  fs.unlinkSync(target);
  fs.renameSync(saved, target);
  return { ...(windows ? { shellExecutable: windowsShell, shellVersion } : {}), shell: windows ? 'powershell' : 'posix', status: 'passed', publicationResolution: 'fixture', installer: 'actual-packed-candidate',
    dryRunUnchanged: true, installedBytesMatch: true, repeatPreservesBytes: true,
    staleManagedSkillsRemoved: true, unmanagedFilePreserved: true,
    movedReleaseRejected: true, symlinkTargetRejected: true, selectedSkillIds: ids };
}
