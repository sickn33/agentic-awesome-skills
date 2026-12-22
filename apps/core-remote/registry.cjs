"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const metadata = require("./registry.json");
const { coreVersion } = require("../../tools/lib/aas-v1/versions.js");

const server = { ...metadata, version: coreVersion };
const latest = "https://registry.modelcontextprotocol.io/v0.1/servers/" +
  encodeURIComponent(server.name) + "/versions/latest";
const protocol = "2026-07-28";

async function readJson(url, options = {}) {
  const response = await fetch(url, {
    redirect: "error", signal: AbortSignal.timeout(15000), ...options,
  });
  assert.equal(response.status, 200, `Unexpected HTTP ${response.status} for ${url}`);
  return response.json();
}

function versionParts(version) {
  assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  return version.split(".").map(BigInt);
}

// The MCP implementation version is independent of the catalog and plugin releases.
function needsPublication(info, record, expected = server) {
  assert.equal(info.name, "agentic-awesome-skills");
  assert.equal(info.version, expected.version, "Deployed Core version differs from source");
  assert.equal(record.server.name, expected.name);
  const state = record._meta["io.modelcontextprotocol.registry/official"];
  assert.equal(state.status, "active");
  assert.equal(state.isLatest, true);
  const current = versionParts(record.server.version);
  const next = versionParts(expected.version);
  const part = next.findIndex((value, i) => value !== current[i]);
  if (part === -1) {
    for (const [key, value] of Object.entries(expected)) {
      assert.deepEqual(record.server[key], value, `Immutable registry metadata differs for ${key}`);
    }
    return false;
  }
  assert.ok(next[part] > current[part], "Refusing an MCP version downgrade");
  return true;
}

async function check() {
  const discovery = await readJson(server.remotes[0].url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json", Accept: "application/json, text/event-stream",
      "Mcp-Method": "server/discover", "MCP-Protocol-Version": protocol,
    },
    body: JSON.stringify({
      jsonrpc: "2.0", id: 1, method: "server/discover",
      params: { _meta: {
        "io.modelcontextprotocol/protocolVersion": protocol,
        "io.modelcontextprotocol/clientCapabilities": {},
        "io.modelcontextprotocol/clientInfo": { name: "AAS registry verification", version: "1.0.0" },
      } },
    }),
  });
  const info = discovery.result._meta["io.modelcontextprotocol/serverInfo"];
  const record = await readJson(latest, { headers: { "Cache-Control": "no-cache" } });
  const changed = needsPublication(info, record);
  console.log(`${server.name} deployed ${info.version}, registry ${record.server.version}`);
  if (process.argv[2] === "--prepare") {
    if (changed) {
      fs.writeFileSync("server.json", JSON.stringify(server, null, 2) + "\n", { flag: "wx" });
    }
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `publish=${changed}\n`);
  } else {
    assert.ok(!changed, "The deployed version is not yet listed as active and latest");
  }
}

if (require.main === module) check().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
module.exports = { needsPublication, server };
