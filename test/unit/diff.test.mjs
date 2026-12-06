import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDiff } from '../../skills/review/scripts/lib/diff.mjs';

const DIFF = [
  'diff --git a/src/a.ts b/src/a.ts',
  'index 1111111..2222222 100644',
  '--- a/src/a.ts',
  '+++ b/src/a.ts',
  '@@ -10,3 +10,4 @@ function a() {',
  ' keep',
  '-old',
  '+new',
  '+added',
  ' tail',
  'diff --git a/src/b.ts b/src/b.ts',
  'new file mode 100644',
  '--- /dev/null',
  '+++ b/src/b.ts',
  '@@ -0,0 +1,1 @@',
  '+++ not a header',
  'diff --git a/src/c.ts b/src/c.ts',
  'deleted file mode 100644',
  '--- a/src/c.ts',
  '+++ /dev/null',
  '@@ -1,1 +0,0 @@',
  '-gone',
  'diff --git a/src/d.ts b/src/e.ts',
  'similarity index 100%',
  'rename from src/d.ts',
  'rename to src/e.ts',
].join('\n');

test('numbers old and new lines through a hunk', () => {
  const [file] = parseDiff(DIFF);
  assert.deepEqual(file.hunks[0], [
    { t: ' ', s: 'keep', o: 10, n: 10 },
    { t: '-', s: 'old', o: 11 },
    { t: '+', s: 'new', n: 11 },
    { t: '+', s: 'added', n: 12 },
    { t: ' ', s: 'tail', o: 12, n: 13 },
  ]);
  assert.deepEqual([file.add, file.del, file.status], [2, 1, 'changed']);
});

test('reads new, deleted and moved files from their headers', () => {
  const files = parseDiff(DIFF);
  assert.deepEqual(
    files.map(({ path, status }) => [path, status]),
    [
      ['src/a.ts', 'changed'],
      ['src/b.ts', 'new'],
      ['src/c.ts', 'deleted'],
      ['src/e.ts', 'moved'],
    ],
  );
  assert.deepEqual(files[3].hunks, []);
});

test('keeps an added line that looks like a file header', () => {
  const added = parseDiff(DIFF)[1];
  assert.deepEqual(added.hunks[0], [{ t: '+', s: '++ not a header', n: 1 }]);
});

test('returns nothing for an empty diff', () => {
  assert.deepEqual(parseDiff(''), []);
});
