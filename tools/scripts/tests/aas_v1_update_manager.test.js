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
  await write("tools/bin/aas.js", 'console.log(JSON.stringify({ok:true,status:"help",commands:[]}));');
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
  assert.equal(updated.runtimeCanUpdate, false);
  assert.equal(updated.cli, require.resolve("../../bin/aas"));
  assert.notEqual(updated.cli, updated.runtimeCli);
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

test("MCP-only launches refresh once without waiting for a slow response", async t => {
  const { spawn } = require("node:child_process");
  const { promisify } = require("node:util");
  const { setTimeout: delay } = require("node:timers/promises");
  const home = await fs.mkdtemp(path.join(os.tmpdir(), "aas-launch-"));
  const file = name => path.join(home, name);
  t.after(() => fs.rm(home, { recursive: true, force: true }));
  const hook = file("mock.cjs");
  const notices = require("../../lib/aas-v1/updates/notices");
  const current = require("../../../package.json").version;
  if (!notices.isNewer("999999999.0.0", current)) return;
  await fs.writeFile(hook, `
    const fs = require("node:fs");
    const path = require("node:path");
    require("node:https").get = (url, opts, respond) => {
      fs.appendFileSync(path.join(__dirname, "requests"), url.href + "\\n");
      const timer = setInterval(() => {
        if (!fs.existsSync(path.join(__dirname, "release"))) return;
        clearInterval(timer);
        const body = JSON.stringify({version:"999999999.0.0", skillCount:1, level:"critical",
          highlights:[], url:"https://github.com/sickn33/agentic-awesome-skills/releases/tag/v999999999.0.0"});
        const response = require("node:stream").Readable.from([Buffer.from(body)]);
        respond(Object.assign(response, {statusCode:200, headers:{}}));
      }, 20);
      return Object.assign(new (require("node:events").EventEmitter)(), {destroy:()=>clearInterval(timer)});
    };
  `);
  const env = { ...process.env, HOME: home, USERPROFILE: home, NODE_OPTIONS: "--require " + JSON.stringify(hook) };
  const exec = promisify(require("node:child_process").execFile);
  const preference = value => exec(process.execPath, [require.resolve("../../bin/aas"), "update", "--notifications", value], { env });
  const start = () => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [require.resolve("../../bin/aas-mcp")], { env, timeout: 5000 });
    let text = "";
    child.stdout.on("data", chunk => { text += chunk; });
    child.on("error", reject);
    child.on("close", code => {
      try {
        assert.equal(code, 0);
        const [init, list] = text.trim().split("\n").map(line => JSON.parse(line));
        assert.ok(list.result.tools.some(tool => tool.name === "search_skills"));
        resolve(init.result._meta["aaskills.tech/update"]);
      } catch (error) { reject(error); }
    });
    child.stdin.end([
      { id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {} } },
      { method: "notifications/initialized", params: {} },
      { id: 2, method: "tools/list", params: {} },
    ].map(request => JSON.stringify({ jsonrpc: "2.0", ...request })).join("\n") + "\n");
  });
  // Simulate consent saved yesterday. No CLI calls between MCP launches.
  notices.setEnabled(true, { home });
  try {
    assert.deepEqual(await Promise.all([start(), start()]), [undefined, undefined]);
    for (let n = 0; n < 100 && !require("node:fs").existsSync(file("requests")); n++) await delay(25);
    assert.equal(await fs.readFile(file("requests"), "utf8"), notices.NOTICE_URL + "\n");
  } finally { await fs.writeFile(file("release"), ""); }
  for (let n = 0; n < 100 && !notices.readNotice(current, { home }); n++) await delay(25);
  assert.equal((await start()).level, "critical");
  await preference("off");
  assert.equal(await start(), undefined);
  assert.equal(await fs.readFile(file("requests"), "utf8"), notices.NOTICE_URL + "\n");
});

test("the returned cached CLI can check, preview and approve a second upgrade", async t => {
  const { root, config, args, dependencies } = await fixture(t);
  const repo = path.resolve(__dirname, "../../..");
  const source = path.join(root, "source");
  const copy = name => fs.cp(path.join(repo, name), path.join(source, name), { recursive: true });
  for (const name of ["tools/lib/aas-v1", "tools/bin/aas.js", "schemas/aas-v1"]) await copy(name);
  const lock = require("../../../package-lock.json");
  for (const [name, entry] of Object.entries(lock.packages)) {
    if (name && !entry.dev) await copy(name);
  }
  const manifest = require("../../../package.json");
  const version = value => fs.writeFile(path.join(source, "package.json"), JSON.stringify({ ...manifest, version: value }));
  await version("23.2.0");
  const preview = await execute(args, dependencies);
  const first = await execute([...args, "--approve", preview.approvalDigest], dependencies);
  assert.equal(first.runtimeCanUpdate, true);
  assert.equal(first.cli, first.runtimeCli);
  assert.ok(first.cli.startsWith(path.join(root, "cache", "runtimes") + path.sep));

  // Only release transport and the synthetic fixture's MCP process are
  // replaced. Execute the actual cached entry point, installer and adapter.
  await version("23.3.0");
  await fs.writeFile(path.join(source, "tools/bin/aas-mcp.js"), `
    process.stdin.resume();
    console.log(JSON.stringify({id:1,result:{protocolVersion:"2025-06-18",serverInfo:{name:"agentic-awesome-skills"}}}));
    console.log(JSON.stringify({id:2,result:{tools:[{name:"search_skills"}]}}));
  `);
  const hook = path.join(root, "transport.cjs");
  const lib = path.resolve(path.dirname(first.cli), "../lib/aas-v1/updates");
  await fs.writeFile(hook, `
    const lib = ${JSON.stringify(lib)};
    require(lib+"/notices").checkLatest = async () => ({version:"23.3.0",skillCount:1,
      level:"ordinary",highlights:[],url:"https://github.com/sickn33/agentic-awesome-skills/releases/tag/v23.3.0"});
    const release = require(lib+"/release");
    release.resolveRelease = async () => "c".repeat(40);
    release.withRelease = async (_, __, use) => use(${JSON.stringify(source)});
  `);
  const run = async argv => {
    const { stdout } = await require("node:util").promisify(require("node:child_process").execFile)(
      process.execPath, ["-r", hook, first.cli, ...argv], { cwd: root, env: { ...process.env, HOME: root, USERPROFILE: root } });
    return JSON.parse(stdout);
  };
  assert.equal((await run(["update", "--check"])).status, "updateAvailable");
  const next = await run(args);
  assert.equal(next.plan.previous.version, "23.2.0");
  const second = await run([...args, "--approve", next.approvalDigest]);
  assert.equal(second.runtime.version, "23.3.0");
  assert.notEqual(first.cli, second.cli);
  assert.equal(second.runtimeCanUpdate, true);
  assert.match(await fs.readFile(config, "utf8"), /23\.3\.0/);
  assert.match(await fs.readFile(second.backupPath, "utf8"), /23\.2\.0/);
});

test("direct installs require an explicit migration with backup and fresh approval", async t => {
  const { root, config, args, dependencies } = await fixture(t);
  const legacy = path.join(root, ".local/share/aas-mcp/23.1.0/tools/bin/aas-mcp.js");
  await fs.mkdir(path.dirname(legacy), { recursive: true });
  await fs.writeFile(legacy, "legacy runtime");
  const original = JSON.stringify({ unrelated: "preserve", mcpServers: {
    aas: { command: process.execPath, args: [legacy], env: {} },
  } });
  await fs.writeFile(config, original);
  await assert.rejects(execute(args, dependencies), { code: "AAS_UPDATE_MANAGED_HOST_REQUIRED" });
  const migrate = ["mcp", "configure", ...args.slice(1), "--source-root", path.join(root, "source")];
  const preview = await execute(migrate);
  assert.equal(preview.config.exists, true);
  assert.equal(await fs.readFile(config, "utf8"), original);
  await fs.appendFile(config, "\n");
  await assert.rejects(execute([...migrate, "--approve", preview.approvalDigest]), { code: "AAS_ADAPTER_APPROVAL_MISMATCH" });
  const current = await execute(migrate);
  const result = await execute([...migrate, "--approve", current.approvalDigest]);
  assert.equal(result.config.backupCreated, true);
  const backup = (await fs.readdir(path.join(root, "backups"))).find(name => name.endsWith(".bak"));
  assert.equal(await fs.readFile(path.join(root, "backups", backup), "utf8"), original + "\n");
  const migrated = JSON.parse(await fs.readFile(config, "utf8"));
  assert.equal(migrated.unrelated, "preserve");
  assert.notEqual(migrated.mcpServers.aas.args[0], legacy);
  assert.equal(await fs.readFile(legacy, "utf8"), "legacy runtime");
  assert.equal((await execute(args, dependencies)).status, "upToDate");
});

for (const host of ["codex", "claude"]) test(host + " rejects nonstandard entries before fetching or writing", async t => {
  const { root, config, original, args, dependencies } = await fixture(t, host);
  const variants = [];
  if (host === "codex") {
    variants.push(original.replace("[mcp_servers.aas]", "[mcp_servers.other]"),
      original.replace("enabled = true", "enabled = false"),
      original + 'cwd = "/tmp"\n', original + 'env = { MODE = "custom" }\n',
      original + "startup_timeout_sec = 10\n");
  } else {
    const standard = JSON.parse(original).mcpServers.aas;
    const entry = aas => JSON.stringify({ mcpServers: { aas } });
    for (const value of [[], true, false, 1, "", "custom", null, undefined]) {
      variants.push(entry(value), entry({ ...standard, env: value }));
    }
    variants.push(entry({ ...standard, disabled: true }), entry({ ...standard, disabled: false }),
      entry({ ...standard, cwd: "/tmp" }), entry({ ...standard, env: { MODE: "custom" } }),
      entry({ ...standard, ["__proto__"]: false }), entry({ ...standard, env: { ["__proto__"]: false } }));
  }
  let requests = 0;
  dependencies.checkLatest = async () => { requests++; throw new Error("unexpected request"); };
  const inventory = async () => (await fs.readdir(root, { recursive: true })).sort();
  const before = await inventory();
  for (const text of variants) {
    await fs.writeFile(config, text);
    const stat = await fs.stat(config);
    await assert.rejects(execute(args, dependencies), { code: "AAS_UPDATE_MANAGED_HOST_REQUIRED" });
    assert.equal(requests, 0);
    assert.deepEqual(await inventory(), before);
    assert.equal(await fs.readFile(config, "utf8"), text);
    assert.equal((await fs.stat(config)).ino, stat.ino);
  }
});
