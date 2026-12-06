import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_TOUCHES, defaultAreas, kindOf, sizeOf, tabulate, touchesOf, untouchedSiblings } from '../../skills/review/scripts/lib/classify.mjs';

const file = (path, add = 1, del = 0, status = 'changed') => ({ path, add, del, status, kind: kindOf(path) });

test('sorts a path into its kind', () => {
  assert.equal(kindOf('apps/api/src/orders.service.ts'), 'logic');
  assert.equal(kindOf('apps/api/src/orders.service.spec.ts'), 'tests');
  assert.equal(kindOf('apps/api/prisma/migrations/1_init/migration.sql'), 'database');
  assert.equal(kindOf('apps/api/prisma/schema.prisma'), 'database');
  assert.equal(kindOf('apps/api/src/infra/database/prisma/orders/orders.repository.ts'), 'logic');
  assert.equal(kindOf('.github/workflows/ci.yml'), 'infra');
  assert.equal(kindOf('docs/guide.md'), 'docs');
  assert.equal(kindOf('package.json'), 'docs');
});

test('counts changed lines per area and adds Other only when needed', () => {
  const areas = [
    { label: 'Web', match: /^web\// },
    { label: 'Api', match: (path) => path.startsWith('api/') },
  ];
  const inside = tabulate([{ files: [file('web/a.ts', 3, 2), file('api/b.ts', 4)] }], areas);
  assert.deepEqual(inside, { labels: ['Web', 'Api'], rows: [[5, 4]] });
  const outside = tabulate([{ files: [file('web/a.ts', 1)] }, { files: [file('tools/x.sh', 7)] }], areas);
  assert.deepEqual(outside, {
    labels: ['Web', 'Api', 'Other'],
    rows: [
      [1, 0, 0],
      [0, 0, 7],
    ],
  });
});

test('gives a file to the first area it matches', () => {
  const areas = [
    { label: 'Tests', match: /\.spec\./ },
    { label: 'Web', match: /^web\// },
  ];
  assert.deepEqual(tabulate([{ files: [file('web/a.spec.ts', 2)] }], areas).rows, [[2, 0]]);
});

test('falls back to the most touched top-level folders', () => {
  const areas = defaultAreas([file('web/a.ts', 1), file('api/b.ts', 9), file('README.md', 50)]);
  assert.deepEqual(
    areas.map(({ label }) => label),
    ['api', 'web'],
  );
});

test('sizes a change by kind', () => {
  const size = sizeOf([file('src/a.ts', 5, 1), file('src/a.spec.ts', 10)]);
  assert.deepEqual(
    size.filter(({ lines }) => lines).map(({ kind, lines }) => [kind, lines]),
    [
      ['logic', 6],
      ['tests', 10],
    ],
  );
});

test('marks what a change touches', () => {
  const touched = touchesOf([file('db/migrations/1.sql'), file('package.json')], DEFAULT_TOUCHES);
  assert.deepEqual(
    touched.filter(({ on }) => on).map(({ label }) => label),
    ['Database shape', 'Dependencies'],
  );
});

test('counts the files left untouched beside the changed ones', () => {
  const all = ['src/a.ts', 'src/b.ts', 'src/c.ts', 'src/new.ts', 'lib/x.ts'];
  const others = untouchedSiblings(all, [file('src/a.ts'), file('src/new.ts', 1, 0, 'new'), file('src/gone.ts', 0, 1, 'deleted')]);
  assert.deepEqual(others, { src: 2 });
});
