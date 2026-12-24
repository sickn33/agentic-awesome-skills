"use strict";

const path = require("node:path");
const { execFile } = require("node:child_process");
const { canonicalJson, sha256 } = require("../canonical-json");
const { protocolVersion } = require("../versions");
const { inspectRegularFile } = require("../adapters/safety");
const { parseCodexText } = require("../adapters/codex");
const { parseJsonAst } = require("../adapters/claude");
const { buildPatch, applyHostConfigPatch } = require("../adapters");
const { hostConfigError } = require("../adapters/errors");
const runtime = require("../cache/runtime");
const release = require("./release");
const notices = require("./notices");
const currentVersion = require("../../../../package.json").version;

function requireManaged(ok) {
  if (!ok) throw hostConfigError("AAS_UPDATE_MANAGED_HOST_REQUIRED", "policy");
}

function managedServer(host, text) {
  if (host === "codex") {
    const parsed = parseCodexText(text);
    requireManaged(parsed.present && parsed.unknownKeys.length === 0 && parsed.values.enabled === true);
    return parsed.values;
  }

  // Inspect the JSON nodes so even keys such as "__proto__" count as
  // overrides and inherited values cannot stand in for an explicit entry.
  function field(node, key) {
    requireManaged(node?.type === "object");
    return node.properties.find(property => property.key === key)?.valueNode;
  }
  const server = field(field(parseJsonAst(text), "mcpServers"), "aas");
  const env = field(server, "env");
  requireManaged(server.properties.length === 3 && field(server, "command")?.type === "string"
    && field(server, "args")?.type === "array" && env?.type === "object" && env.properties.length === 0);
  return server.value;
}

async function managedHost({ host, scope, configPath, cacheRoot }) {
  requireManaged(["codex", "claude"].includes(host) && ["project", "user"].includes(scope));
  const snapshot = await inspectRegularFile(configPath, { allowMissing: false });
  const text = new TextDecoder("utf-8", { fatal: true }).decode(snapshot.bytes);
  const server = managedServer(host, text);
  // Accept only the launch shape emitted by mcp configure. Custom commands,
  // disabled entries, environment overrides and explicit catalog pins stay put.
  requireManaged(server.command === process.execPath && Array.isArray(server.args)
    && server.args.length === 3 && typeof server.args[0] === "string"
    && server.args[1] === "--cache-root" && server.args[2] === cacheRoot);
  const [version, key] = path.relative(path.join(cacheRoot, "runtimes"), server.args[0]).split(path.sep);
  requireManaged(/^\d+\.\d+\.\d+$/.test(version) && /^sha(256|384|512)-[\w-]+$/.test(key));
  const algorithm = key.slice(0, 6);
  const encoded = key.slice(7);
  const integrity = algorithm + "-" + Buffer.from(encoded, "base64url").toString("base64");
  const target = { cacheRoot, packageVersion: version, integrity };
  requireManaged(server.args[0] === runtime.runtimeMcpPath(target));
  const previous = await runtime.runtimeStatus(target);
  requireManaged(previous.status === "verified");
  return { server, previous: previous.runtimeIdentity, snapshot };
}

function probeOptions(entry) {
  return {
    timeout: 20000, maxBuffer: 1024 * 1024, killSignal: "SIGKILL",
    cwd: path.dirname(entry), env: { ...process.env, NODE_OPTIONS: "", NODE_PATH: "", AAS_UPDATE_PROBE: "1" },
  };
}

async function supportsUpdates(cli) {
  const { stdout } = await require("node:util").promisify(execFile)(process.execPath, [cli, "--help"], probeOptions(cli));
  const help = JSON.parse(stdout);
  if (!help.ok || help.status !== "help" || !Array.isArray(help.commands)) {
    throw hostConfigError("AAS_UPDATE_CLI_INVALID", "execution");
  }
  return help.commands.includes("update --check") && help.commands.some(command => command.startsWith("update ") && command.includes("--approve"));
}

async function smoke(args) {
  const request = (method, params, id) => JSON.stringify({ jsonrpc: "2.0", method, params, id });
  const input = [
    request("initialize", { protocolVersion, capabilities: {}, clientInfo: { name: "aas-update", version: "1" } }, 1),
    request("notifications/initialized", {}),
    request("tools/list", {}, 2),
  ].join("\n") + "\n";
  const output = await new Promise((resolve, reject) => {
    const child = execFile(process.execPath, args, probeOptions(args[0]), (error, stdout) => error ? reject(error) : resolve(stdout));
    child.stdin.on("error", reject);
    child.stdin.end(input);
  });
  const responses = output.trim().split("\n").map(line => JSON.parse(line));
  const init = responses.find(r => r.id === 1)?.result;
  const tools = responses.find(r => r.id === 2)?.result?.tools;
  if (init?.serverInfo?.name !== "agentic-awesome-skills" || init.protocolVersion !== protocolVersion
    || !Array.isArray(tools) || !tools.some(t => t.name === "search_skills")) {
    throw hostConfigError("AAS_UPDATE_SMOKE_FAILED", "execution");
  }
}

async function update(options, dependencies = {}) {
  const keys = Object.keys(options);
  if (options.notifications !== undefined) {
    if (keys.length !== 1 || !["on", "off"].includes(options.notifications)) throw hostConfigError("AAS_UPDATE_OPTIONS_INVALID");
    await notices.setEnabled(options.notifications === "on");
    return { ok: true, status: "preferencesSaved", notifications: options.notifications };
  }
  if (options.check && keys.length !== 1) throw hostConfigError("AAS_UPDATE_OPTIONS_INVALID");
  const explicit = !options.check && keys.length > 0;
  let destination, managed;
  if (explicit) {
    const absolute = key => {
      if (!options[key] || !path.isAbsolute(options[key])) throw hostConfigError("AAS_CLI_ABSOLUTE_PATH_REQUIRED", "invalidInput", { option: key });
      return path.normalize(options[key]);
    };
    destination = { host: options.host, scope: options.scope, configPath: absolute("config"),
      cacheRoot: absolute("cache-root"), backupDirectory: absolute("backup-dir") };
    managed = await managedHost(destination);
  }
  const latest = await (dependencies.checkLatest || notices.checkLatest)();
  const installed = managed?.previous.version || currentVersion;
  const available = notices.isNewer(latest.version, installed);
  const result = { ok: true, status: available ? "updateAvailable" : "upToDate", installed, latest };
  if (!explicit) return options.check ? result : { ...result,
    message: "Preview a host change with --host, --scope, --config, --cache-root and --backup-dir. No files changed." };
  if (!available) {
    if (options.approve) throw hostConfigError("AAS_ADAPTER_APPROVAL_MISMATCH", "approval");
    return result;
  }
  const version = latest.version;
  const commit = await (dependencies.resolveRelease || release.resolveRelease)(version);
  const { snapshot, previous, server } = managed;
  const plan = { action: "runtime.update", destination, previous, version, commit,
    configDigest: snapshot.digest, node: process.execPath };
  const approvalDigest = sha256(canonicalJson({ plan, identity: snapshot.identity, latest }));
  if (!options.approve) return { ...result, status: "approvalRequired", plan, approvalDigest };
  if (options.approve !== approvalDigest) throw hostConfigError("AAS_ADAPTER_APPROVAL_MISMATCH", "approval");
  const { cacheRoot, backupDirectory } = destination;
  const next = await (dependencies.withRelease || release.withRelease)(version, commit, async sourceRoot => {
    const identity = await runtime.inspectLocalRuntimeCheckout({ sourceRoot, version });
    return runtime.installRuntimeFromCheckout({ cacheRoot, sourceRoot, version,
      expectedIntegrity: identity.integrity, expectedClosureDigest: identity.closureDigest });
  });
  const args = [runtime.runtimeMcpPath({ cacheRoot, packageVersion: version, integrity: next.runtimeIdentity.integrity }), ...server.args.slice(1)];
  const runtimeCli = path.join(path.dirname(args[0]), "aas.js");
  // Early releases have a working CLI but no update command. Preserve the
  // invoking manager for the next upgrade without modifying their bytes.
  const runtimeCanUpdate = await supportsUpdates(runtimeCli);
  const cli = runtimeCanUpdate ? runtimeCli : require.resolve("../../../bin/aas.js");
  const patch = await buildPatch({ ...destination, expectedSnapshot: snapshot, server: { ...server, args } });
  const applied = await applyHostConfigPatch({ patch, approved: true, backupDirectory,
    verify: () => (dependencies.smoke || smoke)(args) });
  return { ok: true, status: "updated", commit, runtime: next.runtimeIdentity, backupPath: applied.backup.backupPath,
    cli, runtimeCli, runtimeCanUpdate, message: "Restart the MCP host to load the updated runtime."
      + (runtimeCanUpdate ? "" : " Keep the invoking CLI for future updates. This release predates the update manager.") };
}

module.exports = { update, smoke };
