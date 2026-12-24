"use strict";

const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { execFile } = require("node:child_process");
const run = require("node:util").promisify(execFile);
const { REQUIRED_RUNTIME_FILES, RUNTIME_ARCHIVE_LIMITS: limits } = require("../cache/runtime");
const { maxFileBytesForPath } = require("../cache/limits");
const { validateRelativeAssetPath, collisionKey } = require("../cache/scan");
const { npmPackageForVersion } = require("../npm-package");

const repository = "sickn33/agentic-awesome-skills";
const paths = [...REQUIRED_RUNTIME_FILES, "package-lock.json", "tools/bin/aas.js",
  "tools/lib/aas-v1", "data/aas-v1", "skills", "schemas/aas-v1"];
function requireIdentity(ok) {
  if (!ok) throw Object.assign(new Error("Invalid release identity"), { code: "AAS_UPDATE_RELEASE_INVALID" });
}

async function github(endpoint) {
  const response = await fetch(`https://api.github.com/repos/${repository}/${endpoint}`, {
    redirect: "error", signal: AbortSignal.timeout(10000), headers: { "User-Agent": "AAS-Update" },
  });
  requireIdentity(response.status === 200);
  let length = 0;
  const chunks = [];
  for await (const chunk of response.body) {
    length += chunk.length;
    requireIdentity(length <= 1024 * 1024);
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}

async function resolveRelease(version, get = github) {
  requireIdentity(/^\d+\.\d+\.\d+$/.test(version));
  const tag = "v" + version;
  const release = await get("releases/tags/" + tag);
  requireIdentity(release.tag_name === tag && release.draft === false && release.prerelease === false
    && release.html_url === `https://github.com/${repository}/releases/tag/${tag}`);
  const ref = await get("git/ref/tags/" + tag);
  requireIdentity(ref.ref === "refs/tags/" + tag);
  let object = ref.object;
  if (object.type === "tag") {
    requireIdentity(/^[a-f0-9]{40}$/.test(object.sha));
    const annotated = await get("git/tags/" + object.sha);
    requireIdentity(annotated.tag === tag && annotated.sha === object.sha);
    object = annotated.object;
  }
  requireIdentity(object.type === "commit" && /^[a-f0-9]{40}$/.test(object.sha));
  return object.sha;
}

// Check the filtered Git tree before materializing files. The repository also
// contains two legacy symlink aliases. Neither is part of the installed runtime.
function checkTree(tree) {
  const names = new Set();
  let total = 0;
  for (const row of tree.split("\0").filter(Boolean)) {
    const match = /^(\d+) blob ([a-f0-9]{40}) +([0-9]+)\t(.+)$/u.exec(row);
    requireIdentity(match);
    const [, mode, , size, name] = match;
    if (mode === "120000" && ["skills/pdf", "skills/xlsx"].includes(name)) continue;
    validateRelativeAssetPath(name);
    requireIdentity(/^100(644|755)$/.test(mode) && !names.has(collisionKey(name)));
    names.add(collisionKey(name));
    total += Number(size);
    requireIdentity(names.size <= limits.maxEntries && total <= limits.maxExpandedTotalBytes
      && Number(size) <= maxFileBytesForPath(name, limits.maxSingleFileBytes));
  }
  requireIdentity(REQUIRED_RUNTIME_FILES.every(name => names.has(collisionKey(name))));
}

async function withRelease(version, commit, use) {
  requireIdentity(/^\d+\.\d+\.\d+$/.test(version) && /^[a-f0-9]{40}$/.test(commit));
  const dir = await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()), "aas-release-"));
  try {
    const source = path.join(dir, "source");
    await fs.mkdir(source, { mode: 0o700 });
    const env = { PATH: process.env.PATH, HOME: dir, USERPROFILE: dir, TMPDIR: dir, TEMP: dir, TMP: dir,
      GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: path.join(dir, "empty"), GIT_TERMINAL_PROMPT: "0" };
    if (process.platform === "win32") env.SystemRoot = process.env.SystemRoot;
    const options = { cwd: source, env, timeout: 180000, maxBuffer: 8 * 1024 * 1024 };
    const git = async (...args) => (await run("git", args, options)).stdout;
    await git("init", "--quiet", "--template=");
    await git("-c", "http.followRedirects=false", "-c", "fetch.fsckObjects=true", "fetch", "--quiet",
      "--no-tags", "--depth=1", `https://github.com/${repository}.git`, "refs/tags/v" + version);
    requireIdentity((await git("rev-parse", "FETCH_HEAD^{commit}")).trim() === commit);
    checkTree(await git("ls-tree", "-rlz", commit, "--", ...paths));
    await git("checkout", commit, "--", ...paths, ":(exclude)skills/pdf", ":(exclude)skills/xlsx");
    const manifest = JSON.parse(await fs.readFile(path.join(source, "package.json"), "utf8"));
    requireIdentity(manifest.version === version && manifest.name === npmPackageForVersion(version));
    const lock = JSON.parse(await fs.readFile(path.join(source, "package-lock.json"), "utf8"));
    requireIdentity(lock.version === version && lock.name === manifest.name);
    for (const [name, entry] of Object.entries(lock.packages)) {
      if (name) requireIdentity(/^https:\/\/registry\.npmjs\.org\//.test(entry.resolved)
        && /^sha512-[A-Za-z0-9+/]{86}==$/.test(entry.integrity));
    }
    const args = ["ci", "--ignore-scripts", "--omit=dev", "--no-audit", "--no-fund", "--cache", path.join(dir, "npm")];
    if (process.platform === "win32") {
      await run(process.execPath, [path.join(path.dirname(process.execPath), "node_modules/npm/bin/npm-cli.js"), ...args], options);
    } else await run("npm", args, options);
    return await use(source);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

module.exports = { resolveRelease, withRelease, checkTree };
