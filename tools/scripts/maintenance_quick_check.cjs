#!/usr/bin/env node
'use strict';
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const { isolatedCheckoutArgs } = require('./isolated_checkout.cjs');
const os = require('node:os');
const path = require('node:path');
const { resolveCommandInvocation } = require('./release_workflow');

function isSafeRepoPath(filePath) {
  return typeof filePath === 'string'
    && filePath.length > 0
    && !/[;\r\n\0`$|&><]/.test(filePath)
    && !filePath.startsWith('-');
}

function plan(paths) {
  const safePaths = (Array.isArray(paths) ? paths : []).filter(isSafeRepoPath);
  const selected = new Map();
  const add = (command, args, ...scope) => selected.set(JSON.stringify([command, args]), [command, args, ...scope]);

  // Canonical skill changes
  if (safePaths.some((p) => /^skills\/[^/]+\/.+/.test(p))) {
    add('node', ['tools/scripts/run-python.js', 'tools/scripts/validate_skills.py']);
    add('node', ['tools/scripts/run-python.js', 'tools/scripts/validate_references.py']);
    add('node', ['tools/scripts/tests/docs_security_content.test.js']);
  }

  // README / metadata sync
  if (safePaths.some((p) => p === 'README.md' || /sync_repo_metadata|update_readme/.test(p))) {
    add('node', ['tools/scripts/run-python.js', 'tools/scripts/tests/test_sync_repo_metadata.py']);
  }

  // Documentation changes
  if (safePaths.some((p) => p === 'README.md' || p === 'AGENTS.md' || p === 'CONTRIBUTING.md' || /^(?:docs|docs_zh-CN)\//.test(p))) {
    add('node', ['tools/scripts/tests/docs_security_content.test.js']);
    add('node', ['tools/scripts/run-python.js', 'tools/scripts/check_stale_claims.py']);
    add('node', ['tools/scripts/run-python.js', 'tools/scripts/validate_references.py']);
  }

  // AAS Core (v1 CLI / MCP / schemas / offline catalog)
  if (safePaths.some((p) => /^tools\/(?:bin|lib\/aas-v1)\//.test(p) || /^(?:schemas|data)\/aas-v1\//.test(p)
    || /^tools\/scripts\/tests\/aas_v1_.*\.test\.js$/.test(p) || p === 'tools/scripts/build-aas-v1-offline-catalog.js')) {
    // Source main can advance past the last distribution. A change to the
    // snapshot itself must still pass against its committed bytes.
    const tracked = safePaths.some((p) => /^(?:data\/aas-v1\/|(?:data\/)?skills_index\.json$|data\/catalog\.json$)/.test(p));
    const target = tracked ? 'checkout' : 'preview';
    add('npm', ['run', 'test:aas-v1'], target);
    add('node', ['tools/scripts/build-aas-v1-offline-catalog.js', '--check'], target);
  }

  // Changelog and release credit tooling
  if (safePaths.some((p) => p === 'CHANGELOG.md' || p === 'tools/scripts/release_changelog.cjs' || p === 'tools/scripts/release_credits.cjs')) {
    add('node', ['tools/scripts/release_changelog.cjs', 'validate']);
    add('node', ['tools/scripts/tests/release_changelog_draft.test.js']);
  }

  // Web app landing / routing
  if (safePaths.some((p) => /^apps\/web-app\/(src\/(components\/CatalogNavigation|pages\/Landing|App)|package|vite|src\/pages\/__tests__\/Landing)/.test(p))) {
    add('npm', ['--prefix', 'apps/web-app', 'run', 'test', '--', '--run', 'src/pages/__tests__/Landing.test.tsx', 'src/__tests__/App.core-routing.test.tsx']);
  }

  // Workflows & maintenance infrastructure
  if (safePaths.some((p) => p.startsWith('.github/workflows/') || /maintenance_|web_ci|run-test-suite/.test(p))) {
    add('node', ['tools/scripts/tests/automation_workflows.test.js']);
    add('node', ['tools/scripts/tests/workflow_contracts.test.js']);
  }

  return [...selected.values()];
}

function runCheck(command, argv, cwd, env) {
  const invocation = resolveCommandInvocation(command, argv);
  const r = spawnSync(invocation.command, invocation.args, { cwd, env, stdio: 'inherit', shell: false });
  if (r.error || r.status !== 0) {
    const detail = r.error ? ' (' + r.error.message + ')' : '';
    throw new Error('First failing quick check: ' + [command, ...argv].join(' ') + detail + '; fix before pushing, do not blindly retry.');
  }
}

function runChecks(commands, head, git) {
  // Git hooks export paths to the invoking checkout. Nested Git processes
  // (including test fixtures) must resolve their own working directories.
  const env = { ...process.env };
  for (const key of git(['rev-parse', '--local-env-vars']).split(/\s+/)) delete env[key];
  const root = git(['rev-parse', '--show-toplevel']);
  let preview;
  try {
    for (const [command, argv, target] of commands) {
      if (target !== 'preview') {
        runCheck(command, argv, root, env);
        continue;
      }
      if (!preview) {
        preview = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'aas-quick-core-'));
        runCheck('git', ['clone', '--quiet', '--shared', '--no-checkout', '--', root, preview], root, env);
        runCheck('git', isolatedCheckoutArgs(head, { quiet: true }), preview, env);
        // The stdio and packed-runtime tests deliberately verify a physical
        // dependency tree. An external module search path cannot prove that.
        const installed = path.join(root, 'node_modules');
        const destination = path.join(preview, 'node_modules');
        if (!fs.lstatSync(installed, { throwIfNoEntry: false })?.isDirectory()) {
          throw new Error('Core quick checks need local dependencies. Run npm ci in the source checkout.');
        }
        if (fs.lstatSync(destination, { throwIfNoEntry: false })) throw new Error('Unexpected tracked node_modules');
        fs.cpSync(installed, destination, { recursive: true, verbatimSymlinks: true });
        runCheck('npm', ['run', 'chain'], preview, env);
      }
      runCheck(command, argv, preview, env);
    }
  } finally {
    if (preview) fs.rmSync(preview, { recursive: true, force: true });
  }
}

function main(args) {
  const options = {};
  for (let i = 0; i < args.length; i++) {
    if (['--base', '--head'].includes(args[i]) && args[i + 1]) options[args[i++].slice(2)] = args[i];
    else throw new Error('Usage: maintenance_quick_check.cjs --base REF --head REF');
  }
  if (!options.base || !options.head) throw new Error('Explicit base and head required');
  const git = (argv) => execFileSync('git', argv, { encoding: 'utf8' }).trim();
  const resolve = (ref) => git(['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`]);
  const base = resolve(options.base), head = resolve(options.head);
  if (head !== resolve('HEAD')) throw new Error('Quick checks must run on the selected head');
  if (git(['status', '--porcelain', '--untracked-files=normal'])) throw new Error('Commit source changes before quick checks');
  const paths = git(['diff', '--name-only', '-z', `${base}...${head}`]).split('\0').filter(Boolean);
  const commands = plan(paths);
  console.log(`[quick-check] ${commands.length} targeted checks; full protected validation remains mandatory.`);
  runChecks(commands, head, git);
}

module.exports = { plan };
if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
