/**
 * Layout test: opens the real page in headless Chrome at phone, tablet and
 * desktop sizes and fails if cards and text overlap or leave the screen.
 * The measuring happens in tools/layout-check.html.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const chrome = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((path) => path && existsSync(path));

// Skipping is fine on a laptop without Chrome, but CI must never skip silently.
const skip = !chrome && !process.env.CI && 'Chrome not found; set CHROME_PATH to run this test';

function serve(onReport) {
  const server = createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/report') {
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', () => {
        res.end();
        onReport(JSON.parse(body));
      });
      return;
    }
    const file = resolve(ROOT, `.${decodeURIComponent(new URL(req.url, 'http://localhost').pathname)}`);
    if (!file.startsWith(ROOT + sep) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}

test('nothing overlaps or leaves the screen at 17 screen sizes', { skip, timeout: 60_000 }, async () => {
  assert.ok(chrome, 'Chrome not found');
  const profile = mkdtempSync(join(tmpdir(), 'layout-test-'));
  let onReport;
  const reported = new Promise((done) => (onReport = done));
  const server = await serve(onReport);
  const url = `http://127.0.0.1:${server.address().port}/tools/layout-check.html`;
  const args = ['--headless=new', '--no-first-run', '--mute-audio', `--user-data-dir=${profile}`];
  if (process.env.CI) args.push('--no-sandbox'); // hosted Linux runners block Chrome's sandbox
  const browser = spawn(chrome, [...args, url], { stdio: 'ignore' });
  const exited = new Promise((done) => browser.once('exit', done));
  const failed = new Promise((_, fail) => {
    browser.once('error', fail);
    browser.once('exit', (code) => fail(new Error(`Chrome exited early with code ${code}`)));
    setTimeout(() => fail(new Error('no layout report within 45 seconds')), 45_000).unref();
  });

  try {
    const report = await Promise.race([reported, failed]);
    assert.equal(report.sizes, 17);
    assert.ok(report.checked >= 9000, `only ${report.checked} boxes were checked`);
    assert.deepEqual(report.problems, []);
  } finally {
    failed.catch(() => {});
    browser.kill();
    await exited;
    server.closeAllConnections();
    server.close();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
});
