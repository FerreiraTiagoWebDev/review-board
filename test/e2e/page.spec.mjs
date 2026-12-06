import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';
import { PAGE } from './fixtures.mjs';

const URL = pathToFileURL(PAGE).href;
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const decide = (page, number, choice) => page.locator(`[data-row="${number}"] ~ .decide [data-decide="${choice}"]`).first();

test.beforeEach(async ({ page }) => {
  await page.goto(URL);
});

test('lists the waiting changes, ready ones first, without overflowing', async ({ page }) => {
  await expect(page.locator('#queue-title')).toHaveText('3 changes waiting');
  await expect(page.locator('.rowhead .num')).toHaveText(['#11', '#12', '#13']);
  await expect(page.locator('.colhead')).toHaveText(['web', 'api', 'db', 'your decision']);
  await expect(decide(page, 13, 'fix')).toHaveText('Send back');
  await expect(decide(page, 13, 'trust')).toHaveCount(0);
  expect(await overflow(page)).toBe(0);
});

test('a closer look opens under the row', async ({ page }) => {
  await page.locator('[data-row="13"]').click();
  await expect(page.locator('.strip')).toContainText('Held: it is still a draft.');
  await page.locator('.strip .open').click();
  await expect(page.locator('#pr-title')).toHaveText('A draft');
  await expect(page.locator('[data-act="approve"]')).toBeDisabled();
});

test('decisions add up, copy as text and survive a reload', async ({ page }) => {
  await decide(page, 11, 'read').click();
  await decide(page, 12, 'trust').click();
  await decide(page, 13, 'fix').click();
  await expect(page.locator('#tally')).toContainText('1 to read');
  await expect(page.locator('#tally')).toContainText('0 undecided');
  await page.locator('#copy').click();
  await expect(page.locator('#copy-out')).toHaveValue(
    ['Review decisions for owner/repo, page built 1 Jan, 09:00', '#12 approve on proof', '#13 send back to fix: it is still a draft.'].join('\n'),
  );
  await page.reload();
  await expect(decide(page, 12, 'trust')).toHaveAttribute('aria-pressed', 'true');
  await decide(page, 12, 'trust').click();
  await expect(page.locator('#tally')).toContainText('1 undecided');
});

test('reading walks the picked changes and records the answer with its choices', async ({ page }) => {
  await decide(page, 11, 'read').click();
  await decide(page, 12, 'read').click();
  await page.locator('#start').click();
  await expect(page.locator('#pr-crumb')).toContainText('1 of 2 to read');
  await expect(page.locator('#pr-lede')).toHaveText('Buyers could reserve twice.');
  await page.locator('#calls-wrap .seg button', { hasText: '2' }).click();
  await page.locator('[data-act="approve"]').click();
  await expect(page.locator('#outcome')).toContainText('Recorded: approved.');
  await page.locator('#next').click();
  await expect(page.locator('#pr-crumb')).toContainText('2 of 2 to read');
  await page.locator('[data-act="changes"]').click();
  await page.locator('#reply-text').fill('Keep the old name.');
  await page.locator('#send').click();
  await page.locator('#next').click();
  await expect(page.locator('.decide .done')).toHaveText(['approved after reading', 'change requested']);
  await page.locator('#copy').click();
  await expect(page.locator('#copy-out')).toHaveValue(/#11 approve after reading; choices: Limit = 2\n#12 request change: Keep the old name\./);
});

test('a written-up change shows its story, an automatic one only its code', async ({ page }) => {
  await page.goto(`${URL}#pr-11`);
  await expect(page.locator('.content h2:visible')).toHaveText([
    'Before and after',
    'Where the 5 changed lines went',
    'The path of one order',
    'The code, in the order it runs',
    'Everything else in this change',
    'Your call',
    'Proof',
  ]);
  await expect(page.locator('.step .say')).toContainText('An order is refused when one exists');
  await expect(page.locator('.touch.on')).toHaveText(['Database shape']);
  await expect(page.locator('#reach')).toBeHidden();
  expect(await overflow(page)).toBe(0);

  await page.goto(`${URL}#pr-12`);
  await expect(page.locator('#plain-note')).toBeVisible();
  await expect(page.locator('#ba-wrap, #map-wrap, #calls-wrap, #proof-wrap')).toHaveText(['', '', '', '']);
  await expect(page.locator('details.words summary')).toHaveText('Why');
  await expect(page.locator('details.fileblock[open]')).toHaveCount(1);
  expect(await overflow(page)).toBe(0);
});

test('the tree places each file and jumps to its code', async ({ page }) => {
  await page.goto(`${URL}#pr-11`);
  await expect(page.locator('.tree .dname')).toHaveText(['api/', 'db/migrations/']);
  await expect(page.locator('.tree .more')).toHaveText(['1 other file untouched']);
  await expect(page.locator('.tree .file .fname')).toHaveText(['orders.ts', '1 test file', '1_limit.sql']);
  const migration = page.locator('.fileblock', { hasText: '1_limit.sql' });
  await expect(migration).not.toHaveAttribute('open', '');
  await page.locator('.tree .file', { hasText: '1_limit.sql' }).click();
  await expect(migration).toHaveAttribute('open', '');
  await expect(migration.locator('tr.add')).toHaveCount(1);
  await expect(migration).toBeInViewport();
});
