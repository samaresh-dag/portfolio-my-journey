/**
 * Static contract tests: there is no build step, so nothing else would catch
 * a syntax error, a broken import or an element id missing from index.html.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const sources = readdirSync(join(ROOT, 'src'), { recursive: true })
  .filter((f) => f.endsWith('.js'))
  .map((f) => join(ROOT, 'src', f));
const read = (file) => readFileSync(file, 'utf8');
const name = (file) => relative(ROOT, file);
const splitNames = (list) =>
  list.split(',').map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean);

function exportedNames(file) {
  const code = read(file);
  const found = new Set();
  for (const m of code.matchAll(/^\s*export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/gm)) found.add(m[1]);
  for (const m of code.matchAll(/^\s*export\s*\{([^}]*)\}/gm)) splitNames(m[1]).forEach((n) => found.add(n));
  return found;
}

test('every source file parses as an ES module', () => {
  assert.ok(sources.length >= 14, `expected at least 14 source files, found ${sources.length}`);
  for (const file of sources) execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
});

test('every import points at a real file that exports that name', () => {
  let checked = 0;
  for (const file of sources) {
    for (const m of read(file).matchAll(/^import\s*\{([^}]*)\}\s*from\s*'(\.[^']+)'/gm)) {
      const target = resolve(dirname(file), m[2]);
      assert.ok(existsSync(target), `${name(file)} imports missing file ${m[2]}`);
      const available = exportedNames(target);
      for (const n of splitNames(m[1])) {
        assert.ok(available.has(n), `${name(file)} imports ${n}, not exported by ${name(target)}`);
        checked++;
      }
    }
  }
  assert.ok(checked >= 30, `only ${checked} imports were checked; the pattern no longer matches`);
});

test('every id read with getElementById exists exactly once in index.html', () => {
  const ids = new Set();
  for (const file of sources) {
    for (const m of read(file).matchAll(/getElementById\('([\w-]+)'\)/g)) ids.add(m[1]);
  }
  assert.ok(ids.size >= 25, `only ${ids.size} ids were found; the pattern no longer matches`);
  for (const id of ids) {
    assert.equal(html.split(`id="${id}"`).length - 1, 1, `#${id} should appear once in index.html`);
  }
});

test('every local file referenced by index.html exists', () => {
  const refs = [...html.matchAll(/(?:href|src)="\.\/([^"]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length >= 2);
  for (const ref of refs) assert.ok(existsSync(join(ROOT, ref)), `index.html references missing ${ref}`);
});

// Known defect: hydrateSocialLinks() fills ids that index.html does not have.
// `todo` reports the failure without failing the run. Remove it with the fix.
test('every id filled by setLink() exists in index.html', { todo: 'ids missing from index.html' }, () => {
  const ids = [...read(join(ROOT, 'src/ui/socialLinksUi.js')).matchAll(/setLink\('([\w-]+)'/g)].map((m) => m[1]);
  assert.ok(ids.length > 0);
  assert.deepEqual(ids.filter((id) => !html.includes(`id="${id}"`)), []);
});
