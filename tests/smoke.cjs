'use strict';
// Offline smoke checks; never contact production Supabase.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('index.html');
assert.match(html, /<!doctype html>/i);
assert.match(html, /id=["']app["']/i);
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
assert.ok(scripts.length > 0, 'No scripts found');
for (const [i, s] of scripts.entries()) {
  if (/\bsrc\s*=/.test(s[1])) continue;
  if (/\btype\s*=\s*["'](?:application\/json|application\/ld\+json)["']/i.test(s[1])) continue;
  new vm.Script(s[2], { filename: 'index-inline-' + (i + 1) + '.js' });
}
const manifest = JSON.parse(read('manifest.webmanifest'));
assert.ok(manifest.name && manifest.start_url && manifest.scope);
for (const icon of manifest.icons || []) {
  assert.ok(fs.existsSync(path.resolve(root, icon.src)), 'Missing icon: ' + icon.src);
}
new vm.Script(read('sw.js'), { filename: 'sw.js' });
assert.ok(!/sb_secret_[A-Za-z0-9_-]+/.test(html), 'Potential private Supabase key in HTML');
console.log('PASS: HTML, ' + scripts.length + ' script blocks, manifest, icons and service worker. No network requests.');
console.log('HTML bytes: ' + Buffer.byteLength(html));
