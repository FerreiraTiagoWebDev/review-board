import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { assembleReview } from '../../skills/review/scripts/lib/assemble.mjs';
import { CONFIG_PATH, loadConfig } from '../../skills/review/scripts/lib/config.mjs';
import { curationPath } from '../../skills/review/scripts/lib/curation.mjs';
import { makeRepo } from '../helpers/repo.mjs';

const META = { repoName: 'owner/repo', builtAt: 'now' };

function seeded(t) {
  const repo = makeRepo(t);
  repo.write('web/page.ts', 'export const page = 1;\n');
  repo.write('web/other.ts', 'export const other = 1;\n');
  repo.write('api/orders.ts', 'export const orders = 1;\n');
  repo.commit('base');
  return repo;
}

test('builds each pull request from its own head, ready ones first', async (t) => {
  const repo = seeded(t);
  const draft = repo.pullRequest(1, 'feat(web): new page', () => repo.write('web/new.ts', 'export const fresh = 1;\n'), { isDraft: true });
  const ready = repo.pullRequest(2, 'fix(api): orders', () => {
    repo.write('api/orders.ts', 'export const orders = 2;\n');
    repo.write('api/orders.spec.ts', 'test();\n');
  });
  const data = assembleReview(repo.dir, [draft, ready], await loadConfig(repo.dir), META);

  assert.deepEqual(
    data.prs.map(({ pr, held, name }) => [pr, held, name]),
    [
      [2, null, 'Orders'],
      [1, 'draft', 'New page'],
    ],
  );
  assert.deepEqual(data.areas, ['api', 'web']);
  assert.deepEqual(
    data.prs.map(({ cells }) => cells),
    [
      [3, 0],
      [0, 1],
    ],
  );
  const [orders, page] = data.prs;
  assert.deepEqual(
    orders.files.map(({ path, status, kind }) => [path, status, kind]),
    [
      ['api/orders.spec.ts', 'new', 'tests'],
      ['api/orders.ts', 'changed', 'logic'],
    ],
  );
  assert.deepEqual(page.others, { web: 2 });
  assert.equal(page.headSha, draft.headSha);
});

test('takes areas, roles, reach and status from the project config', async (t) => {
  const repo = seeded(t);
  repo.write(
    CONFIG_PATH,
    `export default {
      areas: [{ label: 'Front', match: /^web\\// }],
      roles: [[/^web$/, 'the website']],
      reach: ({ ref }) => ({ tier: 'leaf', depth: 'skim', files: { 'web/page.ts': { tier: 'leaf', reason: 'from ' + ref } } }),
      status: ({ number }) => ({ held: null, impact: 'visitors see page ' + number, note: 'look twice' }),
    };\n`,
  );
  repo.commit('config');
  const pullRequest = repo.pullRequest(7, 'feat: page', () => {
    repo.write('web/page.ts', 'export const page = 2;\n');
    repo.write('api/orders.ts', 'export const orders = 2;\n');
  });
  const data = assembleReview(repo.dir, [pullRequest], await loadConfig(repo.dir), META);

  assert.deepEqual(data.areas, ['Front', 'Other']);
  assert.deepEqual(data.roles, [['^web$', 'the website']]);
  const [built] = data.prs;
  assert.deepEqual([built.tier, built.depth, built.impact, built.note], ['leaf', 'skim', 'visitors see page 7', 'look twice']);
  assert.deepEqual(
    built.files.map(({ path, tier, reason }) => [path, tier, reason]),
    [
      ['api/orders.ts', '', ''],
      ['web/page.ts', 'leaf', 'from pr-7'],
    ],
  );
});

test('refuses a config with an unknown option', async (t) => {
  const repo = seeded(t);
  repo.write(CONFIG_PATH, 'export default { area: [] };\n');
  await assert.rejects(loadConfig(repo.dir), /unknown option area/);
});

test('attaches a write-up and refuses one that names code the diff does not have', async (t) => {
  const repo = seeded(t);
  const pullRequest = repo.pullRequest(3, 'feat: page', () => repo.write('web/page.ts', 'export const page = 2;\n'));
  const config = await loadConfig(repo.dir);
  const writeUp = (curation) => {
    mkdirSync(join(repo.dir, 'reviews', 'curation'), { recursive: true });
    writeFileSync(curationPath(repo.dir, 3), JSON.stringify(curation));
  };

  writeUp({ lede: 'Why.', steps: [{ say: 'First.', show: [{ path: 'web/page.ts', hunks: [0] }] }], map: { nodes: [{ label: 'Page', step: 1 }] } });
  assert.equal(assembleReview(repo.dir, [pullRequest], config, META).curated[3].lede, 'Why.');

  writeUp({
    steps: [{ say: 'First.', show: [{ path: 'web/missing.ts' }, { path: 'web/page.ts', hunks: [4] }] }],
    map: { nodes: [{ label: 'Page', step: 2 }] },
  });
  assert.throws(
    () => assembleReview(repo.dir, [pullRequest], config, META),
    (/** @type {Error} */ error) => {
      assert.match(error.message, /web\/missing\.ts is not in the diff/);
      assert.match(error.message, /web\/page\.ts has no hunk 4/);
      assert.match(error.message, /points at step 2, there are 1/);
      return true;
    },
  );
});
