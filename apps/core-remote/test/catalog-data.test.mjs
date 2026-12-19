import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { openCatalog, packCatalog } from "../catalog-data.cjs";
import hosted from "../pure-core.cjs";
import search from "../../../tools/lib/aas-v1/search.js";

const read = file => fs.readFileSync(new URL("../dist/" + file, import.meta.url));

test("the private data module reconstructs every verified row and card in release order", () => {
  const original = JSON.parse(read("worker-catalog.json"));
  const payloads = JSON.parse(read("payloads.json"));
  const bytes = read("catalog.bin");
  assert.ok(bytes.equals(packCatalog(original, payloads)));
  assert.ok(!fs.existsSync(new URL("../dist/assets/catalog.bin", import.meta.url)));
  const { skills, ...catalog } = openCatalog(Uint8Array.from(bytes).buffer);
  assert.deepEqual({ ...catalog, skills: skills.map(skill => skill.record()) }, original);
  for (const [i, skill] of skills.entries()) {
    const expected = original.skills[i];
    for (const key of Object.keys(expected)) assert.deepEqual(skill[key], expected[key], key);
    assert.deepEqual(skill.card, payloads[skill.id]);
    assert.deepEqual(Object.keys(skill), ["id", "category", "tags"]);
  }
});

test("the catalog rejects incomplete, ambiguous or truncated data", () => {
  const skill = { id: "x", category: "a", tags: [], name: "ü", description: "😀\n資料", triggers: [] };
  const cards = { x: { source: "démo" } };
  const catalog = { skills: [skill] };
  const bytes = packCatalog(catalog, cards);
  assert.throws(() => packCatalog(catalog, {}), /Invalid catalog row/);
  assert.throws(() => packCatalog({ skills: [skill, skill] }, cards), /Invalid catalog row/);
  assert.throws(() => openCatalog(bytes.subarray(0, 3)), /Missing catalog header/);
  assert.throws(() => openCatalog(bytes.subarray(0, -1)), /Invalid catalog column/);
  const header = JSON.parse(bytes.toString("utf8", 0, bytes.indexOf(10)));
  const withHeader = () => Buffer.concat([Buffer.from(JSON.stringify(header)), bytes.subarray(bytes.indexOf(10))]);
  header.rows[0][3] = 0;
  assert.throws(() => openCatalog(withHeader()), /Invalid catalog row length/);
  header.format++;
  assert.throws(() => openCatalog(withHeader()), /Invalid catalog format/);
  const [entry] = openCatalog(bytes).skills;
  assert.deepEqual(entry.record(), skill);
  assert.deepEqual(entry.card, cards.x);
});

test("only the same catalog instance skips comparison, even if digests match", () => {
  const catalog = JSON.parse(read("worker-catalog.json"));
  const left = { ...catalog, skills: catalog.skills.slice(0, 2) };
  const right = { ...catalog, skills: [{ ...left.skills[1], description: "Edited" }, catalog.skills[2]] };
  const packed = openCatalog(packCatalog(left, JSON.parse(read("payloads.json"))));
  assert.deepEqual(hosted.diffCatalogs(packed, packed), search.diffCatalogs(left, left));
  assert.deepEqual(hosted.diffCatalogs(packed, right), search.diffCatalogs(left, right));
});
