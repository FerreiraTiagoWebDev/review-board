import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nameOf, sectionsOf } from '../../skills/review/scripts/lib/body.mjs';

test('turns a conventional title into a plain name', () => {
  assert.equal(nameOf('feat(ticketing): cap free seats per inbox'), 'Cap free seats per inbox');
  assert.equal(nameOf('fix!: stop the leak'), 'Stop the leak');
  assert.equal(nameOf('Develop'), 'Develop');
  assert.equal(nameOf('chore:'), 'Chore:');
});

test('reads the sections of a body and drops comments, footers and empty ones', () => {
  const body = [
    'intro',
    '## Why',
    '<!-- one line -->',
    'Seats were hoarded.',
    '',
    '## Proof',
    '- [x] Tests',
    '',
    '## Rollback',
    '',
    '🤖 Generated with [Claude Code](https://claude.com/claude-code)',
  ].join('\n');
  assert.deepEqual(sectionsOf(body), [
    { heading: 'Why', text: 'Seats were hoarded.' },
    { heading: 'Proof', text: '- [x] Tests' },
  ]);
});

test('reads no sections from an empty body', () => {
  assert.deepEqual(sectionsOf(null), []);
  assert.deepEqual(sectionsOf('just text'), []);
});
