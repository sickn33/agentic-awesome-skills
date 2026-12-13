const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const yaml = require("yaml");
const { parseFrontmatter, listSkillIdsRecursive } = require("../../lib/skill-utils");
const { createSymlinkOrSkip } = require("./symlink-test-utils");

for (const header of [
  "name: example\nactive: true\ncount: 42",
  'name: "quoted: value # literal"\ndescription: \'it\'\'s fine\'',
  "description: |\n  first\n  second",
  "metadata:\n  tags: [one, two]",
  "name: città 東京 🌿",
  "tags: [unclosed",
  "name: one\nname: two",
]) {
  const doc = yaml.parseDocument(header, { prettyErrors: false });
  const input = "\uFEFF---\r\n" + header.replaceAll("\n", "\r\n") + "\r\n --- \r\nbody\r\n---\n";
  assert.deepEqual(parseFrontmatter(input), {
    data: doc.toJS(),
    errors: doc.errors.map((error) => error.message),
    body: "body\n---\n",
    hasFrontmatter: true,
  });
}
assert.equal(parseFrontmatter("---\nname: test\n---").body, "");
for (const input of ["---", "---\nname: test", "---\n"]) {
  assert.deepEqual(parseFrontmatter(input), {
    data: {}, body: input, hasFrontmatter: true,
    errors: ["Missing closing frontmatter delimiter (---)."],
  });
}

const root = fs.mkdtempSync(path.join(os.tmpdir(), "skill-discovery-"));
const original = fs.lstatSync;
try {
  const nested = path.join(root, "group", "nested");
  fs.mkdirSync(nested, { recursive: true });
  fs.writeFileSync(path.join(nested, "SKILL.md"), "");
  const file = path.join(root, "ordinary.txt");
  fs.writeFileSync(file, "");
  const link = path.join(root, "alias");
  const linked = createSymlinkOrSkip(nested, link, "dir");
  const checked = new Set();
  fs.lstatSync = (target, ...args) => {
    checked.add(target);
    return original(target, ...args);
  };
  assert.deepEqual(listSkillIdsRecursive(root), ["group/nested"]);
  assert(!checked.has(file));
  assert(checked.has(nested));
  if (linked) assert(checked.has(link));
} finally {
  fs.lstatSync = original;
  fs.rmSync(root, { recursive: true, force: true });
}
