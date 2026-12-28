/** Section practice against the exam clock. */
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { readBank } from '../../server/db';
import { CLOCK_FILE, DATA_FOLDER } from './paths';

const bank = new Map(readBank(fileURLToPath(new URL('../../data/bank.db', import.meta.url))).map((q) => [q.id, q]));
const empty = { version: 1, attempts: [], attempt_sections: [], responses: [], seen: [], worksheets: [], lessons_read: [] };

test.beforeEach(async ({ request }) => {
  rmSync(join(DATA_FOLDER, CLOCK_FILE), { force: true });
  expect((await request.post('/api/import', { data: empty })).ok()).toBe(true);
});
test.afterAll(() => rmSync(join(DATA_FOLDER, CLOCK_FILE), { force: true }));

async function readyScreen(page: Page) {
  await page.goto('/#/practice');
  await page.getByLabel('Subtest').selectOption('NS');
  await page.getByLabel('Mode').selectOption('timed');
  await expect(page.getByText('18 questions in 8 minutes, mixed difficulty, answers at the end.')).toBeVisible();
  for (const label of ['Difficulty', 'Number of questions', 'Show answers']) await expect(page.getByLabel(label)).toHaveCount(0);
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('heading', { name: 'Number Series' })).toBeVisible();
  await expect(page.getByText('18 questions. 8 minutes.')).toBeVisible();
  await expect(page.getByRole('timer')).toHaveCount(0);
}

test('a timed set starts its clock on Begin, and can be finished early', async ({ page }) => {
  await readyScreen(page);
  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(page.getByText('Timed practice · Number Series · question 1 of 18')).toBeVisible();
  await expect(page.getByRole('timer')).toHaveText(/^(8:00|7:5\d)$/);

  const id = (await page.locator('article[data-question-id]').getAttribute('data-question-id'))!;
  await page.locator(`[data-option="${bank.get(id)!.answerIndex}"]`).click();

  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page.getByText('Timed practice: the clock is running on Number Series.')).toBeVisible();
  await page.getByRole('link', { name: 'Go back to it' }).click();

  await page.getByRole('button', { name: 'Question 18, not answered' }).click();
  await page.getByRole('button', { name: 'Finish…' }).click();
  await page.getByRole('button', { name: 'Finish set' }).click();
  await expect(page.getByRole('heading', { name: 'You got 1 out of 18' })).toBeVisible();
});

test('a timed set hands itself in when the time is up', async ({ page }) => {
  await readyScreen(page);
  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(page.getByRole('timer')).toBeVisible();
  writeFileSync(join(DATA_FOLDER, CLOCK_FILE), String(8 * 60_000));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'You got 0 out of 18' })).toBeVisible();
});

test('a set left open on the screen says when its time ran out', async ({ page }) => {
  await readyScreen(page);
  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(page.getByRole('timer')).toBeVisible();
  writeFileSync(join(DATA_FOLDER, CLOCK_FILE), String(8 * 60_000));
  await page.locator('[data-option="0"]').click();
  await expect(page.getByRole('status')).toContainText('Time ran out for Number Series.');
  await expect(page.getByRole('heading', { name: 'You got 0 out of 18' })).toBeVisible();
});
