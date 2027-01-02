// AAS: operate in a private, approved, single-writer project. Never trust a
// manifest as permission to replace a file or traverse a linked directory.
import { lstatSync, mkdtempSync, linkSync, rmSync, writeFileSync, renameSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

export function localPath(root, name, { dir = false, fresh = false, max = 8 * 1024 * 1024 } = {}) {
  if (typeof name !== "string" || !name || /[\x00-\x1f\x7f]/.test(name) ||
      name.split(/[\\/]/).includes("..")) throw new Error("Invalid project path");
  const base = resolve(root);
  const target = resolve(base, name);
  const rel = relative(base, target);
  if (!rel || isAbsolute(rel) || rel.split(sep)[0] === "..") throw new Error("Outside project");
  const parts = rel.split(sep);
  let current = base;
  const parent = lstatSync(base, { throwIfNoEntry: false });
  if (parent && !parent.isDirectory()) throw new Error("Expected an unlinked project directory");
  for (const [i, part] of parts.entries()) {
    if (/[\\:*?"<>|]|[. ]$/.test(part) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part))
      throw new Error("Unsupported filename");
    current = join(current, part);
    const st = lstatSync(current, { throwIfNoEntry: false });
    if (!st) continue;
    if (fresh && current === target) throw new Error("Output already exists");
    if (dir || i < parts.length - 1) {
      if (!st.isDirectory()) throw new Error("Expected an unlinked directory");
    } else if (!st.isFile() || st.nlink !== 1 || st.size > max) {
      throw new Error("Expected a bounded, unlinked regular file");
    }
  }
  return target;
}

// Stage privately on the destination volume. Linking fails if a file appears
// during processing. Only derived indexes and approved preference edits replace.
export function stage(target) {
  const temp = mkdtempSync(join(dirname(target), ".media-stage-"));
  return {
    file: join(temp, "pending"),
    close() { rmSync(temp, { recursive: true, force: true }); },
  };
}

export function storeFile(target, bytes, replace = false) {
  const tmp = stage(target);
  try {
    writeFileSync(tmp.file, bytes, { flag: "wx", mode: 0o600 });
    if (replace) renameSync(tmp.file, target);
    else linkSync(tmp.file, target);
  } finally {
    tmp.close();
  }
}

export function privateFile(name, opts) {
  return localPath(process.cwd(), name, opts);
}

// Limit demuxers as well as protocols. A playlist may reference other files.
export const mediaFlags = ["-protocol_whitelist", "file", "-format_whitelist",
  "mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,avi,mp3,flac,wav,aac,ogg,aiff"];
