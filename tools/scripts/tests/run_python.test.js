"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const test = require("node:test");

const runPython = require("../run-python.js");
const suite = require("./run-test-suite.js");

test("getPythonCandidates orders automatic candidates and honors override precedence", () => {
  assert.deepEqual(
    runPython.getPythonCandidates({}),
    [["python3"], ["python3.14"], ["python3.13"], ["python3.12"], ["python3.11"], ["python"], ["py", "-3"]],
  );
  assert.deepEqual(
    runPython.getPythonCandidates({ ANTIGRAVITY_PYTHON: "/custom/python3", npm_config_python: "/ignored/npm", PYTHON: "/ignored/python" }),
    [["/custom/python3"]],
  );
  assert.deepEqual(
    runPython.getPythonCandidates({ npm_config_python: "/custom/npm", PYTHON: "/ignored/python" }),
    [["/custom/npm"]],
  );
  assert.deepEqual(runPython.getPythonCandidates({ PYTHON: "/custom/python" }), [["/custom/python"]]);
});

test("explicit Python overrides need Python 3 and skip PyYAML discovery", () => {
  for (const key of ["ANTIGRAVITY_PYTHON", "PYTHON", "npm_config_python"]) {
    let calls = 0;
    const selected = runPython.resolvePythonInterpreter({ [key]: "/custom/python3" }, (candidate, env, checkYaml) => {
      calls += 1;
      assert.deepEqual(candidate, ["/custom/python3"]);
      assert.equal(checkYaml, false);
      return { hasYaml: false };
    });
    assert.deepEqual(selected, { command: "/custom/python3", baseArgs: [] });
    assert.equal(calls, 1);
  }
});

test("a broken explicit override never falls back to another working interpreter", () => {
  const tried = [];
  const selected = runPython.resolvePythonInterpreter({ ANTIGRAVITY_PYTHON: "/missing/python", PYTHON: "python3" }, ([command]) => {
    tried.push(command);
    return command === "python3" ? { hasYaml: true } : null;
  });
  assert.equal(selected, null);
  assert.deepEqual(tried, ["/missing/python"]);
});

test("automatic discovery uses one probe when python3 imports PyYAML", () => {
  const tried = [];
  const selected = runPython.resolvePythonInterpreter({}, ([command], env, checkYaml) => {
    tried.push(command);
    assert.equal(checkYaml, true);
    assert.equal(env.PYTHONDONTWRITEBYTECODE, "1");
    return { hasYaml: true };
  });
  assert.deepEqual(selected, { command: "python3", baseArgs: [] });
  assert.deepEqual(tried, ["python3"]);
});

test("automatic discovery picks the first sibling with PyYAML when python3 lacks it", () => {
  const tried = [];
  const selected = runPython.resolvePythonInterpreter({}, ([command]) => {
    tried.push(command);
    return { hasYaml: command === "python3.14" };
  });
  assert.deepEqual(selected, { command: "python3.14", baseArgs: [] });
  assert.deepEqual(tried, ["python3", "python3.14"]);
});

test("automatic discovery keeps the first working interpreter if none import PyYAML", () => {
  const tried = [];
  const selected = runPython.resolvePythonInterpreter({}, (candidate) => {
    tried.push(candidate.join(" "));
    return ["python3", "python"].includes(candidate[0]) ? { hasYaml: false } : null;
  });
  assert.deepEqual(selected, { command: "python3", baseArgs: [] });
  assert.deepEqual(tried, ["python3", "python3.14", "python3.13", "python3.12", "python3.11", "python", "py -3"]);
});

test("automatic discovery handles the Windows launcher and missing interpreters", () => {
  const selected = runPython.resolvePythonInterpreter({}, ([command]) => command === "py" ? { hasYaml: true } : null);
  assert.deepEqual(selected, { command: "py", baseArgs: ["-3"] });
  assert.equal(runPython.resolvePythonInterpreter({}, () => null), null);
});

test("the CLI rejects missing and invalid explicit executables", () => {
  const runner = path.resolve(__dirname, "../run-python.js");
  for (const executable of [path.join(os.tmpdir(), "nonexistent-aas-python"), process.execPath]) {
    const result = spawnSync(process.execPath, [runner, "-c", "print('unexpected fallback')"], {
      encoding: "utf8",
      env: { ...process.env, ANTIGRAVITY_PYTHON: executable },
    });
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, /Configured Python interpreter .* could not run as Python 3/);
    assert.equal(result.stdout, "");
  }
});

test("resolveSuitePython skips probing when no Python tests exist and probes once otherwise", () => {
  let probeCalls = 0;
  const resolver = () => {
    probeCalls += 1;
    return { command: "python3", baseArgs: [] };
  };

  assert.equal(suite.resolveSuitePython([["tools/scripts/tests/only_js.test.js"]], {}, resolver), null);
  assert.equal(probeCalls, 0);

  const pyCommands = [
    suite.commandForTest(path.join("tools", "scripts", "tests", "test_one.py")),
    suite.commandForTest(path.join("tools", "scripts", "tests", "test_two.py")),
  ];
  const resolved = suite.resolveSuitePython(pyCommands, {}, resolver);
  assert.deepEqual(resolved, { command: "python3", baseArgs: [] });
  assert.equal(probeCalls, 1);

  assert.throws(
    () => suite.resolveSuitePython(pyCommands, {}, () => null),
    /Unable to find a Python 3 interpreter/,
  );
});

test("resolveTestInvocation runs Python files directly with resolved interpreter and JS files with Node", () => {
  const pyCmd = suite.commandForTest(path.join("tools", "scripts", "tests", "test_one.py"));
  assert.deepEqual(
    suite.resolveTestInvocation(pyCmd, { command: "py", baseArgs: ["-3"] }),
    {
      executable: "py",
      args: ["-3", path.join("tools", "scripts", "tests", "test_one.py")],
      testPath: path.join("tools", "scripts", "tests", "test_one.py"),
    },
  );
  assert.deepEqual(
    suite.resolveTestInvocation(["tools/scripts/tests/a.test.js"], { command: "py", baseArgs: ["-3"] }),
    {
      executable: process.execPath,
      args: ["tools/scripts/tests/a.test.js"],
      testPath: "tools/scripts/tests/a.test.js",
    },
  );
});

test("run-test-suite runs each Python test in its own process, resolves interpreter once, and preserves exit/signal semantics", () => {
  const realPython = runPython.resolvePythonInterpreter(process.env);
  assert.ok(realPython, "a Python 3 interpreter must be available to run this test");

  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aas-py-runner-"));
  try {
    const scriptsDir = path.join(root, "tools", "scripts");
    const testsDir = path.join(scriptsDir, "tests");
    fs.mkdirSync(testsDir, { recursive: true });
    fs.copyFileSync(path.resolve(__dirname, "../run-python.js"), path.join(scriptsDir, "run-python.js"));
    fs.copyFileSync(path.resolve(__dirname, "run-test-suite.js"), path.join(testsDir, "run-test-suite.js"));

    // On POSIX, wrap Python in a shell shim to count exact interpreter probes.
    const useShim = process.platform !== "win32";
    const logPath = path.join(root, "invocations.log");
    const shimPath = path.join(root, "python-shim.sh");
    if (useShim) {
      fs.writeFileSync(
        shimPath,
        `#!/bin/sh\necho "$*" >> ${JSON.stringify(logPath)}\nexec ${JSON.stringify(realPython.command)} ${realPython.baseArgs.map((a) => JSON.stringify(a)).join(" ")} "$@"\n`,
        { mode: 0o755 },
      );
    }

    const pidLog = path.join(root, "pids.log");
    for (const name of ["test_alpha.py", "test_beta.py"]) {
      fs.writeFileSync(
        path.join(testsDir, name),
        `import os\nwith open(${JSON.stringify(pidLog)}, "a", encoding="utf-8") as f:\n    f.write(f"${name}:{os.getpid()}\\n")\n`,
      );
    }

    const testEnv = useShim
      ? { ...process.env, ANTIGRAVITY_PYTHON: shimPath, ENABLE_NETWORK_TESTS: "0" }
      : { ...process.env, ENABLE_NETWORK_TESTS: "0" };

    const okRun = spawnSync(process.execPath, [path.join(testsDir, "run-test-suite.js"), "--local"], {
      cwd: root,
      encoding: "utf8",
      env: testEnv,
    });
    assert.equal(okRun.status, 0, okRun.stdout + okRun.stderr);

    if (useShim) {
      const invocations = fs.readFileSync(logPath, "utf8").trim().split("\n");
      const probes = invocations.filter((line) => line.startsWith("-c "));
      assert.equal(probes.length, 1, `expected exactly one interpreter probe, got ${probes.length}: ${invocations.join(" | ")}`);
    }

    const pids = fs.readFileSync(pidLog, "utf8").trim().split("\n").map((line) => line.split(":")[1]);
    assert.equal(pids.length, 2);
    assert.notEqual(pids[0], pids[1], "each Python test file must execute in its own process");

    // Non-zero exit code must propagate unchanged.
    fs.writeFileSync(path.join(testsDir, "test_fail.py"), "import sys\nsys.exit(7)\n");
    const failRun = spawnSync(process.execPath, [path.join(testsDir, "run-test-suite.js"), "--local"], {
      cwd: root,
      encoding: "utf8",
      env: testEnv,
    });
    assert.equal(failRun.status, 7);
    fs.unlinkSync(path.join(testsDir, "test_fail.py"));

    // Signal termination must propagate on POSIX.
    if (process.platform !== "win32") {
      fs.writeFileSync(path.join(testsDir, "test_sig.py"), "import os, signal\nos.kill(os.getpid(), signal.SIGTERM)\n");
      const sigRun = spawnSync(process.execPath, [path.join(testsDir, "run-test-suite.js"), "--local"], {
        cwd: root,
        encoding: "utf8",
        env: testEnv,
      });
      assert.equal(sigRun.signal, "SIGTERM");
      fs.unlinkSync(path.join(testsDir, "test_sig.py"));
    }

    // Missing Python interpreter must fail closed with non-zero exit.
    const missingRun = spawnSync(process.execPath, [path.join(testsDir, "run-test-suite.js"), "--local"], {
      cwd: root,
      encoding: "utf8",
      env: { PATH: "", ANTIGRAVITY_PYTHON: "/nonexistent/python3", ENABLE_NETWORK_TESTS: "0" },
    });
    assert.notEqual(missingRun.status, 0);
    assert.match(missingRun.stderr, /Unable to find a Python 3 interpreter/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("probePython distinguishes missing YAML from invalid interpreters and preserves the first fallback", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aas-probe-"));
  try {
    const shim = path.join(root, "probe.cjs");
    fs.writeFileSync(shim, "process.exit(Number(process.argv[2]));\n");
    const probe = (code, checkYaml) =>
      runPython.probePython([process.execPath, shim, String(code)], {}, checkYaml);
    for (const checkYaml of [true, false]) {
      assert.deepEqual(probe(0, checkYaml), { hasYaml: checkYaml });
      assert.equal(probe(1, checkYaml), null);
      assert.deepEqual(probe(2, checkYaml), checkYaml ? { hasYaml: false } : null);
      assert.equal(probe(3, checkYaml), null);
    }
    const selected = runPython.resolvePythonInterpreter({}, ([command], env, checkYaml) => {
      const code = command === "python3" ? 1 : ["python3.14", "python"].includes(command) ? 2 : 3;
      return probe(code, checkYaml);
    });
    assert.deepEqual(selected, { command: "python3.14", baseArgs: [] });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
