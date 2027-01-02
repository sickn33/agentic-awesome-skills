// Stamps identify kit contents without persisting or trusting paths from another machine.
import { local, source, exclusive } from './scope.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const STAMP = 'cinetic-kit.json';

export const scripts = [
  'assets.mjs', 'asset-imports.test.mjs', 'footage-recipes.json', 'frames.mjs', 'kit-version.mjs', 'data-constants.mjs',
  'library-catalog.mjs', 'library-props.mjs', 'logo-brands.json', 'logos.mjs', 'music-shortlist.json',
  'scope.mjs', 'sfx-catalogue.json', 'sfx.mjs',
];

const files = (root) => {
  const out = [];
  const walk = (rel) => {
    const abs = local(rel, root);
    if (fs.statSync(abs).isDirectory()) {
      for (const e of fs.readdirSync(abs).sort()) walk(path.join(rel, e));
    } else if (/\.tsx?$/.test(rel)) out.push(rel);
  };
  walk(path.join('src', 'kit'));
  walk(path.join('src', 'Sheet.tsx'));
  for (const e of scripts) out.push(path.join('scripts', e));
  return out;
};

/** The kit version of a folder (the skill's kit or a project): a short hash of its kit files and their newest date. */
export function kitVersion(root) {
  const h = crypto.createHash('sha256');
  let newest = 0;
  for (const rel of files(root)) {
    const abs = local(rel, root);
    h.update(rel.split(path.sep).join('/'));
    h.update('\0');
    h.update(source(abs, root).replace(/\r\n/g, '\n'));
    h.update('\0');
    newest = Math.max(newest, fs.statSync(abs).mtimeMs);
  }
  return { version: h.digest('hex').slice(0, 12), date: new Date(newest || Date.now()).toISOString().slice(0, 10) };
}

/** Writes the stamp into a new project. */
export function stampKit(kitRoot, project) {
  const v = kitVersion(kitRoot);
  fs.writeFileSync(local(STAMP, project), JSON.stringify(v, null, 2) + '\n', exclusive);
  return v;
}

export function staleKitWarning(project = '.') {
  if (!process.env.CINETIC_KIT) return null;
  try {
    const s = JSON.parse(source(STAMP, project));
    if (!/^[a-f0-9]{12}$/.test(s.version)) throw new Error('Invalid kit stamp');
    const now = kitVersion(path.resolve(process.env.CINETIC_KIT));
    if (now.version === s.version) return null;
    return `the original kit (${s.version}) differs from the selected one (${now.version}). Compare in a fresh project and preserve local edits`;
  } catch {
    return 'could not compare the project stamp with CINETIC_KIT';
  }
}
