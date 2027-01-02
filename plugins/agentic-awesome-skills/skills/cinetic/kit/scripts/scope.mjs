// Helpers for a trusted, private project with a single writer. These checks are not a sandbox.
import fs from 'node:fs';
import path from 'node:path';

export function local(file, root = process.cwd()) {
  if (typeof file !== 'string' || !file || /[\x00-\x1f\x7f]/.test(file) || /^[\\/]{2}/.test(file)) throw new Error('Expected a local path');
  const full = path.resolve(root, file);
  const rel = path.relative(root, full);
  if (path.isAbsolute(rel) || rel.split(path.sep)[0] === '..' || rel.includes(':')) throw new Error('Path outside the approved directory');
  let at = path.parse(full).root;
  const parts = full.slice(at.length).split(path.sep);
  for (const [i, part] of parts.entries()) {
    at = path.join(at, part);
    const st = fs.lstatSync(at, { throwIfNoEntry: false });
    if (!st) break;
    if (st.isSymbolicLink() || (!st.isDirectory() && (i < parts.length - 1 || !st.isFile() || st.nlink !== 1))) {
      throw new Error('Refusing linked or special paths');
    }
  }
  return full;
}

export function input(file, root = process.cwd(), limit = 2 ** 31) {
  const full = local(file, root);
  const st = fs.lstatSync(full);
  if (!st.isFile() || st.size > limit) throw new Error('Expected a bounded regular file');
  return full;
}

export const source = (file, root) => fs.readFileSync(input(file, root, 2 ** 21), 'utf8');

export function fresh(file, root = process.cwd()) {
  const full = local(file, root);
  if (fs.existsSync(full)) throw new Error('Output already exists. Choose a new name');
  fs.mkdirSync(path.dirname(full), { recursive: true, mode: 0o700 });
  return full;
}

export const exclusive = { flag: 'wx', mode: 0o600 };

export function scratch(dir, work) {
  const parent = local(dir);
  fs.mkdirSync(parent, { recursive: true, mode: 0o700 });
  const temp = fs.mkdtempSync(path.join(parent, '_cinetic_'));
  try { return work(temp); }
  finally { fs.rmSync(temp, { recursive: true, force: true }); }
}
