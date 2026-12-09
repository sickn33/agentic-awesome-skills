"use strict";

const fs = require("node:fs");
const path = require("node:path");
const versions = require("./versions");
const { canonicalJson, sha256 } = require("./canonical-json");
const { compareStrings, sortedUnique, tokenize } = require("./normalize");
const { indexTopicFields } = require("./topic-index");
const { validateInstance } = require("./schema-validator");
const { validateSkillFilePath } = require("./skill-files");

const OFFLINE_MANIFEST = "data/aas-v1/catalog-manifest.v1.json";
const CONTENT_INDEX = "data/aas-v1/skill-content-index.v1.json";
const CONTENT_ASSET = "data/aas-v1/skill-content.v1.ndjson";
const CATALOG_ASSET = "data/catalog.json";
const { isAasNpmPackage } = require("./npm-package");

function readVerifiedAsset(root, asset) {
  if (!asset || typeof asset.path !== "string" || /[\\\x00-\x1f]/.test(asset.path)
    || asset.path.startsWith("/") || asset.path.split("/").some((segment) => !segment || segment === "." || segment === "..")) {
    throw new Error("Offline catalog contains an unsafe asset path");
  }
  const filePath = path.resolve(root, ...asset.path.split("/"));
  if (filePath !== root && !filePath.startsWith(`${root}${path.sep}`)) throw new Error("Offline catalog asset escaped package root");
  const stat = fs.lstatSync(filePath);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 || stat.size !== asset.size) {
    throw new Error(`Offline catalog asset is unsafe or changed: ${asset.path}`);
  }
  const bytes = fs.readFileSync(filePath);
  if (sha256(bytes) !== asset.sha256) throw new Error(`Offline catalog asset digest mismatch: ${asset.path}`);
  return bytes;
}

function loadOfflineIdentity(root) {
  const manifestPath = path.join(root, ...OFFLINE_MANIFEST.split("/"));
  const text = fs.readFileSync(manifestPath, "utf8");
  const manifest = JSON.parse(text);
  validateInstance("catalog-manifest.schema.json", manifest, "AAS_CATALOG_MANIFEST_SCHEMA_INVALID");
  if (`${canonicalJson(manifest)}\n` !== text || manifest.schemaVersion !== 1 || manifest.digestVersion !== 1
    || !isAasNpmPackage(manifest.package) || typeof manifest.packageVersion !== "string"
    || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(manifest.packageVersion)
    || manifest.catalogSchemaVersion !== versions.catalogSchemaVersion || !Array.isArray(manifest.assets)) {
    throw new Error("Offline catalog manifest is invalid or incompatible");
  }
  const verifiedAssets = new Map();
  const assets = manifest.assets.map((asset) => {
    const bytes = readVerifiedAsset(root, asset);
    verifiedAssets.set(asset.path, bytes);
    return { path: asset.path, size: bytes.length, sha256: sha256(bytes) };
  }).sort((left, right) => compareStrings(left.path, right.path));
  const digest = sha256(canonicalJson({ digestVersion: 1, assets }));
  const indexAsset = manifest.assets.find((asset) => asset.path === CONTENT_INDEX);
  if (!indexAsset) throw new Error("Offline catalog content index is missing");
  const contentIndex = JSON.parse(verifiedAssets.get(indexAsset.path));
  const indexedSkillCount = Object.keys(contentIndex?.entries || {}).length;
  if (digest !== manifest.catalogDigest || !Number.isSafeInteger(manifest.skillCount)
    || manifest.skillCount <= 0 || manifest.skillCount !== indexedSkillCount) {
    throw new Error("Offline catalog identity mismatch");
  }
  return { digest, manifest, contentIndex, verifiedAssets };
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
  const sourceIds = new Map();
  const skills = (raw.skills || []).map((entry) => {
    const canonicalId = entry.canonical_id || entry.id;
    sourceIds.set(canonicalId, entry.id);
    const contentRef = offline.contentIndex.entries?.[canonicalId];
    if (!contentRef || !Number.isSafeInteger(contentRef.offset) || !Number.isSafeInteger(contentRef.length)
      || !/^sha256-[a-f0-9]{64}$/.test(contentRef.sha256)) {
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
    return {
      id: canonicalId,
      name: entry.name || canonicalId,
      description: entry.description || "",
      category: entry.category || "unknown",
      tags: sortedUnique(entry.tags || []),
      triggers: sortedUnique(entry.triggers || []),
      searchTokens: sortedUnique(tokenize([
        canonicalId,
        entry.id,
        entry.name,
        entry.description,
        entry.category,
        ...(entry.tags || []),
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
  const result = {
    schemaVersion: 1,
    package: offline.manifest.package,
    version: offline.manifest.packageVersion,
    digest: offline.digest,
    skills,
    ...(offline.manifest.catalogRelease ? { catalogRelease: offline.manifest.catalogRelease } : {}),
  };
  Object.defineProperty(result, "sourceRoot", { value: root });
  let lastTopicLookup;
  const contentAsset = offline.manifest.assets.find((asset) => asset.path === CONTENT_ASSET);
  Object.defineProperty(result, "topicIndex", { value(terms) {
    const key = terms && JSON.stringify(terms);
    if (lastTopicLookup && lastTopicLookup.key === key) return lastTopicLookup.index;
    const content = readVerifiedAsset(root, contentAsset);
    const index = new Map();
    const wanted = terms && new Set(terms);
    for (const [position, skill] of skills.entries()) {
      const { offset, length, sha256: expectedDigest } = skill.untrustedContentRef;
      const bytes = content.subarray(offset, offset + length);
      if (bytes.length !== length || sha256(bytes) !== expectedDigest) {
        throw new Error(`Offline topic content reference is invalid: ${skill.id}`);
      }
      const record = JSON.parse(bytes);
      if (record.id !== skill.id || typeof record.text !== "string") {
        throw new Error(`Offline topic content record is invalid: ${skill.id}`);
      }
      indexTopicFields(index, position, {
        metadata: [skill.id, sourceIds.get(skill.id), skill.name,
          skill.description, skill.category, ...skill.tags, ...skill.triggers],
        text: record.text,
      }, wanted);
    }
    if (key) lastTopicLookup = { key, index };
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

module.exports = { loadBundledCatalog, syntheticCatalog };
