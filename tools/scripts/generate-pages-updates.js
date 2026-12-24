#!/usr/bin/env node
'use strict';
// Publish the stable-release update feed used by local update checks.
//
// The feed is generated into the Pages build output and is deliberately
// deterministic: it carries only the release version, the published skill
// count, an editorial level, short editorial highlights and the release URL.
// A prerelease build never writes the file, so an existing stable feed in the
// same output directory is left byte-identical.

const fs = require('node:fs');
const { validateNotice } = require('../lib/aas-v1/updates/notices');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const DEFAULT_DIST = path.join(REPO_ROOT, 'apps', 'web-app', 'dist');
const DEFAULT_EDITORIAL = path.join(REPO_ROOT, 'data', 'update-highlights.json');
const REPOSITORY = 'sickn33/agentic-awesome-skills';
const OUTPUT_FILE = path.join('updates', 'latest.json');
const LEVELS = new Set(['ordinary', 'recommended', 'critical']);
const CORE_VERSION = '(?:0|[1-9]\\d*)\\.(?:0|[1-9]\\d*)\\.(?:0|[1-9]\\d*)';
const STABLE_VERSION = new RegExp(`^${CORE_VERSION}$`);
const PRERELEASE_VERSION = new RegExp(`^${CORE_VERSION}-[0-9A-Za-z.-]+(?:\\+[0-9A-Za-z.-]+)?$`);
const MAX_HIGHLIGHT_LENGTH = 120;

function isStableVersion(version) {
  return typeof version === 'string' && STABLE_VERSION.test(version);
}

function isPrereleaseVersion(version) {
  return typeof version === 'string' && PRERELEASE_VERSION.test(version);
}

function normalizeHighlights(highlights = []) {
  if (!Array.isArray(highlights)) throw new Error('Update highlights must be an array');
  return highlights.map((highlight, index) => {
    if (typeof highlight !== 'string') {
      throw new Error(`Update highlight ${index + 1} must be a string`);
    }
    const text = highlight.trim();
    if (!text) throw new Error(`Update highlight ${index + 1} must not be empty`);
    if (/[\r\n]/.test(text)) throw new Error(`Update highlight ${index + 1} must be a single line`);
    if (text.length > MAX_HIGHLIGHT_LENGTH) {
      throw new Error(`Update highlight ${index + 1} must be at most ${MAX_HIGHLIGHT_LENGTH} characters`);
    }
    return text;
  });
}

function releaseUrl(version) {
  if (!isStableVersion(version)) {
    throw new Error('Release URLs require a stable X.Y.Z version');
  }
  return `https://github.com/${REPOSITORY}/releases/tag/v${version}`;
}

function buildLatestUpdate({ version, skillCount, level = 'ordinary', highlights = [] }) {
  if (!isStableVersion(version)) {
    throw new Error('updates/latest.json is generated only for stable releases');
  }
  if (!Number.isSafeInteger(skillCount) || skillCount <= 0) {
    throw new Error('skillCount must be a positive integer');
  }
  if (!LEVELS.has(level)) {
    throw new Error(`level must be one of ${[...LEVELS].join(', ')}`);
  }
  return validateNotice({
    version,
    skillCount,
    level,
    highlights: normalizeHighlights(highlights),
    url: releaseUrl(version),
  });
}

function readJson(filePath, label) {
  let source;
  try {
    source = fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    throw new Error(`${label} could not be read: ${error.message}`);
  }
  try {
    return JSON.parse(source);
  } catch (error) {
    throw new Error(`${label} is not valid JSON: ${error.message}`);
  }
}

function readSkillCount(distDirectory) {
  const catalog = readJson(path.join(distDirectory, 'skills.json'), 'Published skill catalog');
  if (!Array.isArray(catalog) || catalog.length === 0) {
    throw new Error('Published skill catalog must be a non-empty array');
  }
  return catalog.length;
}

// Editorial copy is optional. A record for another release is stale, so it is
// ignored instead of leaking old highlights into a new stable feed.
function editorialFor(payload, version) {
  if (payload === undefined) return {};
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Update editorial file must contain a JSON object');
  }
  if (typeof payload.version !== 'string' || !payload.version) {
    throw new Error('Update editorial file must declare the release version');
  }
  if (payload.version !== version) return {};
  return { level: payload.level, highlights: payload.highlights };
}

function resolveEditorial(filePath, version) {
  if (!filePath) return {};
  const stat = fs.lstatSync(filePath, { throwIfNoEntry: false });
  if (!stat) return {};
  if (!stat.isFile() || stat.isSymbolicLink()) {
    throw new Error('Update editorial path must be a regular file');
  }
  return editorialFor(readJson(filePath, 'Update editorial file'), version);
}

function assertInside(directory, candidate, label) {
  const relative = path.relative(directory, candidate);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`${label} must stay inside the Pages output directory`);
  }
}

function writeLatestUpdate(distDirectory, options) {
  const { version } = options;
  if (isPrereleaseVersion(version)) return { written: false, reason: 'prerelease' };
  if (!isStableVersion(version)) throw new Error(`Unsupported release version: ${version}`);

  const root = path.resolve(distDirectory);
  const rootStat = fs.lstatSync(root, { throwIfNoEntry: false });
  if (!rootStat || !rootStat.isDirectory() || rootStat.isSymbolicLink()) {
    throw new Error('Pages output directory must be a real directory');
  }

  const target = path.resolve(root, OUTPUT_FILE);
  assertInside(root, target, 'updates/latest.json');
  const directory = path.dirname(target);
  const directoryStat = fs.lstatSync(directory, { throwIfNoEntry: false });
  if (directoryStat && (!directoryStat.isDirectory() || directoryStat.isSymbolicLink())) {
    throw new Error('updates directory must be a real directory');
  }
  const existing = fs.lstatSync(target, { throwIfNoEntry: false });
  if (existing && (!existing.isFile() || existing.isSymbolicLink())) {
    throw new Error('updates/latest.json must be a regular file');
  }

  const skillCount = options.skillCount === undefined ? readSkillCount(root) : options.skillCount;
  const record = buildLatestUpdate({
    version,
    skillCount,
    level: options.level,
    highlights: options.highlights,
  });
  const bytes = `${JSON.stringify(record, null, 2)}\n`;

  fs.mkdirSync(directory, { recursive: true });
  const temporary = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, bytes);
  try {
    fs.renameSync(temporary, target);
  } catch (error) {
    fs.rmSync(temporary, { force: true });
    throw error;
  }
  return { written: true, path: target, record };
}

function main(argv) {
  const args = [...argv];
  const positional = [];
  let editorialPath = DEFAULT_EDITORIAL;
  while (args.length) {
    const arg = args.shift();
    if (arg === '--editorial') {
      const value = args.shift();
      if (!value) throw new Error('--editorial requires a file path');
      editorialPath = path.resolve(value);
    } else if (arg.startsWith('--')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  if (positional.length > 1) {
    throw new Error('Usage: generate-pages-updates.js [dist-directory] [--editorial file]');
  }
  const distDirectory = positional.length ? path.resolve(positional[0]) : DEFAULT_DIST;
  const version = readJson(path.join(REPO_ROOT, 'package.json'), 'package.json').version;
  const editorial = resolveEditorial(editorialPath, version);
  const result = writeLatestUpdate(distDirectory, { version, ...editorial });
  if (!result.written) {
    console.log(`Skipped updates/latest.json for prerelease v${version}; no stable feed was overwritten.`);
    return result;
  }
  console.log(`Wrote updates/latest.json for v${version} with ${result.record.skillCount} skills.`);
  return result;
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`Pages update feed failed: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = {
  LEVELS,
  MAX_HIGHLIGHT_LENGTH,
  OUTPUT_FILE,
  REPOSITORY,
  buildLatestUpdate,
  editorialFor,
  isPrereleaseVersion,
  isStableVersion,
  readSkillCount,
  releaseUrl,
  resolveEditorial,
  writeLatestUpdate,
};
