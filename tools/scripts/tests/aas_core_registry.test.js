"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const YAML = require("yaml");
const { needsPublication, server } = require("../../../apps/core-remote/registry.cjs");
const root = path.resolve(__dirname, "../../..");
const state = "io.modelcontextprotocol.registry/official";
const info = { name: "agentic-awesome-skills", version: "2.10.0" };
const expected = { ...server, version: info.version };
function record(version, status = "active", isLatest = true) {
  return { server: { ...expected, version }, _meta: { [state]: { status, isLatest } } };
}

assert.equal(server.name, "io.github.sickn33/aas-core");
assert.deepEqual(server.remotes, [{
  type: "streamable-http", url: "https://aas-core.aas-core-remote.workers.dev/mcp/full",
}]);
assert.equal(server.packages, undefined);
assert.equal(server.version, require("../../lib/aas-v1/versions.js").coreVersion);
assert.equal(needsPublication(info, record("2.9.9"), expected), true);
assert.equal(needsPublication(info, record(info.version), expected), false);
for (const bad of [record("2.11.0"), record("2.x"), record("2.9.0", "deleted"), record("2.9.0", "active", false)]) {
  assert.throws(() => needsPublication(info, bad, expected));
}
for (const wrong of [{ ...info, name: "other" }, { ...info, version: "2.9.9" }]) {
  assert.throws(() => needsPublication(wrong, record("2.9.9"), expected));
}
const changed = record(info.version);
changed.server.remotes = [];
assert.throws(() => needsPublication(info, changed, expected), /Immutable/);

const { jobs } = YAML.parse(fs.readFileSync(path.join(root, ".github/workflows/aas-core-release.yml"), "utf8"));
assert.equal(jobs.registry.needs, "catalog");
assert.equal(jobs.catalog.outputs.deployed, "${{ steps.stable.outputs.deploy }}");
assert.match(jobs.registry.if, /needs.catalog.outputs.deployed == 'true'/);
assert.equal(jobs.registry.permissions["id-token"], "write");
assert.equal(jobs.catalog.permissions?.["id-token"], undefined);
const publish = jobs.registry.steps.find(step => step.run?.includes("mcp-publisher publish"));
assert.equal(publish.if, "steps.listing.outputs.publish == 'true'");
assert.match(publish.run, /sha256sum -c -[\s\S]+login github-oidc[\s\S]+mcp-publisher publish[\s\S]+node registry.cjs/);
