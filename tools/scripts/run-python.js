#!/usr/bin/env node

'use strict';

const { spawn, spawnSync } = require('node:child_process');

function buildPythonEnv(env = process.env) {
  return {
    ...env,
    PYTHONDONTWRITEBYTECODE: env.PYTHONDONTWRITEBYTECODE || '1',
  };
}

function getConfiguredPython(env) {
  return env.ANTIGRAVITY_PYTHON || env.npm_config_python || env.PYTHON;
}

const autoCandidates = [
  ['python3'],
  ['python3.14'],
  ['python3.13'],
  ['python3.12'],
  ['python3.11'],
  ['python'],
  ['py', '-3'],
];

function getPythonCandidates(env = process.env) {
  const configured = getConfiguredPython(env);
  return configured ? [[configured]] : autoCandidates;
}

function probePython(candidate, env, checkYaml) {
  const [command, ...baseArgs] = candidate;
  const checkVersion = 'import sys\nif sys.version_info[0] != 3: sys.exit(1)';
  const checkImport = '\ntry:\n    import yaml\nexcept Exception:\n    sys.exit(2)';
  const probe = spawnSync(
    command,
    [...baseArgs, '-c', checkVersion + (checkYaml ? checkImport : '')],
    {
      env,
      stdio: 'ignore',
      shell: false,
      timeout: 5000,
    },
  );

  if (probe.error || (probe.status !== 0 && !(checkYaml && probe.status === 2))) {
    return null;
  }
  return { hasYaml: checkYaml && probe.status === 0 };
}

function resolvePythonInterpreter(env = process.env, probe = probePython) {
  const pythonEnv = buildPythonEnv(env);
  const checkYaml = !getConfiguredPython(env);
  let firstWorking = null;
  for (const candidate of getPythonCandidates(env)) {
    const result = probe(candidate, pythonEnv, checkYaml);
    if (!result) continue;

    const [command, ...baseArgs] = candidate;
    const interpreter = { command, baseArgs };
    if (!checkYaml || result.hasYaml) return interpreter;
    firstWorking ??= interpreter;
  }
  return firstWorking;
}

function main(argv = process.argv.slice(2)) {
  if (argv.length === 0) {
    console.error('Usage: node tools/scripts/run-python.js <script.py> [args...]');
    process.exit(1);
  }

  const pythonEnv = buildPythonEnv(process.env);
  const selected = resolvePythonInterpreter(process.env);

  if (!selected) {
    const configured = getConfiguredPython(process.env);
    console.error(
      configured
        ? `Configured Python interpreter "${configured}" could not run as Python 3.`
        : `Unable to find a Python 3 interpreter. Tried: ${autoCandidates.map((args) => args.join(' ')).join(', ')}`,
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
  getPythonCandidates,
  probePython,
  resolvePythonInterpreter,
};
