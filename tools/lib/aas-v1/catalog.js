"use strict";

const { lockSkillIds } = require("./skill-index");
const path = require("node:path");
const versions = require("./versions");
const { canonicalJson, sha256 } = require("./canonical-json");
const { compareStrings, sortedUnique, catalogTokensV1, technologyKey } = require("./normalize");
const { compileTopicLookup, indexTopicFields } = require("./topic-index");
const { validateInstance } = require("./schema-validator");
const { readSkillFileBytes, validateSkillFilePath } = require("./skill-files");

const OFFLINE_MANIFEST = "data/aas-v1/catalog-manifest.v1.json";
const CONTENT_INDEX = "data/aas-v1/skill-content-index.v1.json";
const CONTENT_ASSET = "data/aas-v1/skill-content.v1.ndjson";
const CATALOG_ASSET = "data/catalog.json";
const { isAasNpmPackage } = require("./npm-package");

// Keep independent catalog imports and subsequent offline reads within the
// same limits. The bundled content stream can exceed a single archive entry.
const CATALOG_RELEASE_LIMITS = Object.freeze({
  maxFiles: 20_000, maxEntries: 40_000, maxFileBytes: 32 * 1024 * 1024,
  maxTotalBytes: 256 * 1024 * 1024, maxDepth: 32,
});

function readVerifiedAsset(root, asset) {
  const bytes = readSkillFileBytes(root, asset.path, asset.size);
  if (bytes.length !== asset.size) throw new Error(`Offline catalog asset changed: ${asset.path}`);
  if (sha256(bytes) !== asset.sha256) throw new Error(`Offline catalog asset digest mismatch: ${asset.path}`);
  return bytes;
}

function validateOfflineManifest(manifest) {
  const validate = (value) => validateInstance("catalog-manifest.schema.json", value, "AAS_CATALOG_MANIFEST_SCHEMA_INVALID");
  if (!Array.isArray(manifest?.assets) || !manifest.assets.length) return validate(manifest);
  if (manifest.assets.length > CATALOG_RELEASE_LIMITS.maxFiles) throw new Error("Offline catalog has too many assets");

  // For v1 the only cross-item schema constraint is uniqueItems. Ajv compares
  // objects pairwise. Check all items in bounded batches and enforce the
  // stronger invariant of globally unique paths, including across batches.
  const paths = new Set();
  const batchSize = 128;
  let remaining = CATALOG_RELEASE_LIMITS.maxTotalBytes;
  for (let i = 0; i < manifest.assets.length; i += batchSize) {
    const assets = manifest.assets.slice(i, i + batchSize);
    validate({ ...manifest, assets });
    for (const asset of assets) {
      validateSkillFilePath(asset.path);
      const key = asset.path.normalize("NFKC").toLowerCase();
      if (paths.has(key)) throw new Error("Offline catalog asset paths collide");
      paths.add(key);
      if (!Number.isSafeInteger(asset.size) || asset.size > remaining) throw new Error("Offline catalog exceeds byte limit");
      remaining -= asset.size;
    }
  }
}

function loadOfflineIdentity(root) {
  const text = readSkillFileBytes(root, OFFLINE_MANIFEST, CATALOG_RELEASE_LIMITS.maxFileBytes).toString("utf8");
  const manifest = JSON.parse(text);
  validateOfflineManifest(manifest);
  if (`${canonicalJson(manifest)}\n` !== text || manifest.schemaVersion !== 1 || manifest.digestVersion !== 1
    || !isAasNpmPackage(manifest.package) || typeof manifest.packageVersion !== "string"
    || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(manifest.packageVersion)
    || manifest.catalogSchemaVersion !== versions.catalogSchemaVersion || !Array.isArray(manifest.assets)) {
    throw new Error("Offline catalog manifest is invalid or incompatible");
  }
  const assets = [...manifest.assets].sort((left, right) => compareStrings(left.path, right.path));
  const digest = sha256(canonicalJson({ digestVersion: 1, assets }));
  if (digest !== manifest.catalogDigest) throw new Error("Offline catalog identity mismatch");
  const indexAsset = assets.find((asset) => asset.path === CONTENT_INDEX);
  const contentAsset = assets.find((asset) => asset.path === CONTENT_ASSET);
  if (!indexAsset || !contentAsset) throw new Error("Offline catalog content index or stream is missing");

  // Verify every asset exactly once. Only the two parsed inputs need to stay
  // resident, even when the manifest includes thousands of individual files.
  const verifiedAssets = new Map();
  for (const asset of assets) {
    const bytes = readVerifiedAsset(root, asset);
    if (asset.path === CONTENT_INDEX || asset.path === CATALOG_ASSET) verifiedAssets.set(asset.path, bytes);
  }
  const contentIndex = JSON.parse(verifiedAssets.get(indexAsset.path));
  if (!contentIndex?.entries || typeof contentIndex.entries !== "object" || Array.isArray(contentIndex.entries)
    || (contentIndex.schemaVersion !== undefined && contentIndex.schemaVersion !== 1)) {
    throw new Error("Offline catalog content index is invalid");
  }
  const indexedSkillCount = Object.keys(contentIndex.entries).length;
  if (!Number.isSafeInteger(manifest.skillCount)
    || manifest.skillCount <= 0 || manifest.skillCount !== indexedSkillCount) {
    throw new Error("Offline catalog identity mismatch");
  }
  return { digest, manifest, contentIndex, contentAsset, verifiedAssets };
}

function loadBundledCatalog(options = {}) {
  const root = path.resolve(options.root || path.resolve(__dirname, "../../.."));
  const offline = loadOfflineIdentity(root);
  if (options.catalogPath && path.resolve(options.catalogPath) !== path.join(root, ...CATALOG_ASSET.split("/"))) {
    throw new Error("Custom catalog paths cannot satisfy the bundled catalog integrity contract");
  }
  const catalogBytes = offline.verifiedAssets.get(CATALOG_ASSET);
  if (!catalogBytes) throw new Error("Offline catalog data asset is missing");
  const raw = JSON.parse(catalogBytes);
  const { contentAsset, contentIndex } = offline;
  if (!Array.isArray(raw?.skills) || raw.skills.length !== offline.manifest.skillCount) {
    throw new Error("Offline catalog skill count mismatch");
  }
  // Build once per verified catalog, including the compact remote header.
  // Do not turn technology names into synonyms for free-text searches.
  const labels = raw.technologyLabels ?? {};
  if (typeof labels !== "object" || Array.isArray(labels)) throw new Error("Invalid offline technology labels");
  const names = Object.create(null);
  for (const [id, label] of Object.entries(labels)) {
    if (id.length > 59 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ||
        typeof label !== "string" || label.length > 96 || !technologyKey(label)) {
      throw new Error("Invalid offline technology label");
    }
    for (const key of [id, technologyKey(label)]) {
      if (Object.hasOwn(names, key) && names[key] !== id) throw new Error("Ambiguous offline technology name");
      names[key] = id;
    }
  }
  const aliases = raw.technologyAliases ?? {};
  if (typeof aliases !== "object" || Array.isArray(aliases) ||
      Object.entries(aliases).some(([alias, id]) => alias.length > 96 ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(alias) || typeof id !== "string" ||
        !Object.hasOwn(labels, id) || (Object.hasOwn(names, alias) && names[alias] !== id))) {
    throw new Error("Invalid offline technology alias");
  }
  const sourceIds = new Map();
  const topicTags = new Map();
  const skills = raw.skills.map((entry) => {
    const canonicalId = entry?.canonical_id || entry?.id;
    if (typeof canonicalId !== "string" || !canonicalId || sourceIds.has(canonicalId)
      || !Object.hasOwn(contentIndex.entries, canonicalId)) throw new Error("Offline catalog skill IDs disagree with content index");
    sourceIds.set(canonicalId, entry.id);
    const contentRef = contentIndex.entries[canonicalId];
    if (!contentRef || !Number.isSafeInteger(contentRef.offset) || contentRef.offset < 0
      || !Number.isSafeInteger(contentRef.length) || contentRef.length <= 0
      || contentRef.length > contentAsset.size - contentRef.offset
      || typeof contentRef.sha256 !== "string" || !/^sha256-[a-f0-9]{64}$/.test(contentRef.sha256)) {
      throw new Error(`Offline skill content reference is invalid: ${canonicalId}`);
    }
    if (contentRef.files !== undefined) {
      if (!Array.isArray(contentRef.files) || contentRef.files.length > 10000) throw new Error("Invalid skill file inventory");
      let previous = "";
      for (const file of contentRef.files) {
        validateSkillFilePath(file.path);
        if (file.path <= previous || !["file", "symlink"].includes(file.type)
          || (file.type === "file" && (!Number.isSafeInteger(file.size) || file.size < 0
            || !/^sha256-[a-f0-9]{64}$/.test(file.sha256)))) throw new Error("Invalid skill file record");
        previous = file.path;
      }
    }
    // Keep filter IDs out of prose tokenization. Otherwise "tech" alone
    // would match every technology. Index both the slug and names like C#.
    const technologyTags = [];
    const terms = [...(entry.tags || [])];
    if (entry.former_category) terms.push(entry.former_category);
    for (const id of entry.technologies ?? []) {
      if (typeof id !== "string" || !Object.hasOwn(labels, id)) {
        throw new Error(`Invalid offline technology for ${canonicalId}`);
      }
      terms.push(id, labels[id]);
      technologyTags.push(`tech-${id}`);
    }
    if (technologyTags.length || entry.former_category) topicTags.set(canonicalId, sortedUnique(terms));
    return {
      id: canonicalId,
      name: entry.name || canonicalId,
      description: entry.description || "",
      category: entry.category || "unknown",
      ...(entry.former_category && { formerCategory: entry.former_category }),
      tags: sortedUnique([...(entry.tags || []), ...technologyTags]),
      triggers: sortedUnique(entry.triggers || []),
      searchTokens: sortedUnique(catalogTokensV1([
        canonicalId,
        entry.id,
        entry.name,
        entry.description,
        entry.category,
        ...terms,
        ...(entry.triggers || []),
      ])),
      untrustedContentPath: entry.path || null,
      ...(contentRef.files ? { untrustedFiles: contentRef.files } : {}),
      untrustedContentRef: {
        assetPath: CONTENT_ASSET,
        offset: contentRef.offset,
        length: contentRef.length,
        sha256: contentRef.sha256,
      },
    };
  }).sort((left, right) => compareStrings(left.id, right.id));
  let previousEnd = 0;
  for (const ref of Object.values(contentIndex.entries).sort((a, b) => a.offset - b.offset)) {
    if (ref.offset < previousEnd) throw new Error("Offline catalog content references overlap");
    previousEnd = ref.offset + ref.length;
  }
  if (options.lockSkillIds === true) lockSkillIds(skills);
  const result = {
    schemaVersion: 1,
    package: offline.manifest.package,
    version: offline.manifest.packageVersion,
    digest: offline.digest,
    ...(Object.keys(names).length && { technologyNames: Object.freeze(names) }),
    ...(Object.keys(aliases).length && { technologyAliases: Object.freeze(aliases) }),
    skills,
    ...(offline.manifest.catalogRelease ? { catalogRelease: offline.manifest.catalogRelease } : {}),
  };
  Object.defineProperty(result, "sourceRoot", { value: root });
  function* topicDocuments(content) {
    for (const skill of skills) {
      const { offset, length, sha256: expectedDigest } = skill.untrustedContentRef;
      const bytes = content.subarray(offset, offset + length);
      if (bytes.length !== length || sha256(bytes) !== expectedDigest) {
        throw new Error(`Offline topic content reference is invalid: ${skill.id}`);
      }
      const record = JSON.parse(bytes);
      if (record.id !== skill.id || typeof record.text !== "string" || sha256(record.text) !== record.sha256) {
        throw new Error(`Offline topic content record is invalid: ${skill.id}`);
      }
      yield {
        metadata: [skill.id, sourceIds.get(skill.id), skill.name,
          skill.description, skill.category, ...(topicTags.get(skill.id) ?? skill.tags), ...skill.triggers],
        text: record.text,
      };
    }
  }

  let lookup;
  Object.defineProperty(result, "topicIndex", { value(terms) {
    // Reverify the asset even on a cache hit. Never reuse postings across
    // catalog instances, keep search terms, or expose mutable cached arrays.
    const content = readVerifiedAsset(root, contentAsset);
    if (terms && lookup === undefined) {
      lookup = skills.every((skill) => skill.untrustedContentRef.length <= 1024 * 1024)
        ? compileTopicLookup(topicDocuments(content)) : null;
    }
    if (terms && lookup) return lookup(terms);

    // Full hosted shard builds use text keys. Oversize local catalogs keep
    // the exact streaming path, retaining only the requested postings.
    const index = new Map();
    const wanted = terms && new Set(terms);
    let position = 0;
    for (const fields of topicDocuments(content)) indexTopicFields(index, position++, fields, wanted);
    return index;
  } });
  return result;
}

function syntheticCatalog(skills, identity = {}) {
  const normalized = [...skills].sort((left, right) => compareStrings(left.id, right.id));
  return {
    schemaVersion: 1,
    package: identity.package || "synthetic-aas-catalog",
    version: identity.version || "1.0.0",
    digest: sha256(canonicalJson({ catalogSchemaVersion: versions.catalogSchemaVersion, skills: normalized })),
    skills: normalized,
  };
}

module.exports = { CATALOG_RELEASE_LIMITS, loadBundledCatalog, syntheticCatalog };
