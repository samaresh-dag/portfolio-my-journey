/**
 * Style contract tests: utility classes are plain CSS in this repo, so a class
 * used without a rule would silently do nothing.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const html = read('index.html');
const css = ['styles/portfolio.css', 'styles/utilities.css']
  .map(read)
  .join('\n')
  .replace(/\/\*[^]*?\*\//g, '')
  .replace(/\\(.)/g, '$1'); // `.mt-0\.5` in CSS is the class `mt-0.5` in HTML

const hasRule = (name) => {
  for (let at = css.indexOf(`.${name}`); at !== -1; at = css.indexOf(`.${name}`, at + 1)) {
    if (/[\s{:,.>#]/.test(css[at + name.length + 1])) return true;
  }
  return false;
};

test('every class used in index.html has a CSS rule', () => {
  const used = new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/).filter(Boolean)));
  assert.ok(used.size >= 120, `only ${used.size} classes were found; the pattern no longer matches`);
  assert.deepEqual([...used].filter((name) => !hasRule(name)), []);
});

test('every class switched by the scripts has a CSS rule', () => {
  const used = new Set();
  for (const file of readdirSync(join(ROOT, 'src'), { recursive: true }).filter((f) => f.endsWith('.js'))) {
    const code = read(join('src', file));
    for (const m of code.matchAll(/classList\.(?:add|remove|toggle)\('([^']+)'/g)) used.add(m[1]);
    for (const m of code.matchAll(/className = '([^']+)'/g)) used.add(m[1]);
  }
  assert.ok(used.size >= 15, `only ${used.size} classes were found; the pattern no longer matches`);
  assert.deepEqual([...used].filter((name) => !hasRule(name)), []);
});

test('index.html runs no script from another site', () => {
  const srcs = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(srcs.length > 0);
  assert.deepEqual(srcs.filter((src) => !src.startsWith('./')), []);
});

test('utilities.css loads after portfolio.css, so utility classes win', () => {
  const sheets = [...html.matchAll(/href="\.\/styles\/([\w-]+\.css)"/g)].map((m) => m[1]);
  assert.deepEqual(sheets, ['portfolio.css', 'utilities.css']);
});
