import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assembleReview } from '../../skills/review/scripts/lib/assemble.mjs';
import { loadConfig } from '../../skills/review/scripts/lib/config.mjs';
import { curationPath } from '../../skills/review/scripts/lib/curation.mjs';
import { fillPage } from '../../skills/review/scripts/lib/page.mjs';
import { createRepo, TEMPLATE } from '../helpers/repo.mjs';

export const PAGE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '.cache', 'e2e', 'review.html');

const WRITE_UP = {
  lede: 'Buyers could reserve twice.',
  beforeAfter: {
    before: { rows: [{ who: 'second click', got: 'seat', ok: true }], sum: '2 clicks, 2 seats' },
    after: { rows: [{ who: 'second click', got: 'refused', ok: false }], sum: '2 clicks, 1 seat' },
  },
  map: {
    title: 'The path of one order',
    nodes: [
      { kind: 'same', label: 'Button', file: 'web', delta: 'no change' },
      { kind: 'touched', label: 'Order rule', file: 'orders', delta: '+2', step: 1 },
    ],
    note: 'The button is untouched.',
  },
  steps: [
    { say: 'An order is refused when one exists: OrdersRepository.refuseWhenTheBuyerAlreadyHoldsAnOrderForThisDate.', show: [{ path: 'api/orders.ts' }] },
  ],
  calls: [{ title: 'Limit', hint: 'Per buyer.', options: [{ label: '1', recommended: true }, { label: '2' }] }],
  proof: [
    { ok: true, text: '3 of 3 tests' },
    { ok: false, text: 'not seen in a browser' },
  ],
  footnote: 'Undo: revert.',
};

/** Builds one page from a throwaway repo: a written-up change, a plain one and a held one. */
export async function buildFixturePage() {
  const dir = mkdtempSync(join(tmpdir(), 'review-e2e-'));
  const repo = createRepo(dir);
  repo.write('api/orders.ts', 'export const limit = 0;\n');
  repo.write('api/users.ts', 'export const users = 1;\n');
  repo.write('web/page.ts', `${Array.from({ length: 60 }, (_, index) => `export const line${index} = ${index};`).join('\n')}\n`);
  repo.commit('base');
  const pullRequests = [
    repo.pullRequest(11, 'feat(api): one order per buyer', () => {
      repo.write('api/orders.ts', 'export const limit = 1;\nexport const refuse = true;\n');
      repo.write('api/orders.spec.ts', 'test();\n');
      repo.write('db/migrations/1_limit.sql', 'ALTER TABLE "orders" ADD COLUMN "limit" INT;\n');
    }),
    repo.pullRequest(12, 'fix(web): tidy the page', () => repo.write('web/page.ts', 'export const page = 2;\n'), { body: '## Why\nIt was untidy.\n' }),
    repo.pullRequest(13, 'feat(web): a draft', () => repo.write('web/draft.ts', 'export const draft = 1;\n'), { isDraft: true }),
  ];
  mkdirSync(dirname(curationPath(dir, 11)), { recursive: true });
  writeFileSync(curationPath(dir, 11), JSON.stringify(WRITE_UP));
  const data = assembleReview(dir, pullRequests, await loadConfig(dir), { repoName: 'owner/repo', builtAt: '1 Jan, 09:00' });
  mkdirSync(dirname(PAGE), { recursive: true });
  writeFileSync(PAGE, fillPage(readFileSync(TEMPLATE, 'utf8'), data));
  return dir;
}
