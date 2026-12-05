#!/usr/bin/env node

'use strict';

const { spawn, spawnSync } = require('node:child_process');

function buildPythonEnv(env = process.env) {
  return {
    ...env,
    PYTHONDONTWRITEBYTECODE: env.PYTHONDONTWRITEBYTECODE || '1',
  };
}

function uniqueCandidates(candidates) {
  const seen = new Set();
  const unique = [];

  for (const candidate of candidates) {
    const key = candidate.join('\u0000');
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(candidate);
    }
  }

  return unique;
}

function getPythonCandidates(env = process.env) {
  // Optional override for CI/local pinning without editing scripts.
  const configuredPython =
    env.ANTIGRAVITY_PYTHON || env.npm_config_python;
  const candidates = [
    configuredPython ? [configuredPython] : null,
    // Keep this ordered list easy to update if project requirements change.
    ['python3'],
    ['python'],
    ['py', '-3'],
  ].filter(Boolean);

  return uniqueCandidates(candidates);
}

function canRun(candidate, env = buildPythonEnv()) {
  const [command, ...baseArgs] = candidate;
  const probe = spawnSync(
    command,
    [...baseArgs, '-c', 'import sys; raise SystemExit(0 if sys.version_info[0] == 3 else 1)'],
    {
      env,
      stdio: 'ignore',
      shell: false,
    },
  );

  return probe.error == null && probe.status === 0;
}

function resolvePythonInterpreter(env = process.env, probe = canRun) {
  const pythonEnv = buildPythonEnv(env);
  const selected = getPythonCandidates(env).find((candidate) => probe(candidate, pythonEnv));
  if (!selected) {
    return null;
  }
  const [command, ...baseArgs] = selected;
  return { command, baseArgs };
}

function main(argv = process.argv.slice(2)) {
  if (argv.length === 0) {
    console.error('Usage: node tools/scripts/run-python.js <script.py> [args...]');
    process.exit(1);
  }

  const pythonEnv = buildPythonEnv(process.env);
  const selected = resolvePythonInterpreter(process.env);

  if (!selected) {
    console.error(
      'Unable to find a Python 3 interpreter. Tried: python3, python, py -3',
    );
    process.exit(1);
  }

  const child = spawn(selected.command, [...selected.baseArgs, ...argv], {
    env: pythonEnv,
    stdio: 'inherit',
    shell: false,
  });

  child.on('error', (error) => {
    console.error(`Failed to start Python interpreter "${selected.command}": ${error.message}`);
    process.exit(1);
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      try {
        process.kill(process.pid, signal);
      } catch {
        process.exit(1);
      }
      return;
    }

    process.exit(code ?? 1);
  });
}

if (require.main === module) {
  main();
}

module.exports = {
  buildPythonEnv,
  canRun,
  getPythonCandidates,
  resolvePythonInterpreter,
  uniqueCandidates,
};
