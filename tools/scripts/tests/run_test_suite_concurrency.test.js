"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const crypto = require("node:crypto");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const test = require("node:test");
const { ISOLATED_COHORT, RUN_PYTHON_SCRIPT, runIsolatedCohort, runNodeCommandAsync, discoverTestCommands } = require("./run-test-suite.js");

test("reviewed groups belong to the local inventory only", () => {
  const { local, network } = discoverTestCommands();
  assert.equal(new Set(ISOLATED_COHORT).size, ISOLATED_COHORT.length, "each group gets one slot");
  for (const file of ISOLATED_COHORT) {
    assert(local.some(args => args.at(-1) === file));
    assert(!network.some(args => args.at(-1) === file));
  }
});

for (const workers of [2, 3, 4]) {
  test(`only reviewed groups overlap with ${workers} workers; the ordered remainder waits`, async () => {
    const commands = [["unknown-first.test.js"], ...ISOLATED_COHORT.map(file => [file]), ["unknown-last.test.js"]];
    const seen = [], completed = [];
    let active = 0, peak = 0, release;
    const gate = new Promise(resolve => { release = resolve; });
    const remaining = await runIsolatedCohort(commands, workers, async args => {
      seen.push(args.at(-1)); active++; peak = Math.max(peak, active);
      if (seen.length === workers) release();
      await gate; await new Promise(resolve => setImmediate(resolve));
      active--; completed.push(args.at(-1)); return { exitCode: 0 };
    });
    assert.equal(peak, workers); assert.equal(active, 0); assert.equal(completed.length, ISOLATED_COHORT.length);
    assert.deepEqual(remaining, [commands[0], commands.at(-1)]);
    assert.deepEqual([...seen, ...remaining.map(args => args.at(-1))].sort(), commands.map(args => args.at(-1)).sort());
    assert.equal(new Set(seen).size, seen.length);
  });
}

for (const kind of ["nonzero", "signal", "throw", "undefined-throw", "missing", "launch-error"]) {
  test(`${kind} child failure stops dispatch, drains all active siblings and prevents the serial remainder`, async () => {
    const started = []; const completed = [];
    await assert.rejects(runIsolatedCohort(ISOLATED_COHORT.map(file => [file]), 4, async args => {
      started.push(args.at(-1));
      if (args.at(-1) === ISOLATED_COHORT[0]) {
        await new Promise(resolve => setImmediate(resolve));
        if (kind === "throw") throw new Error("fixture failed");
        if (kind === "undefined-throw") throw undefined;
        if (kind === "missing") return undefined;
        if (kind === "signal") return { exitCode: 1, signal: "SIGTERM" };
        if (kind === "launch-error") return { exitCode: 0, error: new Error("spawn failed") };
        return { exitCode: 7 };
      }
      await new Promise(resolve => setTimeout(resolve, 15));
      completed.push(args.at(-1));
      return { exitCode: 0 };
    }));
    assert.deepEqual(started, ISOLATED_COHORT.slice(0, 4));
    assert.deepEqual(completed.sort(), ISOLATED_COHORT.slice(1, 4).sort());
  });
}

test("duplicate inventories and unsupported concurrency fail before executing a group", async () => {
  const command = [ISOLATED_COHORT[0]];
  const execute = () => assert.fail("must not start");
  await assert.rejects(runIsolatedCohort([command, command], 2, execute), /Duplicate/);
  await assert.rejects(runIsolatedCohort([command], 5, execute), /requires 2, 3 or 4/);
});

test("actual CLI executes the full cohort and unknown group; invalid modes run nothing", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aas-suite-scheduling-"));
  const directory = path.join(root, "tools/scripts/tests"); fs.mkdirSync(directory, { recursive: true });
  fs.copyFileSync(path.join(__dirname, "run-test-suite.js"), path.join(directory, "run-test-suite.js"));
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({
    name: "suite-fixture", version: "1.0.0", files: ["fixture.txt"],
  }));
  fs.writeFileSync(path.join(root, "fixture.txt"), "inert fixture");
  const names = ["aas_v1_runtime_config.test.js", "aas_v1_update.test.js"];
  for (const [index, name] of names.entries()) {
    fs.writeFileSync(path.join(directory, name), `
      const fs = require('node:fs');
      const assert = require('node:assert/strict');
      const { readCandidateTarball } = require('./run-test-suite');
      const { AAS_TEST_CANDIDATE_TARBALL: archive, AAS_TEST_CANDIDATE_TARBALL_SHA256: digest } = process.env;
      assert.match(digest, /^[a-f0-9]{64}$/);
      if (process.platform !== 'win32') assert.equal(fs.statSync(archive).mode & 0o222, 0);
      fs.writeFileSync('archive-${index}', archive);
      fs.writeFileSync('started-${index}', '1');
      const deadline = Date.now() + 5000;
      function wait() {
        if (Date.now() > deadline) process.exit(9);
        if (!fs.existsSync('started-${1-index}')) return setTimeout(wait, 5);
        if (${index} === 0 && process.env.FAIL_FIXTURE) process.exit(7);
        setTimeout(() => {
          assert(readCandidateTarball(archive, digest).length > 0);
          fs.writeFileSync('done-${index}', '1');
        }, 75);
      }
      wait();
    `);
  }
  fs.writeFileSync(path.join(directory, "z_unknown.test.js"), `
    const fs = require('node:fs');
    const { readCandidateTarball } = require('./run-test-suite');
    if (!fs.existsSync('done-0') || !fs.existsSync('done-1')) process.exit(8);
    readCandidateTarball(process.env.AAS_TEST_CANDIDATE_TARBALL, process.env.AAS_TEST_CANDIDATE_TARBALL_SHA256);
    fs.writeFileSync('unknown-done', '1');
  `);
  const baseEnv = { ...process.env };
  delete baseEnv.AAS_TEST_CANDIDATE_TARBALL;
  delete baseEnv.AAS_TEST_CANDIDATE_TARBALL_SHA256;
  const run = (workers, args = [], overrides = {}) => spawnSync(process.execPath, [path.join(directory, "run-test-suite.js"), ...args], {
    cwd: root, encoding: "utf8", timeout: 15000,
    env: { ...baseEnv, ENABLE_NETWORK_TESTS: "0", AAS_TEST_COHORT_WORKERS: workers, ...overrides },
  });
  const readArchivePath = index => fs.readFileSync(path.join(root, `archive-${index}`), "utf8");
  try {
    const invalid = run("5"); assert.notEqual(invalid.status, 0); assert(!fs.existsSync(path.join(root, "started-0")));
    for (const workers of ["2", "3", "4"]) {
      const sharded = run(workers, ["--local", "--shard-index", "0", "--shard-count", "2"]);
      assert.notEqual(sharded.status, 0);
      assert.match(sharded.stderr, /cannot be combined/);
      assert(!fs.existsSync(path.join(root, "started-0")));
    }
    const success = run("4"); assert.equal(success.status, 0, success.stdout + success.stderr);
    assert(fs.existsSync(path.join(root, "unknown-done")));
    const timings = success.stdout.split("\n").filter(line => line.startsWith("[tests:timing] "))
      .map(line => JSON.parse(line.slice("[tests:timing] ".length)));
    assert.equal(timings.filter(record => record.fixture === "candidate_tarball").length, 1);
    const summary = timings.find(record => record.type === "summary");
    assert.equal(summary.test_count, 3);
    assert.equal(summary.shard_index, null);
    assert.equal(summary.shard_count, null);
    assert.equal(summary.isolated_workers, 4);
    const expectedPaths = [...names, "z_unknown.test.js"].map(name => path.join("tools", "scripts", "tests", name)).sort();
    assert.equal(summary.manifest_sha256, crypto.createHash("sha256").update(JSON.stringify(expectedPaths)).digest("hex"));
    assert.deepStrictEqual(timings.filter(record => record.type === "test").map(record => record.path).sort(), expectedPaths);
    assert.equal(readArchivePath(0), readArchivePath(1));
    assert(!fs.existsSync(path.dirname(readArchivePath(0))));

    for (const file of ["started-0", "started-1", "done-0", "done-1", "unknown-done"]) fs.unlinkSync(path.join(root, file));
    const failed = run("4", [], { FAIL_FIXTURE: "1" });
    assert.equal(failed.status, 7, failed.stdout + failed.stderr);
    assert(fs.existsSync(path.join(root, "done-1")), "active sibling finished reading the candidate");
    assert(!fs.existsSync(path.join(root, "unknown-done")));
    assert.equal(readArchivePath(0), readArchivePath(1));
    assert(!fs.existsSync(path.dirname(readArchivePath(0))));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("real child termination and command errors cannot become a successful result", async t => {
  const terminated = await runNodeCommandAsync(["-e", "process.kill(process.pid, 'SIGTERM')"], () => {});
  assert(terminated.signal || terminated.exitCode !== 0);
  assert.notEqual((await runNodeCommandAsync(["-e", "process.exit(7)"], () => {})).exitCode, 0);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aas-missing-scheduling-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const script = path.join(root, "missing-test.js");
  assert.notEqual((await runNodeCommandAsync([script], () => {})).exitCode, 0);
  const result = await runNodeCommandAsync([RUN_PYTHON_SCRIPT, script], () => {}, {
    command: path.join(root, "missing-interpreter"),
    baseArgs: [],
  });
  assert.equal(result.error?.code, "ENOENT");
  assert.notEqual(result.exitCode, 0);
  await assert.rejects(runNodeCommandAsync(["-e", ""], () => {
    throw new Error("timing reporter failed");
  }), /timing reporter failed/);
});

test("ready candidate gates only its consumers while both workers execute independent tests", async () => {
  const commands = ISOLATED_COHORT.map(file => [file]);
  const seen = [];
  let release;
  const ready = new Promise(resolve => { release = resolve; });
  const verifiedEnv = { AAS_TEST_CANDIDATE_TARBALL_SHA256: "a".repeat(64) };
  await runIsolatedCohort(commands, 2, async ([file], env) => {
    seen.push(file);
    if (file === ISOLATED_COHORT[0] || file === ISOLATED_COHORT[2]) {
      assert.strictEqual(env, verifiedEnv);
    } else {
      assert.equal(env, undefined);
      if (seen.length === 2) release(verifiedEnv);
    }
    return { exitCode: 0 };
  }, ready);
  assert.deepEqual(seen.slice(0, 2), [ISOLATED_COHORT[1], ISOLATED_COHORT[3]]);
  assert.equal(new Set(seen).size, commands.length);
});

for (const failing of ["pack", "test"]) {
  test(`${failing} failure drains pack and active tests before removing the fixture`, async () => {
    const { withCandidateTarball } = require("./run-test-suite.js");
    const commands = ISOLATED_COHORT.map(file => [file]);
    const started = [];
    let directory, completePack, completeSibling;
    const staging = new Promise((resolve, reject) => {
      completePack = failing === "pack" ? () => reject(new Error("pack failed")) : resolve;
    });
    const archive = Buffer.from("fixture");
    const run = withCandidateTarball(commands, (env, ready) => runIsolatedCohort(commands, 2, async ([file]) => {
      started.push(file);
      if (started.length === 1) {
        await new Promise(resolve => setImmediate(resolve));
        if (failing === "pack") completePack();
        else return { exitCode: 9 };
      }
      await new Promise(resolve => setTimeout(resolve, 10));
      assert(fs.existsSync(directory));
      completeSibling = true;
      if (failing === "test") completePack();
      return { exitCode: 0 };
    }, ready), {}, {
      overlap: true,
      async pack(root, temporary) {
        directory = temporary;
        await staging;
        const archivePath = path.join(temporary, "fixture.tgz");
        fs.writeFileSync(archivePath, archive);
        return { archivePath, digest: crypto.createHash("sha256").update(archive).digest("hex") };
      },
    });
    await assert.rejects(run, failing === "pack" ? /pack failed/ : /Test group failed/);
    assert(completeSibling);
    assert.deepEqual(started, [ISOLATED_COHORT[1], ISOLATED_COHORT[3]]);
    assert(!fs.existsSync(directory));
  });
}

test("the first free worker awaits the candidate without blocking the other worker", async () => {
  const commands = ISOLATED_COHORT.map(file => [file]);
  const seen = [];
  let packDone, pythonDone;
  const ready = new Promise(resolve => { packDone = resolve; });
  const python = new Promise(resolve => { pythonDone = resolve; });
  const execution = runIsolatedCohort(commands, 2, async ([file]) => {
    seen.push(file);
    if (file === ISOLATED_COHORT[1]) await python;
    return { exitCode: 0 };
  }, ready);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(seen, [ISOLATED_COHORT[1], ISOLATED_COHORT[3]]);
  packDone({ AAS_TEST_CANDIDATE_TARBALL_SHA256: "a".repeat(64) });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(seen[2], ISOLATED_COHORT[0]);
  pythonDone();
  await execution;
  assert.equal(seen.length, commands.length);
});
