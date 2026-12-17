"use strict";

const OFFLINE_CORPUS_PATH = "data/aas-v1/skill-content.v1.ndjson";
const PACKAGED_OFFLINE_CORPUS_PATH = `package/${OFFLINE_CORPUS_PATH}`;
const STANDARD_MAX_FILE_BYTES = 32 * 1024 * 1024;
// The offline corpus grows with the catalog. Keep the generic per-file bound
// at 32 MiB and allow only the exact packaged or local corpus path this bound.
const OFFLINE_CORPUS_MAX_BYTES = 64 * 1024 * 1024;

function isOfflineCorpusPath(relativePath) {
  return relativePath === OFFLINE_CORPUS_PATH || relativePath === PACKAGED_OFFLINE_CORPUS_PATH;
}

function maxFileBytesForPath(relativePath, maxFileBytes) {
  if (!isOfflineCorpusPath(relativePath)) return maxFileBytes;
  if (maxFileBytes < STANDARD_MAX_FILE_BYTES) return maxFileBytes;
  if (maxFileBytes === STANDARD_MAX_FILE_BYTES) return OFFLINE_CORPUS_MAX_BYTES;
  return Math.min(maxFileBytes, OFFLINE_CORPUS_MAX_BYTES);
}

module.exports = {
  OFFLINE_CORPUS_MAX_BYTES,
  OFFLINE_CORPUS_PATH,
  PACKAGED_OFFLINE_CORPUS_PATH,
  isOfflineCorpusPath,
  maxFileBytesForPath,
};
