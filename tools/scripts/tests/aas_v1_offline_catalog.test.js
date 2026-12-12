"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { buildArtifacts, updateArtifacts } = require("../build-aas-v1-offline-catalog");
const { loadBundledCatalog } = require("../../lib/aas-v1/catalog");
const { CATALOG_ASSET_PATHS } = require("../../lib/aas-v1/cache");
const versions = require("../../lib/aas-v1/versions");

const ROOT = path.resolve(__dirname, "../../..");

test("offline catalog assets are deterministic, complete, and content-addressed", () => {
  const first = buildArtifacts();
  const second = buildArtifacts();
  const canonicalSkillCount = JSON.parse(fs.readFileSync(path.join(ROOT, "skills_index.json"), "utf8")).length;
  assert.equal(first.manifest.skillCount, canonicalSkillCount);
  assert.equal(first.manifest.catalogSchemaVersion, versions.catalogSchemaVersion);
  assert.deepEqual(
    first.manifest.assets.map((asset) => asset.path).sort(),
    [...CATALOG_ASSET_PATHS].sort(),
  );
  assert.equal(first.manifest.assets.some((asset) => /metadata|review-queue|plugin-compatibility/.test(asset.path)), false);
  assert.equal(first.catalogDigest, second.catalogDigest);
  for (const [relativePath, bytes] of first.generated) {
    assert.equal(fs.readFileSync(path.join(ROOT, ...relativePath.split("/"))).equals(bytes), true, relativePath);
  }
  const index = JSON.parse(first.generated.get("data/aas-v1/skill-content-index.v1.json"));
  assert.equal(Object.keys(index.entries).length, canonicalSkillCount);
  assert.ok(index.entries.android_ui_verification);
  assert.ok(index.entries["2d-games"]);
});

function fixture(t) {
  const { mkdtempSync, mkdirSync, writeFileSync } = fs;
  const root = mkdtempSync(path.join(require("node:os").tmpdir(), "aas-offline-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [file, bytes] of [
    ["skills_index.json", JSON.stringify([{ id: "sample", path: "skills/sample" }])],
    ["skills/sample/SKILL.md", Buffer.from([0x61, 0xff, 0x62, 0x0a])],
    ["data/catalog.json", "[]"],
    ["tools/lib/aas-v1/ontology.v1.json", "{}"],
  ]) {
    const destination = path.join(root, file);
    mkdirSync(path.dirname(destination), { recursive: true });
    writeFileSync(destination, bytes);
  }
  require("node:child_process").execFileSync("git", ["init", "-q"], { cwd: root });
  return root;
}

function searchFixture(t, text) {
  const root = fixture(t);
  fs.writeFileSync(path.join(root, "data/catalog.json"), JSON.stringify({
    skills: [{ id: "sample", description: "Test entry", path: "skills/sample/SKILL.md" }],
  }));
  fs.writeFileSync(path.join(root, "skills/sample/SKILL.md"), text);
  updateArtifacts(root, buildArtifacts(root).generated, false);
  return root;
}

test("local topic lookups are isolated, immutable to callers and reverify even a repeated query", t => {
  const root = searchFixture(t, "## First topic\nInteractive data.\n");
  const catalog = loadBundledCatalog({ root });
  const other = loadBundledCatalog({ root: searchFixture(t, "## Second topic\n") });
  const terms = ["first topic", "second topic"];
  const expected = new Map([["first topic", [2]]]);
  const first = catalog.topicIndex(terms);
  assert.deepEqual(first, expected);
  first.get("first topic").push(42);
  assert.deepEqual(catalog.topicIndex(terms), expected);
  assert.deepEqual(other.topicIndex(terms), new Map([["second topic", [2]]]));
  assert.deepEqual(catalog.topicIndex(["interactive"]), new Map([["interactive", [4]]]));
  assert.deepEqual(catalog.topicIndex(terms), expected);
  const content = path.join(root, "data/aas-v1/skill-content.v1.ndjson");
  const original = fs.readFileSync(content, "utf8");
  fs.writeFileSync(content, original.replace("First", "Other"));
  assert.throws(() => catalog.topicIndex(terms), /digest mismatch/);
  assert.throws(() => catalog.topicIndex(["other"]), /digest mismatch/);
  fs.writeFileSync(content, original);
  assert.deepEqual(catalog.topicIndex(terms), expected);
});

test("single primary snapshot uses raw file bytes and separately hashes decoded UTF-8", t => {
  const root = fixture(t);
  const { sha256 } = require("../../lib/aas-v1/canonical-json");
  const { generated } = buildArtifacts(root);
  const raw = fs.readFileSync(path.join(root, "skills/sample/SKILL.md"));
  const bytes = generated.get("data/aas-v1/skill-content.v1.ndjson");
  const { sample } = JSON.parse(generated.get("data/aas-v1/skill-content-index.v1.json")).entries;
  const line = bytes.subarray(sample.offset, sample.offset + sample.length);
  assert.equal(sample.offset, 0);
  assert.equal(sample.length, bytes.length);
  assert.equal(sample.sha256, sha256(line));
  assert.equal(sample.files[0].sha256, sha256(raw));
  assert.deepEqual(JSON.parse(line), { id: "sample", text: "a\ufffdb\n", sha256: sha256(Buffer.from("a\ufffdb\n")) });
});

test("primary skill symlinks are refused", t => {
  const root = fixture(t);
  const file = path.join(root, "skills/sample/SKILL.md");
  fs.renameSync(file, path.join(root, "outside.md"));
  fs.symlinkSync(path.join(root, "outside.md"), file);
  assert.throws(() => buildArtifacts(root), /AAS_SKILL_FILE_UNSAFE/);
});

for (const mutation of ["modified", "truncated"]) {
  test(`a primary file ${mutation} during its verified read is refused`, t => {
    const root = fixture(t);
    const file = path.join(root, "skills/sample/SKILL.md");
    const read = fs.readSync;
    // Git's output comes from a child process. Intercept the inventory's
    // positional skill read only.
    t.mock.method(fs, "readSync", (fd, buffer, offset, length, position) => {
      if (position === 0 && length === 4) {
        if (mutation === "truncated") fs.truncateSync(file, 1);
        else {
          fs.writeFileSync(file, "same");
          fs.utimesSync(file, 1000, 1000);
        }
      }
      return read(fd, buffer, offset, length, position);
    });
    assert.throws(() => buildArtifacts(root), /AAS_SKILL_FILE_CHANGED/);
  });
}

test("outputs validate bytes, preserve identical files, repair mode drift and reject links", t => {
  const root = fixture(t);
  const { updateArtifacts } = require("../build-aas-v1-offline-catalog");
  const { generated } = buildArtifacts(root);
  assert.equal(updateArtifacts(root, generated, false).length, 3);
  assert.deepEqual(updateArtifacts(root, generated, true), []);
  const file = [...generated.keys()][0];
  const output = path.join(root, file);
  const verifiedTime = new Date("2020-01-01T00:00:00Z");
  fs.utimesSync(output, verifiedTime, verifiedTime);
  assert.deepEqual(updateArtifacts(root, generated, false), []);
  assert.equal(fs.statSync(output).mtimeMs, +verifiedTime);
  if (process.platform !== "win32") {
    fs.chmodSync(output, 0o755);
    assert.deepEqual(updateArtifacts(root, generated, true), [file]);
    assert.deepEqual(updateArtifacts(root, generated, false), [file]);
    assert.equal(fs.statSync(output).mode & 0o777, 0o644);
  }
  fs.writeFileSync(output, Buffer.alloc(generated.get(file).length));
  assert.deepEqual(updateArtifacts(root, generated, true), [file]);
  assert.deepEqual(updateArtifacts(root, generated, false), [file]);
  fs.renameSync(output, path.join(root, "outside"));
  fs.symlinkSync(path.join(root, "outside"), output);
  assert.throws(() => updateArtifacts(root, generated, false), /Unsafe catalog output file/);
  assert.deepEqual(fs.readFileSync(path.join(root, "outside")), generated.get(file));
});
