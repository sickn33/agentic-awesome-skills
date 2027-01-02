import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { parseMixkitItem, text } from './assets.mjs';
import { fingerprint, sanitizeSvg, pathPoints, rgbOf, verification, parseArgs, indexSource } from './logos.mjs';

test('preserves the visual fingerprints of the bundled logos', () => {
  const directory = new URL('../public/logos/', import.meta.url);
  const logos = readdirSync(directory).filter(name => name.endsWith('.svg'));
  assert.ok(logos.length > 0);
  for (const name of logos) {
    const source = readFileSync(new URL(name, directory), 'utf8');
    assert.equal(fingerprint(sanitizeSvg(source)), fingerprint(source), name);
  }
});

test('accepts static drawing content and local references in SVG', () => {
  const source = '<svg><defs><path id="shape" d="M0 0"/></defs><use href="#shape"/></svg>';
  assert.match(sanitizeSvg(source), /<use href="#shape"><\/use>/);
});

test('drops unsupported SVG content and remote resources', () => {
  const source = [
    '<svg><metadata>Logo info</metadata>',
    '<path d="M0 0" fill="#222" style="stroke: #333; font-family: serif"/>',
    '<image href="https://example.invalid/logo.png"/></svg>',
  ].join('');
  assert.equal(sanitizeSvg(source),
    '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0" fill="#222" style="stroke: #333"></path><image></image></svg>');
  assert.throws(() => sanitizeSvg('<svg><path></svg>'));
});

test('extracts plain text and decodes HTML entities without using markup', () => {
  assert.equal(text('Film <strong>title</strong> &amp; credit'), 'Film title & credit');
});

test('requires a rendition URL from the requested Mixkit clip', () => {
  const url = 'https://assets.mixkit.co/videos/45/45-720.mp4';
  const page = JSON.stringify({ contentUrl: url });
  assert.equal(parseMixkitItem(page, 45).renditions[0].url, url);
  assert.equal(parseMixkitItem('', '45', { known: url }).renditions[0].url, url);
  assert.deepEqual(parseMixkitItem(page, 46, { known: url }).renditions, []);
});

test('limits malformed paths, corrections and logo metadata', () => {
  assert.throws(() => pathPoints('M0 0Z7'));
  assert.deepEqual(rgbOf('rgb(100% 0% 50%)'), [255, 0, 127.5]);
  assert.throws(() => parseArgs(['get', 'test', '--allow-network=false']));
  assert.equal(verification({page: 'https://example.org', verified: '2099-01-01'}, {}, Date.UTC(2027, 0, 1)).ok, false);
  assert.throws(() => indexSource({ about: 'Written by scripts/logos.mjs.', logos: {
    sample: {name: 'Sample', files: {mark: {path: 'logos/sample.svg', aspect: 'zero'}}},
  } }));
});
