import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fillPage, pageData } from '../../skills/review/scripts/lib/page.mjs';
import { TEMPLATE } from '../helpers/repo.mjs';

test('round-trips data through the shipped template', () => {
  const data = { prs: [{ files: [{ hunks: [[{ t: '+', s: '</script><script>alert(1)</script> $& $1' }]] }] }] };
  const html = fillPage(readFileSync(TEMPLATE, 'utf8'), data);
  assert.deepEqual(pageData(html), data);
  assert.equal(html.match(/<\/script>/g).length, 2);
});

test('refuses a template without the placeholder', () => {
  assert.throws(() => fillPage('<html></html>', {}), /no data placeholder/);
});

test('the shipped template loads nothing from the network', () => {
  const template = readFileSync(TEMPLATE, 'utf8');
  assert.doesNotMatch(template, /(src|href)=["']https?:/);
  assert.doesNotMatch(template, /\bimport\s*\(|\bfetch\s*\(/);
});
