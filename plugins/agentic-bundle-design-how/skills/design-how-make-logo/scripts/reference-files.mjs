import { mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const MAX_IMAGE_BYTES = 16 * 1024 * 1024;

export function referenceFilename(id, url, fallback) {
  const name = String(id);
  if (id == null || !/^[a-z0-9][a-z0-9_-]{0,127}$/i.test(name)) {
    throw new Error('Invalid image identifier');
  }
  const extension = extname(new URL(url).pathname).toLowerCase();
  return name + (/^\.[a-z0-9]{1,6}$/.test(extension) ? extension : fallback);
}

export async function readReferenceImage(response) {
  const chunks = [];
  let size = 0;
  if (!response.body) throw new Error('Image response has no body');
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > MAX_IMAGE_BYTES) throw new Error('Image exceeds the 16 MiB limit');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

export async function writeReference(directory, filename, content) {
  const temporary = await mkdtemp(join(directory, '.reference-'));
  const pending = join(temporary, 'asset');
  try {
    await writeFile(pending, content, { flag: 'wx' });
    // Replace the directory entry atomically without writing through old links.
    await rename(pending, join(directory, filename));
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}
