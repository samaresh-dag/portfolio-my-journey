/**
 * Link preview tests: a broken preview is invisible on the site itself,
 * so check the tags and the real size of the image they point at.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const head = readFileSync(join(ROOT, 'index.html'), 'utf8').split('</head>')[0];

function meta(key) {
  const matches = [...head.matchAll(new RegExp(`<meta\\s+(?:name|property)="${key}"\\s+content="([^"]*)"`, 'g'))];
  assert.equal(matches.length, 1, `expected exactly one ${key} tag`);
  return matches[0][1];
}

test('description is present and short enough for search results', () => {
  const { length } = meta('description');
  assert.ok(length >= 50 && length <= 160, `description is ${length} characters`);
});

test('link preview tags are filled in and share one site URL', () => {
  for (const key of ['og:type', 'og:title', 'og:description', 'og:image:alt']) {
    assert.ok(meta(key).length > 0, `${key} is empty`);
  }
  assert.equal(meta('twitter:card'), 'summary_large_image');
  const site = meta('og:url');
  assert.match(site, /^https:\/\/.+\/$/);
  assert.ok(head.includes(`<link rel="canonical" href="${site}" />`), 'canonical differs from og:url');
  assert.ok(meta('og:image').startsWith(site), 'og:image is not under og:url');
});

test('preview image exists and is a PNG of the declared 1200x630 size', () => {
  const file = join(ROOT, meta('og:image').slice(meta('og:url').length));
  assert.ok(existsSync(file), `${file} is missing`);
  const png = readFileSync(file);
  assert.equal(png.toString('latin1', 1, 4), 'PNG');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  assert.equal(meta('og:image:width'), '1200');
  assert.equal(meta('og:image:height'), '630');
});

test('site icon is declared and exists', () => {
  const icon = head.match(/<link rel="icon" href="\.\/([^"]+)"/);
  assert.ok(icon, 'no icon link');
  assert.ok(existsSync(join(ROOT, icon[1])), `${icon[1]} is missing`);
});
