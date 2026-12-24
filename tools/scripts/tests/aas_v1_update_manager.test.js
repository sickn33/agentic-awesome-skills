"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { execute, mcpConfigure } = require("../../lib/aas-v1/cli/main");
const { REQUIRED_RUNTIME_FILES, REQUIRED_BUNDLED_DEPENDENCIES } = require("../../lib/aas-v1/cache/runtime");
const { resolveRelease, checkTree } = require("../../lib/aas-v1/updates/release");
const { smoke } = require("../../lib/aas-v1/updates/manager");

async function fixture(t, host = "claude") {
  const root = await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()), "aas-updates-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const source = path.join(root, "source");
  async function write(name, value) {
    const file = path.join(source, name);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, value);
  }
  async function version(value) {
    await write("package.json", JSON.stringify({ name: "aas_core", version: value,
      bin: { "aas-mcp": "tools/bin/aas-mcp.js" }, bundledDependencies: REQUIRED_BUNDLED_DEPENDENCIES }));
  }
  for (const name of REQUIRED_RUNTIME_FILES) await write(name, "{}");
  for (const name of REQUIRED_BUNDLED_DEPENDENCIES) await write("node_modules/" + name + "/package.json", JSON.stringify({ name }));
  await version("23.1.0");
  const config = path.join(root, "config");
  const options = { host, scope: "user", config, "cache-root": path.join(root, "cache"), "backup-dir": path.join(root, "backups") };
  const configure = { ...options, "source-root": source };
  const preview = await mcpConfigure(configure);
  await mcpConfigure({ ...configure, approve: preview.approvalDigest });
  const original = await fs.readFile(config, "utf8");
  await version("23.2.0");
  const args = ["update", ...Object.entries(options).flatMap(([k, v]) => ["--" + k, v])];
  const dependencies = {
    checkLatest: async () => ({ version: "23.2.0", level: "ordinary", highlights: [], skillCount: 3925,
      url: "https://github.com/sickn33/agentic-awesome-skills/releases/tag/v23.2.0" }),
    resolveRelease: async () => "b".repeat(40),
    withRelease: async (_, __, use) => use(source),
    smoke: async () => {},
  };
  return { root, config, original, args, dependencies };
}

for (const host of ["codex", "claude"]) test("host-bound preview and consent: " + host, async t => {
  const { config, original, args, dependencies } = await fixture(t, host);
  const plan = await execute(args, dependencies);
  assert.equal(plan.status, "approvalRequired");
  assert.equal(await fs.readFile(config, "utf8"), original);
  const approved = [...args, "--approve", plan.approvalDigest];
  const changed = [...approved];
  changed[changed.indexOf("--backup-dir") + 1] += "-other";
  await assert.rejects(execute(changed, dependencies), { code: "AAS_ADAPTER_APPROVAL_MISMATCH" });
  await assert.rejects(execute(approved, { ...dependencies, resolveRelease: async () => "a".repeat(40) }),
    { code: "AAS_ADAPTER_APPROVAL_MISMATCH" });
  const updated = await execute(approved, dependencies);
  assert.equal(await fs.readFile(updated.backupPath, "utf8"), original);
  assert.match(await fs.readFile(config, "utf8"), /23\.2\.0/);
  await assert.rejects(execute(approved, dependencies), { code: "AAS_ADAPTER_APPROVAL_MISMATCH" });
});

test("smoke rollback preserves concurrent edits", async t => {
  const { config, original, args, dependencies } = await fixture(t);
  for (const concurrent of [false, true]) {
    const plan = await execute(args, dependencies);
    dependencies.smoke = async () => {
      if (concurrent) await fs.writeFile(config, "concurrent");
      throw new Error("failed");
    };
    await assert.rejects(execute([...args, "--approve", plan.approvalDigest], dependencies),
      { code: concurrent ? "AAS_UPDATE_MANUAL_RECOVERY" : "AAS_UPDATE_ROLLED_BACK" });
    assert.equal(await fs.readFile(config, "utf8"), concurrent ? "concurrent" : original);
  }
});

test("reject pins, downgrades, ambiguous options and invalid official metadata", async t => {
  const { config, original, args, dependencies } = await fixture(t);
  dependencies.checkLatest = async () => ({ version: "23.0.0" });
  assert.equal((await execute(args, dependencies)).status, "upToDate");
  await assert.rejects(execute([...args, "--check"], dependencies));
  const parsed = JSON.parse(original);
  parsed.mcpServers.aas.args.push("--catalog-digest", "sha256-" + "0".repeat(64));
  await fs.writeFile(config, JSON.stringify(parsed));
  await assert.rejects(execute(args, dependencies), { code: "AAS_UPDATE_MANAGED_HOST_REQUIRED" });
  await assert.rejects(resolveRelease("23.2.0", async () => ({ tag_name: "v23.2.0", prerelease: true })));
  assert.throws(() => checkTree("120000 blob " + "1".repeat(40) + " 42\tskills/link\0"));
});

test("real MCP initialization and tool discovery", () => smoke([require.resolve("../../bin/aas-mcp")]));

test("real CLI and stdio share an opt-in cache, never reflecting highlights into MCP", async t => {
  const { spawnSync } = require("node:child_process");
  const notices = require("../../lib/aas-v1/updates/notices");
  const home = await fs.mkdtemp(path.join(os.tmpdir(), "aas-notice-client-"));
  t.after(() => fs.rm(home, { recursive: true, force: true }));
  const env = { ...process.env, HOME: home, USERPROFILE: home };
  const entry = require.resolve("../../bin/aas-mcp");
  const input = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize",
    params: { protocolVersion: "2025-06-18", capabilities: {} } }) + "\n";
  const initialize = () => {
    const child = spawnSync(process.execPath, [entry], { env, input, encoding: "utf8", timeout: 15000 });
    assert.equal(child.status, 0, child.stderr);
    assert.ok(!child.stdout.includes("untrusted text"));
    return JSON.parse(child.stdout).result._meta["aaskills.tech/update"];
  };
  assert.equal(initialize(), undefined);
  assert.deepEqual(await fs.readdir(home), []);
  const version = require("../../../package.json").version;
  if (!notices.isNewer("999999999.0.0", version)) return;
  notices.setEnabled(true, { home });
  const latest = { version: "999999999.0.0", level: "critical", skillCount: 1, highlights: ["untrusted text"],
    url: "https://github.com/sickn33/agentic-awesome-skills/releases/tag/v999999999.0.0" };
  await notices.periodicCheck(version, { home, fetcher: async () => Buffer.from(JSON.stringify(latest)) });
  assert.deepEqual(initialize(), { version: latest.version, level: latest.level, url: latest.url });
  const cli = (...args) => spawnSync(process.execPath, [require.resolve("../../bin/aas"), ...args],
    { env, encoding: "utf8", timeout: 15000 });
  assert.match(cli("help").stderr, /999999999\.0\.0/);
  assert.equal(cli("help").stderr, "");
  assert.equal(cli("update", "--notifications", "off").status, 0);
  assert.equal(initialize(), undefined);
  assert.equal(notices.consumeNotice(version, { home }), null);
});

test("reject a concurrent config change during approved download", async t => {
  const { config, args, dependencies } = await fixture(t);
  const plan = await execute(args, dependencies);
  const download = dependencies.withRelease;
  dependencies.withRelease = async (...params) => {
    await fs.appendFile(config, "  ");
    return download(...params);
  };
  await assert.rejects(execute([...args, "--approve", plan.approvalDigest], dependencies),
    { code: "AAS_ADAPTER_CONFIG_CHANGED" });
  assert.ok((await fs.readFile(config, "utf8")).endsWith("  "));
});
