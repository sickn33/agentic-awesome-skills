const assert = require("assert");
const fs = require("fs");
const os = require("os");
const crypto = require("crypto");
const { test } = require("node:test");
const path = require("path");

const {
  NETWORK_TEST_FILES,
  cohortWorkers,
  discoverTestCommands,
  isTestFile,
  listFiles,
  parseArgs,
  shardCommands,
  stableShardIndex,
  withCandidateTarball,
  readCandidateTarball,
} = require("./run-test-suite.js");

const TEST_ROOT = path.join("tools", "scripts", "tests");

function commandPath(command) {
  return command.at(-1);
}

function testDiscoveryCoversEveryRepositoryTestFile() {
  const expected = [...new Set([
    ...listFiles(TEST_ROOT)
      .filter((filePath) => isTestFile(path.relative(TEST_ROOT, filePath))),
    ...NETWORK_TEST_FILES,
  ])].sort();
  const { local, network } = discoverTestCommands();
  const actual = [...local, ...network].map(commandPath).sort();

  assert.deepStrictEqual(actual, expected);
  assert.ok(actual.includes(path.join(TEST_ROOT, "test_ws_listener_security.py")));
  assert.ok(actual.includes(path.join(TEST_ROOT, "run_test_suite.test.js")));
}

function testNetworkTestsRemainExplicitlySeparated() {
  const { local, network } = discoverTestCommands();
  const localPaths = new Set(local.map(commandPath));
  const networkPaths = new Set(network.map(commandPath));

  assert.deepStrictEqual(networkPaths, NETWORK_TEST_FILES);
  for (const testPath of NETWORK_TEST_FILES) {
    assert.ok(!localPaths.has(testPath));
    assert.ok(fs.existsSync(testPath));
  }
}

function testDefaultAndNetworkModesRejectSharding() {
  assert.deepStrictEqual(parseArgs([]), {
    mode: null,
    shardIndex: null,
    shardCount: null,
  });
  assert.deepStrictEqual(parseArgs(["--network"]), {
    mode: "--network",
    shardIndex: null,
    shardCount: null,
  });
  assert.throws(
    () => parseArgs(["--shard-index", "0", "--shard-count", "2"]),
    /only with explicit --local mode/,
  );
  assert.throws(
    () => parseArgs(["--network", "--shard-index=0", "--shard-count=2"]),
    /only with explicit --local mode/,
  );
}

function testShardArgumentsFailClosed() {
  assert.deepStrictEqual(
    parseArgs(["--local", "--shard-index", "0", "--shard-count=3"]),
    { mode: "--local", shardIndex: 0, shardCount: 3 },
  );
  assert.throws(() => parseArgs(["--local", "--shard-index", "0"]), /supplied together/);
  assert.throws(
    () => parseArgs(["--local", "--shard-index", "3", "--shard-count", "3"]),
    /zero-based/,
  );
  assert.throws(
    () => parseArgs(["--local", "--shard-index", "0", "--shard-count", "0"]),
    /at least 1/,
  );
  assert.throws(
    () => parseArgs(["--local", "--shard-index", "x", "--shard-count", "3"]),
    /must be an integer/,
  );
  assert.throws(() => parseArgs(["--local", "--unexpected"]), /Unknown test option/);
}

function testStableShardingPartitionsEveryLocalTestExactlyOnce() {
  const { local } = discoverTestCommands();
  const shardCount = 4;
  const assignments = new Map();

  for (let shardIndex = 0; shardIndex < shardCount; shardIndex += 1) {
    for (const command of shardCommands(local, shardIndex, shardCount)) {
      const testPath = commandPath(command);
      assert.strictEqual(stableShardIndex(testPath, shardCount), shardIndex);
      assignments.set(testPath, (assignments.get(testPath) || 0) + 1);
    }
  }

  assert.deepStrictEqual(
    [...assignments.keys()].sort(),
    local.map(commandPath).sort(),
  );
  assert.ok([...assignments.values()].every((count) => count === 1));

  const reversed = [...local].reverse();
  for (let shardIndex = 0; shardIndex < shardCount; shardIndex += 1) {
    assert.deepStrictEqual(
      shardCommands(reversed, shardIndex, shardCount).map(commandPath).sort(),
      shardCommands(local, shardIndex, shardCount).map(commandPath).sort(),
    );
  }
}

test("worker setting is opt-in and accepts only decimal strings 1 through 4", () => {
  assert.strictEqual(cohortWorkers({}), 1);
  for (const workers of [1, 2, 3, 4]) {
    assert.strictEqual(cohortWorkers({ AAS_TEST_COHORT_WORKERS: String(workers) }), workers);
  }
  for (const value of ["", "0", "5", "2.0", "02", " 4", "two"]) {
    assert.throws(() => cohortWorkers({ AAS_TEST_COHORT_WORKERS: value }), /must be 1, 2, 3 or 4/);
  }
});

function main() {
  testDiscoveryCoversEveryRepositoryTestFile();
  testNetworkTestsRemainExplicitlySeparated();
  testDefaultAndNetworkModesRejectSharding();
  testShardArgumentsFailClosed();
  testStableShardingPartitionsEveryLocalTestExactlyOnce();
  console.log("run-test-suite discovery and sharding tests passed.");
}

main();


test("the caller's exact candidate takes precedence and an invalid candidate stops dispatch", async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "aas-supplied-candidate-"));
  const candidate = path.join(directory, "supplied.tgz");
  const bytes = Buffer.from("caller-owned fixture");
  const digest = crypto.createHash("sha256").update(bytes).digest("hex");
  const commands = [[path.join(TEST_ROOT, "aas_v1_update.test.js")]];
  const env = { AAS_TEST_CANDIDATE_TARBALL: candidate, AAS_TEST_CANDIDATE_TARBALL_SHA256: digest };
  try {
    await assert.rejects(withCandidateTarball(commands, () => assert.fail("ran without a candidate"), env), /missing/);
    fs.writeFileSync(candidate, bytes);
    const mode = fs.statSync(candidate).mode;
    await withCandidateTarball(commands, (childEnv) => {
      assert.equal(childEnv.AAS_TEST_CANDIDATE_TARBALL, candidate);
      assert.equal(childEnv.AAS_TEST_CANDIDATE_TARBALL_SHA256, digest);
      assert.deepStrictEqual(readCandidateTarball(candidate, digest), bytes);
    }, env);
    assert.deepStrictEqual(fs.readFileSync(candidate), bytes);
    assert.equal(fs.statSync(candidate).mode, mode);
    await assert.rejects(
      withCandidateTarball(commands, () => fs.writeFileSync(candidate, Buffer.alloc(bytes.length)), env),
      /SHA-256/,
    );
    await assert.rejects(withCandidateTarball(commands, () => assert.fail("ran with a tampered candidate"), env), /SHA-256/);
    assert.throws(() => readCandidateTarball(candidate, digest), /SHA-256/);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("serial runs pack once at the first consumer and clean up even on failure", () => {
  const { spawnSync } = require("child_process");
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "aas-serial-suite-"));
  const tests = path.join(directory, TEST_ROOT);
  const env = { ...process.env, AAS_TEST_COHORT_WORKERS: "1" };
  delete env.AAS_TEST_CANDIDATE_TARBALL;
  delete env.AAS_TEST_CANDIDATE_TARBALL_SHA256;
  function run(expectedStatus, expectedPacks) {
    const result = spawnSync(process.execPath, [require.resolve("./run-test-suite.js"), "--local"], {
      cwd: directory, env, encoding: "utf8",
    });
    assert.strictEqual(result.status, expectedStatus, result.stderr);
    assert.strictEqual(result.stdout.split('"fixture":"candidate_tarball"').length - 1, expectedPacks);
  }
  try {
    fs.mkdirSync(tests, { recursive: true });
    fs.writeFileSync(path.join(directory, "package.json"), JSON.stringify({ name: "suite-test", version: "1.0.0" }));
    const first = path.join(tests, "00.test.js");
    fs.writeFileSync(first, "require('assert')(!process.env.AAS_TEST_CANDIDATE_TARBALL)");
    run(0, 0);

    const record = "require('fs').appendFileSync('paths', process.env.AAS_TEST_CANDIDATE_TARBALL + '\\n');";
    fs.writeFileSync(path.join(tests, "aas_v1_runtime_config.test.js"), record);
    const last = path.join(tests, "aas_v1_update.test.js");
    fs.writeFileSync(first, "process.exit(17)");
    run(17, 0);

    fs.writeFileSync(first, "require('assert')(!process.env.AAS_TEST_CANDIDATE_TARBALL)");
    for (const status of [0, 23]) {
      fs.writeFileSync(last, record + `process.exit(${status})`);
      const paths = path.join(directory, "paths");
      fs.writeFileSync(paths, "");
      run(status, 1);
      const archives = fs.readFileSync(paths, "utf8").trim().split("\n");
      assert.deepStrictEqual(archives, [archives[0], archives[0]]);
      assert.ok(!fs.existsSync(path.dirname(archives[0])));
    }
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
