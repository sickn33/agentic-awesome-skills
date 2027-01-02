// Adapted from unslop by Damir Sokolovsky (@heydamir), CC BY 4.0.
// AAS helpers assume a private project tree with no concurrent writers.
import { lstatSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";

export function localFile(name, suffix, { input = false } = {}) {
  if (!name || name.split(/[\\/]/).includes("..") || !suffix.test(name) || /[\0-\x1f]/.test(name)) throw new Error("Invalid file name");
  const file = resolve(name);
  const rel = relative(process.cwd(), file);
  if (!rel || isAbsolute(rel) || rel.split(sep).includes("..") || rel.includes(":")) {
    throw new Error("Choose a path inside the current private workspace");
  }
  const parents = rel.split(sep).slice(0, -1);
  let current = process.cwd();
  for (const dir of parents) {
    current = join(current, dir);
    if (!lstatSync(current).isDirectory()) throw new Error("Expected an existing directory without links");
  }
  const entry = lstatSync(file, { throwIfNoEntry: false });
  if (input) {
    if (!entry?.isFile() || entry.nlink !== 1 || entry.size > 8 * 1024 * 1024) {
      throw new Error("Expected a regular, unlinked story file up to 8 MiB");
    }
  } else if (entry) {
    throw new Error("Output already exists. Choose a new path.");
  }
  return file;
}

export async function launch(headless = true) {
  // Resolve only the dependency installed with this reviewed tool.
  const { chromium } = await import("playwright");
  return chromium.launch({ headless, chromiumSandbox: true, timeout: 30000 });
}
