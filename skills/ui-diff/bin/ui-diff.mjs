#!/usr/bin/env node
// Entry point for agents and humans. It never installs, builds or downloads anything by itself: it
// runs the compiled CLI when that is in place and otherwise stops with the exact setup command for
// what is missing. Setup is explicit and scoped (`setup --wrapper` for the skill's own locked
// dependencies and build, `setup --browser` for Playwright's Chromium); project dependencies are
// installed only by `run --install-deps` / `check --install-deps`.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const self = path.join(root, 'bin', 'ui-diff.mjs');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const cli = path.join(root, 'dist', 'cli.js');
const src = path.join(root, 'src');
const lockfile = path.join(root, 'package-lock.json');
const require = createRequire(path.join(root, 'package.json'));
/** Exit code for "a requirement is missing and only an explicit setup can provide it". */
const SETUP_EXIT = 3;

const USAGE = `Usage: node "${self}" <command> [options]

  init, doctor, detect, run, check, cache-key, render, publish, prune  run the CLI
  setup [--wrapper | --browser]                                       install what a run needs (explicit)

Nothing is installed, built, downloaded or fetched unless you pass the setup flag for it.`;

const SETUP_USAGE = `Usage: node "${self}" setup [options]

  setup                Print what is missing and the command that fixes it; runs nothing
  setup --wrapper      Install this skill's dependencies from its package-lock.json (npm ci) and build the CLI
  setup --wrapper --install  Force that locked install even when node_modules is already present
  setup --browser      Download Playwright's Chromium into Playwright's cache
  setup --with-deps    With --browser: also install the Linux libraries Chromium needs
  setup --help         This text

A run captures with an installed browser instead when "browser.channel" or UI_DIFF_BROWSER_CHANNEL
is set, or UI_DIFF_CHROMIUM_PATH points at a Chromium build: no download is needed then.
Project (app) dependencies are installed in temporary worktrees only with \`run --install-deps\`.`;

function newestMtime(dir) {
  let newest = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    newest = Math.max(newest, entry.isDirectory() ? newestMtime(full) : statSync(full).mtimeMs);
  }
  return newest;
}

// An installed package ships a built dist and npm does not keep file times when it unpacks one, so
// only a checkout (or a copy of it) can have sources newer than the build.
const installed = root.split(path.sep).includes('node_modules');

function buildStale() {
  return !installed && existsSync(cli) && existsSync(src) && newestMtime(src) > statSync(cli).mtimeMs;
}

/** Runs one setup step with inherited output. Returns an error message, or undefined on success. */
function step(command, args, label) {
  process.stderr.write(`[ui-diff] → ${label}\n`);
  const result = spawnSync(command, args, { cwd: root, stdio: ['ignore', 'inherit', 'inherit'], shell: process.platform === 'win32' });
  if (result.error) return `${label} could not start: ${result.error.message}`;
  if (result.status !== 0) return `${label} failed (exit ${result.status ?? 'signal'})`;
  return undefined;
}

/** Playwright's own CLI: the same package the captures load, found the way Node resolves it. */
function playwrightCli() {
  const candidates = [];
  for (const specifier of ['playwright/package.json', 'playwright']) {
    try {
      candidates.push(path.join(path.dirname(require.resolve(specifier)), 'cli.js'));
    } catch {
      // not resolvable that way; the folder probes below cover hoisted installs
    }
  }
  for (let dir = root; ; dir = path.dirname(dir)) {
    candidates.push(path.join(dir, 'node_modules', 'playwright', 'cli.js'));
    if (dir === path.dirname(dir)) break;
  }
  return candidates.find((candidate) => existsSync(candidate));
}

function nodeOk() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  return major > 20 || (major === 20 && minor >= 10);
}

function planLines() {
  const lines = [`${nodeOk() ? 'ok  ' : 'FAIL'} node: ${process.versions.node} (needs >= 20.10)`];
  const fix = installed ? 'reinstall the skill package' : 'setup --wrapper';
  if (!existsSync(cli)) lines.push(`FAIL cli: ${path.relative(root, cli)} is missing (${fix})`);
  else if (buildStale()) lines.push(`WARN cli: ${path.relative(root, cli)} is older than src/ (${fix})`);
  else lines.push(`ok   cli: ${path.relative(root, cli)}`);
  lines.push(`info browser: downloads are explicit (setup --browser); "doctor" reports the browser a run would use`);
  lines.push(`info app dependencies: installed in temporary worktrees only with run --install-deps / check --install-deps`);
  return lines;
}

function fail(message, hint) {
  process.stderr.write(`[ui-diff] error: ${message}\n`);
  if (hint) process.stderr.write(`[ui-diff] hint: ${hint}\n`);
  process.exit(2);
}

async function runSetup(argv) {
  const known = new Set(['--wrapper', '--browser', '--install', '--with-deps', '--help', '-h']);
  const unknown = argv.filter((arg) => !known.has(arg));
  if (unknown.length) fail(`unknown setup option ${unknown.join(', ')}`, `Run \`node "${self}" setup --help\`.`);
  if (argv.includes('--help') || argv.includes('-h')) {
    process.stdout.write(`${SETUP_USAGE}\n`);
    return;
  }
  const wrapper = argv.includes('--wrapper');
  const browser = argv.includes('--browser');
  const withDeps = argv.includes('--with-deps');
  if (withDeps && !browser) fail('--with-deps only applies to --browser', `Run \`node "${self}" setup --browser --with-deps\`.`);
  if (argv.includes('--install') && !wrapper) fail('--install only applies to --wrapper', `Run \`node "${self}" setup --wrapper --install\`.`);
  if (!wrapper && !browser) {
    for (const line of planLines()) process.stdout.write(`${line}\n`);
    process.stdout.write(`Nothing was installed, built or downloaded. Pick a scope: setup --wrapper, setup --browser.\n`);
    return;
  }

  if (wrapper) {
    if (installed) {
      process.stderr.write('[ui-diff] dependencies come from the package that contains this skill; nothing to install\n');
      if (!existsSync(cli)) fail(`${path.relative(root, cli)} is missing from the installed package`, 'Reinstall the skill package from its published artifact.');
    } else {
      const hasModules = existsSync(path.join(root, 'node_modules'));
      if (argv.includes('--install') || !hasModules) {
        if (!existsSync(lockfile)) {
          fail(`no ${path.relative(root, lockfile)} to install from`, 'ui-diff only runs a locked install. Restore the skill\'s package-lock.json, or install its dependencies yourself from a trusted copy.');
        }
        const failure = step(npm, ['ci', '--ignore-scripts', '--no-audit', '--no-fund', '--include=dev'], 'installing ui-diff dependencies from package-lock.json (npm ci)');
        if (failure) fail(failure, `Review ${path.relative(root, lockfile)} and retry \`node "${self}" setup --wrapper\`.`);
      } else {
        process.stderr.write('[ui-diff] dependencies already present in node_modules; setup --install reinstalls them from package-lock.json\n');
      }
      if (!existsSync(cli) || buildStale()) {
        const failure = step(npm, ['run', '--ignore-scripts', '--silent', 'build'], 'building the ui-diff CLI');
        if (failure) fail(failure, `Fix the build error, then retry \`node "${self}" setup --wrapper\`.`);
      }
    }
  }

  if (browser) {
    const pw = playwrightCli();
    if (!pw) fail('playwright is not installed, so its browser downloader is not available', `Run \`node "${self}" setup --wrapper\` first (or use an installed Chrome with UI_DIFF_BROWSER_CHANNEL=chrome).`);
    process.stderr.write('[ui-diff] an installed browser avoids this download: set UI_DIFF_BROWSER_CHANNEL, "browser.channel" or UI_DIFF_CHROMIUM_PATH\n');
    const args = withDeps ? ['install', '--with-deps', 'chromium'] : ['install', 'chromium'];
    const failure = step(process.execPath, [pw, ...args], 'installing Playwright Chromium (behind a proxy set HTTPS_PROXY, or PLAYWRIGHT_DOWNLOAD_HOST for a mirror)');
    if (failure) fail(failure, `Retry \`node "${self}" setup --browser\`, or use an installed Chrome with UI_DIFF_BROWSER_CHANNEL=chrome.`);
  }

  process.stdout.write('Setup done. `node "' + self + '" doctor` checks git, gh, the browser and the config; it installs nothing.\n');
}

function stopForSetup(problems) {
  process.stderr.write(`[ui-diff] error: ui-diff is not set up: ${problems.join('; ')}\n`);
  process.stderr.write('[ui-diff] Nothing was installed, built or downloaded.\n');
  process.stderr.write(`[ui-diff] hint: node "${self}" setup --wrapper   # locked install (npm ci), then build the CLI\n`);
  process.stderr.write(`[ui-diff]       node "${self}" setup --browser   # Playwright's Chromium, needed by run/check\n`);
  process.stderr.write(`${USAGE}\n`);
  process.exit(SETUP_EXIT);
}

if (process.argv[2] === 'setup') {
  await runSetup(process.argv.slice(3));
} else {
  if (process.argv.slice(2).some((arg) => arg === '--help' || arg === '-h') && !existsSync(cli)) {
    process.stdout.write(`${USAGE}\n`);
    process.exit(0);
  }
  const problems = [];
  if (!existsSync(cli)) problems.push(`the compiled CLI ${path.relative(root, cli)} is missing`);
  else if (buildStale()) problems.push(`${path.relative(root, cli)} is older than src/`);
  if (problems.length) stopForSetup(problems);

  let main;
  try {
    ({ main } = await import(pathToFileURL(cli).href));
  } catch (error) {
    if (error?.code === 'ERR_MODULE_NOT_FOUND' || error?.code === 'MODULE_NOT_FOUND') {
      stopForSetup([`a dependency is not installed (${String(error.message).split('\n')[0]})`]);
    }
    throw error;
  }
  process.exit(await main(process.argv.slice(2)));
}
