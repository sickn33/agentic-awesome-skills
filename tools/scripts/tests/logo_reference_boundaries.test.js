const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');
const { pathToFileURL } = require('node:url');

const scripts = path.resolve(__dirname, '../../../skills/design-how-make-logo/scripts');

test('reference names are single components and existing links are replaced without touching the target', async () => {
  const { referenceFilename, readReferenceImage, writeReference } = await import(
    pathToFileURL(path.join(scripts, 'reference-files.mjs')).href
  );
  for (const id of ['../asset', 'images/2', '', null]) {
    assert.throws(() => referenceFilename(id, 'https://images.example/file.png', '.img'), /identifier/);
  }
  assert.equal(referenceFilename(42, 'https://images.example/file.PNG?size=large', '.img'), '42.png');
  const chunks = { async *[Symbol.asyncIterator]() {
    for (let count = 0; count <= 16; count += 1) yield Buffer.alloc(1024 * 1024);
  } };
  await assert.rejects(readReferenceImage({ body: chunks }), /16 MiB/);

  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'logo-reference-'));
  try {
    const target = path.join(root, 'keep');
    const alias = path.join(root, '42.png');
    await fs.writeFile(target, 'preserve');
    await fs.link(target, alias);
    await writeReference(root, '42.png', Buffer.from('new reference'));
    assert.equal(await fs.readFile(target, 'utf8'), 'preserve');
    assert.equal(await fs.readFile(alias, 'utf8'), 'new reference');
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('the Are.na credential goes only to its API and remote identifiers are checked', async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'logo-arena-'));
  try {
    const preload = path.join(temp, 'fetch.mjs');
    const output = path.join(temp, 'output');
    await fs.writeFile(preload, `
      import assert from 'node:assert/strict';
      globalThis.fetch = async (target, options) => {
        if (target.origin === 'https://api.are.na') {
          assert.equal(options.headers.Authorization, 'Bearer fixture-only');
          assert.equal(options.redirect, 'error');
          return Response.json({data: [
            {id: 42, type: 'Image', image: {src: 'https://images.example/image.png'}},
            {id: '../invalid', type: 'Image', image: {src: 'https://unexpected.invalid/image.png'}}
          ], meta: {has_more_pages: false}});
        }
        assert.equal(target.origin, 'https://images.example');
        assert.equal(options.headers.Authorization, undefined);
        return new Response('image');
      };
    `);
    const result = spawnSync(process.execPath, [
      '--import', pathToFileURL(preload).href, path.join(scripts, 'fetch_arena.mjs'), 'demo', output, '2',
    ], { env: { ...process.env, ARENA_TOKEN: 'fixture-only' }, encoding: 'utf8', timeout: 5000 });
    assert.equal(result.status, 0, result.stderr);
    const manifest = JSON.parse(await fs.readFile(path.join(output, 'manifest.json'), 'utf8'));
    assert.deepEqual(manifest.items.map(({ id }) => id), [42]);
    assert.equal(await fs.readFile(path.join(output, 'demo', '42.png'), 'utf8'), 'image');
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});
