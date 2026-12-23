const fs = require("fs");
const path = require("path");

function isPathInside(basePath, candidatePath) {
  const base = fs.existsSync(basePath) ? getRealPath(basePath) : path.resolve(basePath);
  const candidate = path.resolve(candidatePath);
  const relative = path.relative(base, candidate);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function getRealPath(targetPath) {
  if (typeof fs.realpathSync.native === "function") {
    return fs.realpathSync.native(targetPath);
  }
  return fs.realpathSync(targetPath);
}

function resolveSafeRealPath(rootPath, targetPath) {
  const realPath = getRealPath(targetPath);
  return isPathInside(rootPath, realPath) ? realPath : null;
}

function assertSafeInstallAncestors(rootPath) {
  let current = path.parse(rootPath).root;
  for (const part of path.relative(current, rootPath).split(path.sep).filter(Boolean)) {
    current = path.join(current, part);
    let stat;
    try { stat = fs.lstatSync(current); }
    catch (error) { if (error.code === "ENOENT") break; throw error; }
    if (stat.isSymbolicLink()) {
      // macOS /tmp and /var aliases are root-owned and not user-replaceable.
      if (process.platform !== "darwin" || !["/tmp", "/var", "/etc"].includes(current)
        || stat.uid !== 0) {
        throw new Error(`Refusing unsafe install ancestor symlink: ${current}`);
      }
    }
  }
}

module.exports = {
  assertSafeInstallAncestors,
  getRealPath,
  isPathInside,
  resolveSafeRealPath,
};
