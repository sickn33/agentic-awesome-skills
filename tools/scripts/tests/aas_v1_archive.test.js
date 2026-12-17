"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { gzipSync } = require("node:zlib");
const {
  OFFLINE_CORPUS_MAX_BYTES,
  OFFLINE_CORPUS_PATH,
  PACKAGED_OFFLINE_CORPUS_PATH,
  maxFileBytesForPath,
  parsePackageArchive,
  safeArchivePath,
} = require("../../lib/aas-v1/cache");

const HOSTILE_ROOT = path.join(__dirname, "fixtures", "aas-v1-archive");
const manifest = JSON.parse(fs.readFileSync(path.join(HOSTILE_ROOT, "manifest.json"), "utf8"));
const limits = {
  maxEntries: manifest.fixtureContract.archive.maxEntries,
  maxSingleFileBytes: manifest.fixtureContract.archive.maxSingleFileBytes,
  maxExpandedTotalBytes: manifest.fixtureContract.archive.maxExpandedTotalBytes,
  maxCompressionRatio: manifest.fixtureContract.archive.maxCompressionRatio,
};

for (const fixtureClass of manifest.classes.filter((entry) => entry.surface === "archive")) {
  test(`archive boundary accepts ${fixtureClass.classId}`, () => {
    const bytes = fs.readFileSync(path.join(HOSTILE_ROOT, fixtureClass.boundaryControl.path));
    assert.doesNotThrow(() => parsePackageArchive(bytes, { limits }));
  });

  test(`archive exploit rejects ${fixtureClass.classId}`, () => {
    const bytes = fs.readFileSync(path.join(HOSTILE_ROOT, fixtureClass.exploit.path));
    assert.throws(() => parsePackageArchive(bytes, { limits }), (error) => /^AAS_ARCHIVE_/.test(error.code));
  });
}

test("archive paths reject NTFS streams, device aliases, reserved characters, and trailing dot or space", () => {
  for (const value of [
    "package/file:ads",
    "package/CON",
    "package/con.txt",
    "package/AUX.json",
    "package/COM1",
    "package/LPT9.md",
    "package/file.",
    "package/file ",
    "package/has?.txt",
  ]) assert.throws(() => safeArchivePath(value), { code: "AAS_ARCHIVE_PATH_INVALID" });
  assert.equal(safeArchivePath("package/console.txt"), "package/console.txt");
});

function smallTar(specs) {
  const blocks = [];
  for (const { name, type = "0", body = "" } of specs) {
    const bytes = Buffer.from(body);
    const header = Buffer.alloc(512);
    header.write(name, 0, 100, "utf8");
    header.write("0000644\0", 100, "ascii");
    header.write(bytes.length.toString(8).padStart(11, "0") + "\0", 124, "ascii");
    header.fill(0x20, 148, 156);
    header.write(type, 156, "ascii");
    const checksum = header.reduce((sum, byte) => sum + byte, 0);
    header.write(checksum.toString(8).padStart(6, "0") + "\0 ", 148, "ascii");
    blocks.push(header, bytes, Buffer.alloc((512 - bytes.length % 512) % 512));
  }
  return Buffer.concat([...blocks, Buffer.alloc(1024)]);
}

test("gzip tar framing has a separate budget from the extracted file bytes", () => {
  const count = 1200;
  const archive = gzipSync(smallTar(Array.from({ length: count }, (_, index) => ({
    name: `package/entry-${index}`,
    body: String(index % 10),
  }))));
  const limits = { maxEntries: count, maxExpandedTotalBytes: count };
  const result = parsePackageArchive(archive, { limits, selectPaths: [] });
  assert.equal(result.fileCount, count);
  assert.equal(result.expandedBytes, count);
  assert.throws(() => parsePackageArchive(archive, {
    limits: { ...limits, maxExpandedTotalBytes: count - 1 },
    selectPaths: [],
  }), { code: "AAS_ARCHIVE_TOTAL_LIMIT" });
});

test("archive entry budget includes directories and path metadata even when selecting no files", () => {
  for (const type of ["5", "x", "g", "L"]) {
    const entries = Array.from({ length: 3 }, (_, index) => ({
      name: `package/entry-${index}`, type, body: type === "L" ? `package/file-${index}\0` : "",
    }));
    // End long-path metadata with a regular file; metadata cannot escape the budget.
    if (type === "L") entries.push({ name: "package/end", type: "0", body: "" });
    assert.throws(() => parsePackageArchive(smallTar(entries), { limits: { maxEntries: 2 }, selectPaths: [] }),
      { code: "AAS_ARCHIVE_ENTRY_LIMIT" });
  }
  const exact = smallTar([{ name: "package", type: "5" }, { name: "package/file" }]);
  assert.equal(parsePackageArchive(exact, { limits: { maxEntries: 2 } }).fileCount, 1);
});

test("archive ancestor collisions use normalized paths in either entry order", () => {
  for (const [parent, child] of [["package/Foo", "package/foo/bar"], ["package/café", "package/cafe\u0301/bar"]]) {
    for (const names of [[parent, child], [child, parent]]) {
      assert.throws(() => parsePackageArchive(smallTar(names.map((name) => ({ name })))),
        { code: "AAS_ARCHIVE_FILE_DIRECTORY_COLLISION" });
    }
  }
  assert.doesNotThrow(() => parsePackageArchive(smallTar([
    { name: "package/a/one" }, { name: "package/a/two" }, { name: "package/a", type: "5" },
  ])));
});

test("compressed package limit accepts the boundary and rejects one byte over before extraction", () => {
  const bytes = gzipSync(smallTar([{ name: "package/example" }]));
  const parse = (maxCompressedBytes) => parsePackageArchive(bytes, { limits: { maxCompressedBytes } });
  assert.equal(parse(bytes.length).fileCount, 1);
  assert.throws(() => parse(bytes.length - 1), { code: "AAS_ARCHIVE_COMPRESSED_SIZE" });
});

function sizedTar(name, size) {
  const padding = (512 - (size % 512)) % 512;
  const buffer = Buffer.alloc(512 + size + padding + 1024);
  const header = buffer.subarray(0, 512);
  header.write(name, 0, 100, "utf8");
  header.write("0000644\0", 100, "ascii");
  header.write(size.toString(8).padStart(11, "0") + "\0", 124, "ascii");
  header.fill(0x20, 148, 156);
  header.write("0", 156, "ascii");
  const checksum = header.reduce((sum, byte) => sum + byte, 0);
  header.write(checksum.toString(8).padStart(6, "0") + "\0 ", 148, "ascii");
  return buffer;
}

test("archive corpus headroom applies only to the exact packaged and local offline paths", () => {
  for (const name of [OFFLINE_CORPUS_PATH, PACKAGED_OFFLINE_CORPUS_PATH]) {
    assert.doesNotThrow(() => parsePackageArchive(sizedTar(name, 32 * 1024 * 1024 + 1)));
    assert.throws(() => parsePackageArchive(sizedTar(name, OFFLINE_CORPUS_MAX_BYTES + 1)),
      { code: "AAS_ARCHIVE_FILE_LIMIT" });
  }
  for (const name of [
    "package/skills/other",
    "package/other/data/aas-v1/skill-content.v1.ndjson",
    "package/data/aas-v1/SKILL-CONTENT.v1.ndjson",
  ]) {
    assert.throws(() => parsePackageArchive(sizedTar(name, 32 * 1024 * 1024 + 1)),
      { code: "AAS_ARCHIVE_FILE_LIMIT" });
  }
});

test("archive corpus headroom preserves stricter custom caps and caps larger ones at 64 MiB", () => {
  assert.throws(
    () => parsePackageArchive(sizedTar(PACKAGED_OFFLINE_CORPUS_PATH, 9), { limits: { maxSingleFileBytes: 8 }, selectPaths: [] }),
    { code: "AAS_ARCHIVE_FILE_LIMIT" },
  );
  assert.equal(maxFileBytesForPath(OFFLINE_CORPUS_PATH, 8), 8);
  assert.equal(maxFileBytesForPath(OFFLINE_CORPUS_PATH, 32 * 1024 * 1024), OFFLINE_CORPUS_MAX_BYTES);
  assert.equal(maxFileBytesForPath(OFFLINE_CORPUS_PATH, OFFLINE_CORPUS_MAX_BYTES + 1), OFFLINE_CORPUS_MAX_BYTES);
  assert.equal(maxFileBytesForPath("package/skills/other", 8), 8);
});
