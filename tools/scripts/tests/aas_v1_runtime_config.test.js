"use strict";

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const zlib = require("node:zlib");
const { spawnSync } = require("node:child_process");
const core = require("../../lib/aas-v1");
const { packCandidateTarball, readCandidateTarball } = require("./run-test-suite");
const { mcpBackupCleanup, mcpConfigure } = require("../../lib/aas-v1/cli/main");

function octal(value, length) {
  const encoded = value.toString(8).padStart(length - 1, "0");
  return `${encoded}\0`;
}

function tar(entries) {
  const blocks = [];
  for (const [name, value] of entries) {
    const bytes = Buffer.from(value);
    const header = Buffer.alloc(512);
    header.write(name, 0, 100, "utf8");
    header.write(octal(0o644, 8), 100, 8, "ascii");
    header.write(octal(0, 8), 108, 8, "ascii");
    header.write(octal(0, 8), 116, 8, "ascii");
    header.write(octal(bytes.length, 12), 124, 12, "ascii");
    header.write(octal(0, 12), 136, 12, "ascii");
    header.fill(0x20, 148, 156);
    header[156] = "0".charCodeAt(0);
    header.write("ustar\0", 257, 6, "ascii");
    header.write("00", 263, 2, "ascii");
    let checksum = 0;
    for (const byte of header) checksum += byte;
    header.write(`${checksum.toString(8).padStart(6, "0")}\0 `, 148, 8, "ascii");
    blocks.push(header, bytes, Buffer.alloc((512 - (bytes.length % 512)) % 512));
  }
  blocks.push(Buffer.alloc(1024));
  return zlib.gzipSync(Buffer.concat(blocks));
}

function releaseFixture(extraEntries = []) {
  const packageJson = JSON.stringify({
    name: "agentic-awesome-skills",
    version: "14.6.0",
    bin: { "agentic-awesome-skills": "tools/bin/install.js", aas: "tools/bin/aas.js", "aas-mcp": "tools/bin/aas-mcp.js" },
    bundledDependencies: ["ajv", "sanitize-filename", "yaml"],
  });
  const archive = tar([
    ...extraEntries,
    ["package/package.json", packageJson],
    ["package/tools/bin/aas-mcp.js", "#!/usr/bin/env node\nrequire('../lib/aas-v1/mcp');\n"],
    ["package/tools/lib/aas-v1/index.js", "module.exports = {};\n"],
    ["package/data/aas-v1/catalog-manifest.v1.json", "{}\n"],
    ["package/data/catalog.json", '{"skills":[]}\n'],
    ["package/data/plugin-compatibility.json", '{"skills":[]}\n'],
    ["package/skills_index.json", "[]\n"],
    ["package/node_modules/ajv/package.json", '{"name":"ajv","version":"8.20.0"}\n'],
    ["package/node_modules/sanitize-filename/package.json", '{"name":"sanitize-filename","version":"1.6.4"}\n'],
    ["package/node_modules/yaml/package.json", '{"name":"yaml","version":"2.9.0"}\n'],
  ]);
  const integrity = `sha512-${crypto.createHash("sha512").update(archive).digest("base64")}`;
  const tarballUrl = "https://registry.npmjs.org/agentic-awesome-skills/-/agentic-awesome-skills-14.6.0.tgz";
  const metadataUrl = "https://registry.npmjs.org/agentic-awesome-skills/14.6.0";
  const metadata = Buffer.from(JSON.stringify({ name: "agentic-awesome-skills", version: "14.6.0", dist: { integrity, tarball: tarballUrl } }));
  const fetcher = async (url, maximumBytes) => {
    if (url === metadataUrl) return metadata;
    if (url === tarballUrl) {
      assert.equal(maximumBytes, 80 * 1024 * 1024);
      return archive;
    }
    throw new Error(`unexpected URL: ${url}`);
  };
  return { archive, fetcher, integrity };
}

async function temp(t) {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "aas-runtime-config-"));
  t.after(() => fsp.rm(root, { recursive: true, force: true }));
  return root;
}

async function localCheckoutFixture(root) {
  const sourceRoot = path.join(root, "checkout");
  const { entries } = core.cache.parsePackageArchive(releaseFixture().archive);
  const write = async (relative, bytes) => {
    const file = path.join(sourceRoot, relative);
    await fsp.mkdir(path.dirname(file), { recursive: true });
    await fsp.writeFile(file, bytes);
  };
  for (const entry of entries) await write(entry.path.slice("package/".length), entry.bytes);
  return { sourceRoot, write };
}

test("local checkout hashes and promotes only the declared nested and hoisted runtime dependencies", async (t) => {
  const root = await temp(t);
  const { sourceRoot, write } = await localCheckoutFixture(root);
  const metadata = JSON.parse(await fsp.readFile(path.join(sourceRoot, "package.json")));
  metadata.dependencies = { "extra-runtime": "*" };
  metadata.devDependencies = { turbo: "*", parse5: "*" };
  await write("package.json", JSON.stringify(metadata));
  await write("node_modules/ajv/package.json", JSON.stringify({
    dependencies: { "@fixture/nested": "*", yaml: "*" }, bundleDependencies: true, devDependencies: { parse5: "*" },
  }));
  await write("node_modules/ajv/node_modules/@fixture/nested/package.json", JSON.stringify({ dependencies: { "extra-runtime": "*" } }));
  await write("node_modules/extra-runtime/package.json", JSON.stringify({ dependencies: { ajv: "*" } }));
  await write("node_modules/ajv/node_modules/parse5/package.json", "{}");
  await write("node_modules/turbo/package.json", "{}");
  await write("node_modules/parse5/package.json", "{}");
  await write("node_modules/.bin/turbo", "ignored\n");
  await write("unrelated.txt", "ignored\n");
  const cacheRoot = path.join(root, "cache");
  const inspected = await core.cache.inspectLocalRuntimeCheckout({ sourceRoot });
  assert.equal(inspected.version, "14.6.0");
  assert.deepEqual(inspected.provenance, { source: "local-checkout", signaturesPresent: false, attestationsPresent: false });
  const { assets, closureDigest } = core.cache.runtimeRecords(inspected.parsed.entries, inspected.version);
  const hashed = core.canonicalJson({ digestVersion: core.cache.DIGEST_VERSION, assets });
  assert.equal(inspected.integrity, `sha512-${crypto.createHash("sha512").update(hashed).digest("base64")}`);
  assert.equal(inspected.closureDigest, closureDigest);
  assert.equal(fs.existsSync(cacheRoot), false);
  await write("node_modules/turbo/package.json", "ignored change");
  const options = { cacheRoot, sourceRoot, expectedIntegrity: inspected.integrity, expectedClosureDigest: closureDigest };
  const installed = await core.cache.installRuntimeFromCheckout(options);
  assert.equal(installed.status, "promoted");
  const status = await core.cache.runtimeStatus({ cacheRoot, packageVersion: inspected.version, integrity: inspected.integrity, closureDigest });
  assert.equal(status.status, "verified");
  assert.deepEqual(status.identity.provenance, inspected.provenance);
  assert.throws(() => core.cache.validateRuntimeIdentity({
    ...status.identity, provenance: { ...status.identity.provenance, signaturesPresent: true },
  }), { code: "AAS_RUNTIME_IDENTITY_INVALID" });
  const files = status.identity.assets.map((asset) => asset.path);
  assert.ok(files.includes("package/node_modules/extra-runtime/package.json"));
  assert.ok(files.includes("package/node_modules/ajv/node_modules/@fixture/nested/package.json"));
  assert.ok(files.includes("package/node_modules/yaml/package.json"));
  assert.ok(files.every((file) => !/(?:turbo|parse5|unrelated\.txt)/.test(file)));
  assert.equal((await core.cache.installRuntimeFromCheckout(options)).status, "alreadyPresent");
  const unusedCache = path.join(root, "unused-cache");
  await assert.rejects(core.cache.installRuntimeFromCheckout({
    ...options, cacheRoot: unusedCache, expectedClosureDigest: core.sha256("wrong"),
  }), { code: "AAS_RUNTIME_RELEASE_CHANGED" });
  await write("tools/bin/aas-mcp.js", "changed\n");
  await assert.rejects(core.cache.installRuntimeFromCheckout({
    cacheRoot: unusedCache, sourceRoot, expectedIntegrity: inspected.integrity,
  }), { code: "AAS_RUNTIME_RELEASE_CHANGED" });
  assert.equal(fs.existsSync(unusedCache), false);
});

test("local checkout rejects invalid metadata, incomplete dependencies, oversized assets, and links", async (t) => {
  const root = await temp(t);
  const { sourceRoot, write } = await localCheckoutFixture(root);
  await assert.rejects(core.cache.inspectLocalRuntimeCheckout({ sourceRoot, version: "14.6.1" }), { code: "AAS_RUNTIME_PACKAGE_INVALID" });
  const yaml = path.join(sourceRoot, "node_modules/yaml");
  await fsp.rename(yaml, path.join(root, "yaml"));
  await assert.rejects(core.cache.inspectLocalRuntimeCheckout({ sourceRoot }), { code: "AAS_RUNTIME_DEPENDENCY_CLOSURE_MISSING" });
  await fsp.rename(path.join(root, "yaml"), yaml);
  await write("skills/too-large.md", "");
  const oversized = path.join(sourceRoot, "skills/too-large.md");
  await fsp.truncate(oversized, core.cache.RUNTIME_ARCHIVE_LIMITS.maxSingleFileBytes + 1);
  await assert.rejects(core.cache.inspectLocalRuntimeCheckout({ sourceRoot }), { code: "AAS_ARCHIVE_FILE_LIMIT" });
  await fsp.unlink(oversized);
  if (process.platform !== "win32") {
    await fsp.symlink(path.join(root, "outside"), path.join(sourceRoot, "skills/pdf"));
    await assert.rejects(core.cache.inspectLocalRuntimeCheckout({ sourceRoot }), { code: "AAS_RUNTIME_CHECKOUT_ASSET_UNSAFE" });
    await fsp.unlink(path.join(sourceRoot, "skills/pdf"));
    await fsp.rename(yaml, path.join(root, "yaml"));
    await fsp.symlink(path.join(root, "yaml"), yaml);
    await assert.rejects(core.cache.inspectLocalRuntimeCheckout({ sourceRoot }), { code: "AAS_RUNTIME_CHECKOUT_ASSET_UNSAFE" });
  }
});

test("local checkout corpus headroom applies only to the exact offline path", async (t) => {
  const root = await temp(t);
  const { sourceRoot, write } = await localCheckoutFixture(root);
  const corpus = core.cache.OFFLINE_CORPUS_PATH;
  const corpusPath = path.join(sourceRoot, ...corpus.split("/"));
  await write(corpus, "");
  const oversized = 32 * 1024 * 1024 + 1;
  await fsp.truncate(corpusPath, oversized);
  const inspected = await core.cache.inspectLocalRuntimeCheckout({ sourceRoot });
  const entry = inspected.parsed.entries.find((candidate) => candidate.path === `package/${corpus}`);
  assert.equal(entry.bytes.length, oversized);
  const nearMiss = "data/aas-v1/skill-content.v1.ndjson.bak";
  await write(nearMiss, "");
  await fsp.truncate(path.join(sourceRoot, ...nearMiss.split("/")), oversized);
  await assert.rejects(core.cache.inspectLocalRuntimeCheckout({ sourceRoot }), { code: "AAS_ARCHIVE_FILE_LIMIT" });
  await fsp.unlink(path.join(sourceRoot, ...nearMiss.split("/")));
  await fsp.truncate(corpusPath, core.cache.OFFLINE_CORPUS_MAX_BYTES + 1);
  await assert.rejects(core.cache.inspectLocalRuntimeCheckout({ sourceRoot }), { code: "AAS_ARCHIVE_FILE_LIMIT" });
});

function observeDirectorySyncs(t, sync) {
  const open = fsp.open;
  t.mock.method(fsp, "open", async (file, flags, ...args) => {
    if (flags !== "r") return open(file, flags, ...args);
    return { sync: () => sync(file), close: async () => {} };
  });
}

async function promoteNestedFixture(cacheRoot) {
  const fixture = releaseFixture(Array.from({ length: 10 }, (_, i) =>
    [`package/skills/example-${i}/references/file.md`, "example"]));
  return core.cache.installRuntimeFromRegistry({
    cacheRoot, version: "14.6.0", expectedIntegrity: fixture.integrity, fetcher: fixture.fetcher,
  });
}

test("promotion drains each directory depth before its parents and syncs the version last", async (t) => {
  const root = await temp(t);
  const finished = [];
  let active = 0, peak = 0, activeDepth;
  observeDirectorySyncs(t, async (file) => {
    const depth = file.split(path.sep).length;
    if (active) assert.equal(depth, activeDepth);
    activeDepth = depth;
    peak = Math.max(peak, ++active);
    await new Promise((resolve) => setImmediate(resolve));
    active--;
    finished.push(file);
  });
  const { targetPath } = await promoteNestedFixture(path.join(root, "cache"));
  assert.equal(peak, 4);
  assert.equal(finished.at(-1), path.dirname(targetPath));
  assert.match(path.basename(finished.at(-2)), /^\.stage-/);
  assert.equal(finished.filter((file) => path.basename(file) === "references").length, 10);
  assert.equal(new Set(finished).size, finished.length);
  for (const [index, file] of finished.slice(0, -1).entries()) {
    assert.ok(finished.indexOf(path.dirname(file)) > index);
  }
});

test("directory sync failure drains siblings before removing staging and skips promotion", async (t) => {
  const root = await temp(t);
  const cacheRoot = path.join(root, "cache");
  let started = 0, drained = 0;
  observeDirectorySyncs(t, async (file) => {
    if (++started === 1) throw new Error("directory sync failed");
    await new Promise((resolve) => setImmediate(resolve));
    await fsp.access(file);
    drained++;
  });
  await assert.rejects(promoteNestedFixture(cacheRoot), /directory sync failed/);
  assert.equal(started, 4);
  assert.equal(drained, 3);
  assert.deepEqual(await fsp.readdir(root), []);
});

test("runtime promotion is content addressed, verifies every cached byte, and is idempotent", async (t) => {
  const root = await temp(t);
  const cacheRoot = path.join(root, "cache");
  const fixture = releaseFixture();
  const installed = await core.cache.installRuntimeFromRegistry({ cacheRoot, version: "14.6.0", expectedIntegrity: fixture.integrity, fetcher: fixture.fetcher });
  assert.equal(installed.status, "promoted");
  assert.deepEqual(Object.keys(installed.runtimeIdentity), ["package", "version", "integrity", "closureDigest"]);
  assert.match(installed.targetPath, new RegExp(`/runtimes/14\\.6\\.0/${core.cache.filesystemSafeIntegrityKey(fixture.integrity)}$`));
  const status = await core.cache.runtimeStatus({ cacheRoot, packageVersion: "14.6.0", integrity: fixture.integrity, closureDigest: installed.runtimeIdentity.closureDigest });
  assert.equal(status.status, "verified");
  const again = await core.cache.installRuntimeFromRegistry({ cacheRoot, version: "14.6.0", expectedIntegrity: fixture.integrity, fetcher: fixture.fetcher });
  assert.equal(again.status, "alreadyPresent");
  await fsp.appendFile(core.cache.runtimeMcpPath({ cacheRoot, packageVersion: "14.6.0", integrity: fixture.integrity }), "tamper");
  assert.equal((await core.cache.runtimeStatus({ cacheRoot, packageVersion: "14.6.0", integrity: fixture.integrity })).status, "invalid");
});

test("runtime promotion creates a private cache root under a normal user configuration directory", async (t) => {
  const root = await temp(t);
  const configDirectory = path.join(root, "user-config");
  await fsp.mkdir(configDirectory, { mode: 0o755 });
  await fsp.chmod(configDirectory, 0o755);
  const cacheRoot = path.join(configDirectory, "aas-cache");
  const fixture = releaseFixture();
  const installed = await core.cache.installRuntimeFromRegistry({
    cacheRoot,
    version: "14.6.0",
    expectedIntegrity: fixture.integrity,
    fetcher: fixture.fetcher,
  });
  assert.equal(installed.status, "promoted");
  if (process.platform !== "win32") assert.equal((await fsp.stat(cacheRoot)).mode & 0o777, 0o700);
});

test("runtime promotion rejects an existing non-private cache root", async (t) => {
  if (process.platform === "win32") return;
  const root = await temp(t);
  const cacheRoot = path.join(root, "cache");
  await fsp.mkdir(cacheRoot, { mode: 0o755 });
  await fsp.chmod(cacheRoot, 0o755);
  const fixture = releaseFixture();
  await assert.rejects(
    core.cache.installRuntimeFromRegistry({
      cacheRoot,
      version: "14.6.0",
      expectedIntegrity: fixture.integrity,
      fetcher: fixture.fetcher,
    }),
    (error) => error.code === "AAS_RUNTIME_DIRECTORY_UNSAFE",
  );
});

test("runtime promotion rejects a missing cache root under a group or world writable parent", async (t) => {
  if (process.platform === "win32") return;
  const root = await temp(t);
  const sharedParent = path.join(root, "shared-config");
  await fsp.mkdir(sharedParent, { mode: 0o777 });
  await fsp.chmod(sharedParent, 0o777);
  const fixture = releaseFixture();
  await assert.rejects(
    core.cache.installRuntimeFromRegistry({
      cacheRoot: path.join(sharedParent, "aas-cache"),
      version: "14.6.0",
      expectedIntegrity: fixture.integrity,
      fetcher: fixture.fetcher,
    }),
    (error) => error.code === "AAS_RUNTIME_DIRECTORY_UNSAFE",
  );
});

test("runtime promotion rejects a private parent beneath a replaceable ancestor", async (t) => {
  if (process.platform === "win32") return;
  const root = await temp(t);
  const sharedAncestor = path.join(root, "shared");
  const privateParent = path.join(sharedAncestor, "mine");
  await fsp.mkdir(privateParent, { recursive: true, mode: 0o700 });
  await fsp.chmod(sharedAncestor, 0o777);
  await fsp.chmod(privateParent, 0o700);
  const fixture = releaseFixture();
  await assert.rejects(
    core.cache.installRuntimeFromRegistry({
      cacheRoot: path.join(privateParent, "aas-cache"),
      version: "14.6.0",
      expectedIntegrity: fixture.integrity,
      fetcher: fixture.fetcher,
    }),
    (error) => error.code === "AAS_RUNTIME_DIRECTORY_UNSAFE",
  );
});

test("the packed runtime launches MCP from an isolated verified dependency closure", async (t) => {
  const root = await temp(t);
  const repoRoot = path.resolve(__dirname, "../../..");
  const candidate = process.env.AAS_TEST_CANDIDATE_TARBALL
    ? { archivePath: process.env.AAS_TEST_CANDIDATE_TARBALL, digest: process.env.AAS_TEST_CANDIDATE_TARBALL_SHA256 }
    : packCandidateTarball(repoRoot, root);
  const archive = readCandidateTarball(candidate.archivePath, candidate.digest);
  const integrity = `sha512-${crypto.createHash("sha512").update(archive).digest("base64")}`;
  const { name: packageName, version: packageVersion } = require(path.join(repoRoot, "package.json"));
  const tarballUrl = `https://registry.npmjs.org/${packageName}/-/${packageName}-${packageVersion}.tgz`;
  const metadataUrl = `https://registry.npmjs.org/${packageName}/${packageVersion}`;
  const fetcher = async (url) => {
    if (url === metadataUrl) return Buffer.from(JSON.stringify({
      name: packageName,
      version: packageVersion,
      dist: { integrity, tarball: tarballUrl },
    }));
    if (url === tarballUrl) return archive;
    throw new Error(`unexpected URL: ${url}`);
  };
  const cacheRoot = path.join(root, "isolated-cache");
  const installed = await core.cache.installRuntimeFromRegistry({
    cacheRoot,
    version: packageVersion,
    expectedIntegrity: integrity,
    fetcher,
  });
  const mcpPath = core.cache.runtimeMcpPath({ cacheRoot, packageVersion, integrity });
  const runtimeStatus = await core.cache.runtimeStatus({ cacheRoot, packageVersion, integrity });
  assert.equal(runtimeStatus.status, "verified");
  assert.ok(runtimeStatus.identity.assets.some((asset) => asset.path.startsWith("package/node_modules/ajv/")));
  assert.ok(runtimeStatus.identity.assets.some((asset) => asset.path.startsWith("package/skills/")));
  assert.ok(runtimeStatus.identity.assets.every((asset) => !asset.path.startsWith("package/docs/")));
  const request = `${JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-11-25",
      capabilities: {},
      clientInfo: { name: "isolated-runtime-test", version: "1" },
    },
  })}\n`;
  const launched = spawnSync(process.execPath, [mcpPath, "--cache-root", cacheRoot], {
    cwd: root,
    input: request,
    encoding: "utf8",
    env: { ...process.env, NODE_PATH: "" },
    maxBuffer: 2 * 1024 * 1024,
  });
  assert.equal(launched.status, 0, launched.stderr);
  const response = JSON.parse(launched.stdout.trim());
  assert.equal(response.result.protocolVersion, core.protocolVersion);
  assert.equal(response.result._meta.catalogDigest, core.loadBundledCatalog({ root: repoRoot }).digest);
  assert.equal(installed.runtimeIdentity.closureDigest.startsWith("sha256-"), true);
});

test("mcp configure previews without writes, binds exact approval, then configures the cached runtime", async (t) => {
  const root = await temp(t);
  const cacheRoot = path.join(root, "cache");
  const config = path.join(root, ".mcp.json");
  const backups = path.join(root, "backups");
  await fsp.writeFile(config, '{"secret":"never-print","mcpServers":{}}\n', { mode: 0o600 });
  const fixture = releaseFixture();
  const options = { host: "claude", scope: "user", config, "cache-root": cacheRoot, "backup-dir": backups, version: "14.6.0" };
  const preview = await mcpConfigure(options, { fetcher: fixture.fetcher });
  assert.equal(preview.status, "approvalRequired");
  assert.equal(fs.existsSync(cacheRoot), false);
  assert.equal(fs.existsSync(backups), false);
  const serialized = JSON.stringify(preview);
  assert.ok(!serialized.includes("never-print"));
  assert.ok(!serialized.includes(config));
  assert.ok(!serialized.includes(cacheRoot));
  await assert.rejects(mcpConfigure({ ...options, approve: core.sha256("wrong") }, { fetcher: fixture.fetcher }), (error) => error.code === "AAS_ADAPTER_APPROVAL_MISMATCH");
  assert.equal(fs.existsSync(cacheRoot), false);
  const configured = await mcpConfigure({ ...options, approve: preview.approvalDigest }, { fetcher: fixture.fetcher });
  assert.equal(configured.status, "configured");
  assert.equal(configured.runtime.integrity, fixture.integrity);
  const parsed = JSON.parse(await fsp.readFile(config, "utf8"));
  assert.equal(parsed.secret, "never-print");
  assert.equal(parsed.mcpServers.aas.command, process.execPath);
  assert.deepEqual(parsed.mcpServers.aas.args, [core.cache.runtimeMcpPath({ cacheRoot, packageVersion: "14.6.0", integrity: fixture.integrity }), "--cache-root", cacheRoot]);
  assert.deepEqual(parsed.mcpServers.aas.env, {});
  assert.equal((await fsp.stat(backups)).mode & 0o777, 0o700);
});

test("mcp configure can bind an already verified runtime without registry access", async (t) => {
  const root = await temp(t);
  const cacheRoot = path.join(root, "cache");
  const config = path.join(root, ".mcp.json");
  await fsp.writeFile(config, '{"mcpServers":{}}\n', { mode: 0o600 });
  const fixture = releaseFixture();
  const installed = await core.cache.installRuntimeFromRegistry({
    cacheRoot,
    version: "14.6.0",
    expectedIntegrity: fixture.integrity,
    fetcher: fixture.fetcher,
  });
  let fetchAttempts = 0;
  const noNetwork = async () => {
    fetchAttempts += 1;
    throw new Error("registry access is forbidden for an explicitly pinned cached runtime");
  };
  const options = {
    host: "claude",
    scope: "project",
    config,
    "cache-root": cacheRoot,
    "backup-dir": path.join(root, "backups"),
    version: "14.6.0",
    "runtime-integrity": fixture.integrity,
    "runtime-closure-digest": installed.runtimeIdentity.closureDigest,
  };
  const preview = await mcpConfigure(options, { fetcher: noNetwork });
  assert.equal(preview.status, "approvalRequired");
  assert.deepEqual(preview.runtime, installed.runtimeIdentity);
  const configured = await mcpConfigure({ ...options, approve: preview.approvalDigest }, { fetcher: noNetwork });
  assert.equal(configured.status, "configured");
  assert.equal(configured.runtimeCacheStatus, "verified");
  assert.deepEqual(configured.runtime, installed.runtimeIdentity);
  assert.equal(fetchAttempts, 0);
  const parsed = JSON.parse(await fsp.readFile(config, "utf8"));
  assert.deepEqual(parsed.mcpServers.aas.args, [
    core.cache.runtimeMcpPath({ cacheRoot, packageVersion: "14.6.0", integrity: fixture.integrity }),
    "--cache-root",
    cacheRoot,
  ]);
});

test("mcp configure fails closed on incomplete, missing, or changed cached runtime identity", async (t) => {
  const root = await temp(t);
  const cacheRoot = path.join(root, "cache");
  const config = path.join(root, ".mcp.json");
  const initialConfig = '{"mcpServers":{}}\n';
  await fsp.writeFile(config, initialConfig, { mode: 0o600 });
  const fixture = releaseFixture();
  const base = { host: "claude", scope: "project", config, "cache-root": cacheRoot, version: "14.6.0" };
  await assert.rejects(
    mcpConfigure({ ...base, "runtime-integrity": fixture.integrity }),
    (error) => error.code === "AAS_CLI_RUNTIME_IDENTITY_INCOMPLETE",
  );
  await assert.rejects(
    mcpConfigure({ ...base, "runtime-closure-digest": core.sha256("missing") }),
    (error) => error.code === "AAS_CLI_RUNTIME_IDENTITY_INCOMPLETE",
  );
  await assert.rejects(
    mcpConfigure({ ...base, "runtime-integrity": fixture.integrity, "runtime-closure-digest": core.sha256("missing") }),
    (error) => error.code === "AAS_RUNTIME_NOT_VERIFIED" && error.details.status === "missing",
  );
  const installed = await core.cache.installRuntimeFromRegistry({
    cacheRoot,
    version: "14.6.0",
    expectedIntegrity: fixture.integrity,
    fetcher: fixture.fetcher,
  });
  const options = {
    ...base,
    "runtime-integrity": fixture.integrity,
    "runtime-closure-digest": installed.runtimeIdentity.closureDigest,
  };
  const preview = await mcpConfigure(options);
  await fsp.appendFile(core.cache.runtimeMcpPath({ cacheRoot, packageVersion: "14.6.0", integrity: fixture.integrity }), "tamper");
  await assert.rejects(
    mcpConfigure({ ...options, approve: preview.approvalDigest }),
    (error) => error.code === "AAS_RUNTIME_NOT_VERIFIED" && error.details.status === "invalid",
  );
  assert.equal(await fsp.readFile(config, "utf8"), initialConfig);
});

test("mcp configure rejects relative machine paths and a registry identity change", async (t) => {
  const root = await temp(t);
  const config = path.join(root, "config.toml");
  await fsp.writeFile(config, "");
  const fixture = releaseFixture();
  await assert.rejects(mcpConfigure({ host: "codex", scope: "project", config: "config.toml", "cache-root": path.join(root, "cache") }, { fetcher: fixture.fetcher }), (error) => error.code === "AAS_CLI_ABSOLUTE_PATH_REQUIRED");
  await assert.rejects(core.cache.installRuntimeFromRegistry({ cacheRoot: path.join(root, "cache"), version: "14.6.0", expectedIntegrity: `sha512-${Buffer.alloc(64).toString("base64")}`, fetcher: fixture.fetcher }), (error) => error.code === "AAS_RUNTIME_RELEASE_CHANGED");
  assert.equal(fs.existsSync(path.join(root, "cache")), false);
});

test("backup cleanup has a path-redacted exact approval and preserves retained records", async (t) => {
  const root = await temp(t);
  const cacheRoot = path.join(root, "cache");
  const config = path.join(root, ".mcp.json");
  const backups = path.join(root, "backups");
  await fsp.writeFile(config, '{"mcpServers":{}}\n', { mode: 0o600 });
  const fixture = releaseFixture();
  const options = { host: "claude", scope: "user", config, "cache-root": cacheRoot, "backup-dir": backups, version: "14.6.0" };
  let preview = await mcpConfigure(options, { fetcher: fixture.fetcher });
  await mcpConfigure({ ...options, approve: preview.approvalDigest }, { fetcher: fixture.fetcher });
  await fsp.writeFile(config, '{"mcpServers":{},"changed":true}\n', { mode: 0o600 });
  preview = await mcpConfigure(options, { fetcher: fixture.fetcher });
  await mcpConfigure({ ...options, approve: preview.approvalDigest }, { fetcher: fixture.fetcher });
  const cleanupOptions = { config, "backup-dir": backups, keep: "1" };
  const cleanupPreview = await mcpBackupCleanup(cleanupOptions);
  assert.equal(cleanupPreview.removeCount, 1);
  assert.ok(!JSON.stringify(cleanupPreview).includes(config));
  await assert.rejects(mcpBackupCleanup({ ...cleanupOptions, approve: core.sha256("wrong") }), (error) => error.code === "AAS_ADAPTER_APPROVAL_MISMATCH");
  await fsp.writeFile(config, '{"mcpServers":{},"changed":2}\n', { mode: 0o600 });
  preview = await mcpConfigure(options, { fetcher: fixture.fetcher });
  await mcpConfigure({ ...options, approve: preview.approvalDigest }, { fetcher: fixture.fetcher });
  await assert.rejects(mcpBackupCleanup({ ...cleanupOptions, approve: cleanupPreview.approvalDigest }), (error) => error.code === "AAS_ADAPTER_APPROVAL_MISMATCH");
  const freshCleanup = await mcpBackupCleanup(cleanupOptions);
  const cleaned = await mcpBackupCleanup({ ...cleanupOptions, approve: freshCleanup.approvalDigest });
  assert.equal(cleaned.removedCount, 2);
  assert.equal(cleaned.retained, 1);
});

test("runtime discovery verifies bytes, rejects ambiguity, and never downloads or writes", async (t) => {
  const root = await temp(t);
  const cacheRoot = path.join(root, "cache");
  const options = { cacheRoot, packageVersion: "14.6.0" };
  assert.equal(await core.cache.resolveUniqueRuntime(options), null);
  assert.equal(fs.existsSync(cacheRoot), false);
  const fixture = releaseFixture();
  const installed = await core.cache.installRuntimeFromRegistry({ cacheRoot, version: "14.6.0", fetcher: fixture.fetcher });
  assert.deepEqual((await core.cache.resolveUniqueRuntime(options)).runtimeIdentity, installed.runtimeIdentity);
  assert.equal(await core.cache.resolveUniqueRuntime({ ...options, packageVersion: "14.7.0" }), null);
  // A second content-addressed identity is deliberately ambiguous, even for the same payload.
  const secondIntegrity = `sha256-${crypto.createHash("sha256").update(fixture.archive).digest("base64")}`;
  await core.cache.promoteRuntime({ cacheRoot, release: {
    version: "14.6.0", integrity: secondIntegrity,
    provenance: { registryOrigin: "https://registry.npmjs.org", signaturesPresent: false, attestationsPresent: false },
  }, parsed: core.cache.parsePackageArchive(fixture.archive, { limits: core.cache.RUNTIME_ARCHIVE_LIMITS }) });
  await assert.rejects(core.cache.resolveUniqueRuntime(options), { code: "AAS_RUNTIME_RESOLVER_AMBIGUOUS" });
  const secondPath = core.cache.runtimeCachePath({ ...options, integrity: secondIntegrity });
  await fsp.appendFile(path.join(secondPath, "package", "skills_index.json"), "tampered");
  assert.deepEqual((await core.cache.resolveUniqueRuntime(options)).runtimeIdentity, installed.runtimeIdentity);
  await fsp.appendFile(path.join(installed.targetPath, "package", "skills_index.json"), "tampered");
  assert.equal(await core.cache.resolveUniqueRuntime(options), null);
  for (let index = 0; index < 63; index++) await fsp.mkdir(path.join(path.dirname(secondPath), `ignored-${index}`));
  await assert.rejects(core.cache.resolveUniqueRuntime(options), { code: "AAS_RUNTIME_RESOLVER_LIMIT" });
});

test("the current full checkout fits without relaxing downloaded archive limits", async () => {
  const inspected = await core.cache.inspectLocalRuntimeCheckout({ sourceRoot: path.resolve(__dirname, "../../..") });
  assert.ok(inspected.parsed.entries.some(entry => entry.path === "package/skills/brainstorming/SKILL.md"));
  assert.equal(core.cache.MAX_CHECKOUT_PATHS, 40_000);
  assert.equal(core.cache.RUNTIME_ARCHIVE_LIMITS.maxEntries, 20_000);
  assert.equal(core.cache.RUNTIME_ARCHIVE_LIMITS.maxExpandedTotalBytes, 192 * 1024 * 1024);
});

test("runtime archive entry budget admits catalog growth and rejects excess", () => {
  const limit = core.cache.RUNTIME_ARCHIVE_LIMITS.maxEntries;
  const entries = Array.from({ length: limit }, (_, i) => [`package/skills/fixture-${i}/SKILL.md`, "x"]);
  const limits = { ...core.cache.RUNTIME_ARCHIVE_LIMITS, maxCompressionRatio: 10000 };
  assert.doesNotThrow(() => core.cache.parsePackageArchive(tar(entries), { limits }));
  entries.push(["package/skills/excess/SKILL.md", "x"]);
  assert.throws(() => core.cache.parsePackageArchive(tar(entries), { limits }), { code: "AAS_ARCHIVE_ENTRY_LIMIT" });
});

test("runtime promotion rejects pre-existing private descendants below a replaceable ancestor", { skip: process.platform === "win32" }, async (t) => {
  const root = await temp(t);
  const shared = path.join(root, "shared");
  const cacheRoot = path.join(shared, "private", "cache");
  await fsp.mkdir(path.join(cacheRoot, "runtimes", "14.6.0"), { recursive: true, mode: 0o700 });
  await fsp.chmod(shared, 0o777);
  const fixture = releaseFixture();
  await assert.rejects(core.cache.installRuntimeFromRegistry({
    cacheRoot, version: "14.6.0", expectedIntegrity: fixture.integrity, fetcher: fixture.fetcher,
  }), error => error.code === "AAS_RUNTIME_DIRECTORY_UNSAFE");
});

test("runtime reuse and explicit status reject ancestry made replaceable after installation", { skip: process.platform === "win32" }, async (t) => {
  const root = await temp(t);
  const shared = path.join(root, "shared");
  await fsp.mkdir(shared, { mode: 0o700 });
  const cacheRoot = path.join(shared, "cache");
  const fixture = releaseFixture();
  await core.cache.installRuntimeFromRegistry({ cacheRoot, version: "14.6.0", expectedIntegrity: fixture.integrity, fetcher: fixture.fetcher });
  await fsp.chmod(shared, 0o777);
  const status = await core.cache.runtimeStatus({ cacheRoot, packageVersion: "14.6.0", integrity: fixture.integrity });
  assert.equal(status.status, "invalid");
  assert.equal(status.error.code, "AAS_RUNTIME_DIRECTORY_UNSAFE");
  await assert.rejects(core.cache.installRuntimeFromRegistry({
    cacheRoot, version: "14.6.0", expectedIntegrity: fixture.integrity, fetcher: fixture.fetcher,
  }), error => error.code === "AAS_RUNTIME_EXISTING_INVALID");
});
