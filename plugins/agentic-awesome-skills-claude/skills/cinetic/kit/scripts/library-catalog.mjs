// The motion library's catalogue (src/kit/library/catalog/<category>.ts) read from plain Node: each file's entries are
// plain data between `= [` and the closing `];`, read as data without loading any project code. Shared by frames.mjs
// (library, check) and library-docs.mjs.
import fs from 'node:fs';
import { readConstant } from './data-constants.mjs';
import { local, source } from './scope.mjs';
import path from 'node:path';

/**
 * Each category: its folder (src/kit/library/<folder>), its catalogue file (catalog/<category>.ts), its section file
 * (references/<doc>) and its reel (src/films/library/<reel>.tsx, registered as <film>). The order is the catalogue's.
 */
export const CATEGORIES = {
  type: { folder: 'type', doc: 'library-type.md', film: 'library-type', reel: 'ReelType' },
  turn: { folder: 'turns', doc: 'library-turns.md', film: 'library-turns', reel: 'ReelTurns' },
  fx: { folder: 'fx', doc: 'library-fx.md', film: 'library-fx', reel: 'ReelFx' },
  camera: { folder: 'camera', doc: 'library-camera.md', film: 'library-camera', reel: 'ReelCamera' },
  ui: { folder: 'ui', doc: 'library-ui.md', film: 'library-ui', reel: 'ReelUi' },
  host: { folder: 'hosts', doc: 'library-hosts.md', film: 'library-hosts', reel: 'ReelHosts' },
  object: { folder: 'objects', doc: 'library-objects.md', film: 'library-objects', reel: 'ReelObjects' },
  ground: { folder: 'grounds', doc: 'library-grounds.md', film: 'library-grounds', reel: 'ReelGrounds' },
  design: { folder: 'designs', doc: 'library-designs.md', film: 'library-designs', reel: 'ReelDesigns' },
};

/** The catalogue folder of a kit or film project (its root folder), or null when it has none. */
export const catalogDir = (root = process.cwd()) => {
  const d = path.join(root, 'src', 'kit', 'library', 'catalog');
  if (!fs.existsSync(local(d, root))) return null;
  source(path.join(d, 'types.ts'), root);
  return d;
};

// Each file contains one exported array named after its category.
export const arrayOf = (src, file) => {
  const category = path.basename(file, '.ts');
  const entries = readConstant([src], category.toUpperCase(), true);
  if (!Array.isArray(entries) || !entries.length) throw new Error('Empty catalogue category');
  for (const e of entries) {
    if (!e || e.category !== category || typeof e.name !== 'string' || !/^[A-Z]\w*$/.test(e.name) ||
        e.reel?.film !== CATEGORIES[category]?.film || !Number.isSafeInteger(e.reel.from) || e.reel.from < 0 ||
        !Number.isSafeInteger(e.reel.to) || e.reel.to < e.reel.from || e.reel.to > 100000) throw new Error('Invalid catalogue entry');
  }
  return entries;
};

/** The catalogue's entries in catalogue order (category by category); null when the project has no catalogue. */
export function loadLibrary(root = process.cwd()) {
  const dir = catalogDir(root);
  if (!dir) return null;
  const out = [];
  for (const category of Object.keys(CATEGORIES)) {
    const file = path.join(dir, `${category}.ts`);
    out.push(...arrayOf(source(file, root), file));
  }
  return out;
}
