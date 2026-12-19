const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const esbuild = require("esbuild");
const { gzipSync } = require("node:zlib");
const root = path.resolve(__dirname, "../..");
const { loadBundledCatalog } = require(
  path.join(root, "tools/lib/aas-v1/catalog"),
);
const { readSkillFileBytes, MAX_READ_BYTES } = require(path.join(root, "tools/lib/aas-v1/skill-files"));
const { topicShard, encodeTopicShard } = require("./topic-shard.cjs");
const { packCatalog } = require("./catalog-data.cjs");
const { literalBlocks } = require("./literal-index.cjs");
const { extractLimitations, extractOperationalMetadata, markdownSections } = require("./operational-metadata.cjs");
const catalog = loadBundledCatalog({ root });
const out = path.join(__dirname, "dist");
if (process.env.AAS_EXPECTED_VERSION && catalog.version !== process.env.AAS_EXPECTED_VERSION) {
  throw Error("The bundled catalog does not match the selected release");
}
fs.rmSync(path.join(out, "assets"), { recursive: true, force: true });
fs.mkdirSync(path.join(out, "assets"), { recursive: true });
const demo = path.join(__dirname, "public/demo/aas-core-0.1.6.mp4");
if (fs.existsSync(demo)) {
  fs.mkdirSync(path.join(out, "assets/demo"), { recursive: true });
  fs.copyFileSync(demo, path.join(out, "assets/demo/aas-core-0.1.6.mp4"));
}
const bootstrap = {};
for (const name of fs.readdirSync(path.join(root, "schemas/aas-v1"))) {
  if (name.endsWith(".json"))
    bootstrap["/aas/schemas/aas-v1/" + name] = fs.readFileSync(
      path.join(root, "schemas/aas-v1", name),
      "utf8",
    );
}
const payloads = {};
const { parseDocument } = require("yaml");
const content = fs.readFileSync(
  path.join(root, "data/aas-v1/skill-content.v1.ndjson"),
);
function asset(bytes) {
  if (bytes.length > 25 * 1024 * 1024) throw Error("Workers Free asset size exceeded");
  const name = crypto.createHash("sha256").update(bytes).digest("hex") + ".txt";
  fs.writeFileSync(path.join(out, "assets", name), bytes);
  return name;
}
for (const skill of catalog.skills) {
  const ref = skill.untrustedContentRef;
  const bytes = content.subarray(ref.offset, ref.offset + ref.length);
  if ("sha256-" + crypto.createHash("sha256").update(bytes).digest("hex") !== ref.sha256) throw Error("Skill content differs from catalog");
  const prose = JSON.parse(bytes).text;
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(prose);
  const doc = frontmatter ? parseDocument(frontmatter[1]) : null;
  const source = doc?.get("source");
  const markdown = prose.slice(frontmatter?.[0].length ?? 0);
  const sections = markdownSections(markdown);
  const limitations = extractLimitations(markdown, 380, sections);
  const op = extractOperationalMetadata(markdown, doc, sections);
  asset(bytes);
  payloads[skill.id] = {
    ...(typeof source === "string" && source.trim() && { source: source.trim().slice(0, 400) }),
    ...(limitations && { limitations }),
    ...(Object.keys(op).length && { op }),
  };
  for (const f of skill.untrustedFiles || []) {
    if (f.type !== "file" || f.size > MAX_READ_BYTES) continue;
    const relativePath = path.posix.join(path.posix.dirname(skill.untrustedContentPath), f.path);
    const bytes = readSkillFileBytes(root, relativePath);
    const digest = "sha256-" + crypto.createHash("sha256").update(bytes).digest("hex");
    if (bytes.length !== f.size || digest !== f.sha256) {
      throw Error("Support payload differs from the release inventory: " + relativePath);
    }
    // The verified content record already contains exactly these bytes.
    // Avoid a second upload and a second asset index in the Worker.
    if (f.path === "SKILL.md") {
      if (!bytes.equals(Buffer.from(prose))) throw Error("SKILL.md differs from the verified content record");
    } else {
      asset(bytes);
    }
  }
}
const view = require("./reviewed.cjs").reviewedView(catalog.skills, require("./reviewed-bundles.json"));
fs.writeFileSync(path.join(out, "reviewed.json"), JSON.stringify(view));
const { discoverySkill } = require("./reviewed.cjs");
const { additionalSearchTokens } = require("../../tools/lib/aas-v1/search");
// Use the original release records for every digest and approval check above.
// Only the embedded catalog can omit per-skill tokens after indexing them.
const enabled = new Set(view.ids);
const base = {}, full = {}, reviewed = {};
function indexTokens(map, tokens, i) {
  for (const token of tokens) (map["/" + token] ??= []).push(i);
}
catalog.skills.forEach((skill, i) => {
  const extra = visible => [...new Set(additionalSearchTokens(visible))].filter(token => !skill.searchTokens.includes(token));
  indexTokens(base, new Set(skill.searchTokens), i);
  const more = extra(skill);
  indexTokens(full, more, i);
  indexTokens(reviewed, enabled.has(skill.id) ? more : extra(discoverySkill(skill, enabled)), i);
});
fs.writeFileSync(path.join(out, "literal-index.json"), JSON.stringify({ blocks: literalBlocks(base), full, reviewed }));
const embedded = {
  ...catalog, skills: catalog.skills.map(({ searchTokens, ...metadata }) => metadata),
};
const packed = packCatalog(embedded, payloads);
fs.writeFileSync(path.join(out, "catalog.bin"), packed);
fs.writeFileSync(path.join(out, "worker-catalog.json"), JSON.stringify(embedded));
// Manual deployments can overlay this app on an older published Core runtime.
const topicSearch = typeof catalog.topicIndex === "function";
const { McpServer } = require(path.join(root, "tools/lib/aas-v1/mcp/server.js"));
const durableSessions = typeof McpServer.prototype.exportState === "function"
  && typeof McpServer.prototype.restoreState === "function";
let shardAssets = null;
if (topicSearch) {
  // Use smaller shards when the static asset inventory has room.
  const remaining = 20000 - fs.readdirSync(path.join(out, "assets")).length;
  const count = Math.min(2048, remaining);
  if (count < 256) throw Error("Insufficient room for the topic index");
  const topics = Array.from({ length: count }, () => Object.create(null));
  for (const [term, positions] of catalog.topicIndex()) {
    topics[topicShard(term, count)][term] = positions;
  }
  shardAssets = topics.map(postings => asset(encodeTopicShard(postings)));
}
fs.writeFileSync(path.join(out, "topic-shards.json"), JSON.stringify(shardAssets));
const assetNames = fs.readdirSync(path.join(out, "assets")).sort();
const assetCount = assetNames.length;
if (assetCount > 20000) throw Error("Workers Free asset count exceeded");
fs.writeFileSync(path.join(out, "catalog.json"), JSON.stringify(catalog));
fs.writeFileSync(path.join(out, "bootstrap.json"), JSON.stringify(bootstrap));
fs.writeFileSync(path.join(out, "payloads.json"), JSON.stringify(payloads));
fs.writeFileSync(
  path.join(out, "build-receipt.json"),
  JSON.stringify({
    version: catalog.version,
    catalogDigest: catalog.digest,
    reviewedDigest: view.digest,
    reviewedSkills: view.ids.length,
    skillCount: catalog.skills.length,
    assets: assetCount,
    topicSearch,
    durableSessions,
  }),
);
const Ajv = require("ajv/dist/2020"),
  standalone = require("ajv/dist/standalone").default;
const validatorNames = fs
  .readdirSync(path.join(root, "schemas/aas-v1"))
  .filter((n) => n.endsWith(".schema.json"));
for (const name of validatorNames) {
  const ajv = new Ajv({
    allErrors: true,
    strict: true,
    allowUnionTypes: true,
    validateFormats: false,
    code: { source: true },
  });
  const v = ajv.compile(
    JSON.parse(fs.readFileSync(path.join(root, "schemas/aas-v1", name))),
  );
  fs.writeFileSync(path.join(out, name + ".cjs"), standalone(ajv, v));
}
let validatorSource = fs.readFileSync(
  path.join(root, "tools/lib/aas-v1/schema-validator.js"),
  "utf8",
);
validatorSource = validatorSource
  .replace('const Ajv2020 = require("ajv/dist/2020");', "")
  .replace(/const ajv = new Ajv2020\([^\n]+\);/, "");
const first = validatorSource.indexOf("function validatorFor(name) {"),
  last = validatorSource.indexOf("function validateInstance(", first);
validatorSource =
  validatorSource.slice(0, first) +
  'function validatorFor(name) { const v = compiled[name]; if(!v) throw Error("AAS_SCHEMA_NAME_INVALID"); return v; }\n' +
  validatorSource.slice(last);
validatorSource =
  "const compiled={" +
  validatorNames
    .map(
      (n) =>
        JSON.stringify(n) +
        ":require(" +
        JSON.stringify("./" + n + ".cjs") +
        ")",
    )
    .join(",") +
  "};\n" +
  validatorSource;
fs.writeFileSync(path.join(out, "schema-validator.cjs"), validatorSource);
esbuild
  .build({
    entryPoints: [path.join(__dirname, "worker.mjs")],
    outfile: path.join(out, "worker.mjs"),
    bundle: true,
    banner: {
      js: 'import {createRequire} from "node:module"; const require = createRequire("/aas/worker.mjs");',
    },
    format: "esm",
    platform: "node",
    target: "es2022",
    external: ["node:*", "cloudflare:workers", path.join(out, "catalog.bin")],
    define: { __dirname: JSON.stringify("/aas/tools/lib/aas-v1") },
    plugins: [
      {
        name: "portable-core",
        setup(b) {
          b.onResolve({ filter: /^(?:\.\.\/stack|\.\/stack)$/ }, () => ({
            path: path.join(root, "tools/lib/aas-v1/stack/manifest.js"),
          }));
          b.onResolve({ filter: /schema-validator$/ }, () => ({
            path: path.join(out, "schema-validator.cjs"),
          }));
          b.onResolve({ filter: /^node:fs$/ }, () => ({
            path: path.join(__dirname, "virtual-fs.cjs"),
          }));
          b.onResolve({ filter: /^\.\.$/ }, (args) =>
            args.importer.endsWith("/mcp/server.js")
              ? { path: path.join(__dirname, "pure-core.cjs") }
              : null,
          );
        },
      },
    ],
  })
  .then(() => {
    // Include routing and bindings as well as code. Catalog asset names are
    // content hashes. The public demo is served at a stable URL.
    const file = path.join(out, "worker.mjs");
    const source = fs.readFileSync(file, "utf8");
    const marker = '"__AAS_RUNTIME_SHA256__"';
    if (source.split(marker).length !== 2) throw Error("Expected one runtime marker");
    const identity = crypto.createHash("sha256")
      .update(source).update("\0")
      .update(packed).update("\0")
      .update(fs.readFileSync(path.join(__dirname, "wrangler.jsonc"))).update("\0")
      .update(JSON.stringify(assetNames)).update("\0");
    if (assetNames.includes("demo")) identity.update(fs.readFileSync(demo));
    const runtimeDigest = identity.digest("hex");
    const bytes = Buffer.from(source.replace(marker, JSON.stringify(runtimeDigest)));
    fs.writeFileSync(file, bytes);
    const receipt = path.join(out, "build-receipt.json");
    const metadata = JSON.parse(fs.readFileSync(receipt, "utf8"));
    fs.writeFileSync(receipt, JSON.stringify({ ...metadata, runtimeDigest }) + "\n");
    if (gzipSync(bytes).length + gzipSync(packed).length > 3 * 1024 * 1024) {
      throw Error("Workers Free compressed Worker size exceeded");
    }
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
