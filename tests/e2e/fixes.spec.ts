/** One test for each bug found by exploring the app. */
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { CLOCK_FILE, DATA_FOLDER } from './paths';

const empty = { version: 1, attempts: [], attempt_sections: [], responses: [], seen: [], worksheets: [], lessons_read: [] };
const question = (page: Page) => page.locator('article[data-question-id]');

test.beforeEach(async ({ request }) => {
  rmSync(join(DATA_FOLDER, CLOCK_FILE), { force: true });
  expect((await request.post('/api/import', { data: empty })).ok()).toBe(true);
});

const post = async (request: APIRequestContext, path: string, data: object = {}) => (await request.post(path, { data })).json();
const exported = async (request: APIRequestContext) => (await request.get('/api/export')).json();

async function practice(page: Page, subtest = 'NS', feedback = 'each') {
  await page.goto('/#/practice');
  await page.getByLabel('Subtest').selectOption(subtest);
  await page.getByLabel('Show answers').selectOption(feedback);
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(question(page)).toBeVisible();
}

/** A timed mock with its first subtest under way. */
async function mockUnderWay(page: Page, request: APIRequestContext) {
  const { id } = await post(request, '/api/mocks', { mock: 1, timed: true });
  await post(request, `/api/attempts/${id}/sections/0/start`);
  await page.goto(`/#/session/${id}`);
  await expect(question(page)).toBeVisible();
  return id as number;
}

async function finishSubtest(page: Page) {
  await page.getByRole('button', { name: 'Question 24, not answered' }).click();
  await page.getByRole('button', { name: 'Finish…' }).click();
  await page.getByRole('button', { name: 'Finish subtest' }).click();
}

async function holdEnter(page: Page) {
  for (let i = 0; i < 10; i++) {
    await page.keyboard.down('Enter');
    await page.waitForTimeout(60);
  }
  await page.keyboard.up('Enter');
  await page.waitForTimeout(200);
}

test('1. holding Enter moves on once only, in practice and in a mock', async ({ page, request }) => {
  await practice(page, 'NS', 'end');
  await holdEnter(page);
  await expect(page.getByText('question 2 of 10')).toBeVisible();
  await mockUnderWay(page, request);
  await holdEnter(page);
  await expect(page.getByText('question 2 of 24')).toBeVisible();
});

test('2. a new screen starts at the top, so the break message is seen', async ({ page, request }) => {
  await page.setViewportSize({ width: 1366, height: 650 });
  const id = await mockUnderWay(page, request);
  await post(request, `/api/attempts/${id}/sections/0/submit`);
  await post(request, `/api/attempts/${id}/sections/1/start`);
  await page.reload();
  await page.mouse.wheel(0, 2000);
  await finishSubtest(page);
  await expect(page.getByText(/Take a break/)).toBeInViewport();
});

test('3. Practise on a weak area opens that subtest', async ({ page, request }) => {
  const { id } = await post(request, '/api/practice', { subtest: 'NS', difficulty: 'mixed', count: 20, feedback: 'end' });
  await post(request, `/api/attempts/${id}/sections/0/submit`);
  await page.goto('/#/progress');
  await page.getByRole('link', { name: 'Practise' }).click();
  await expect(page.getByLabel('Subtest')).toHaveValue('NS');
});

test('4. a screen left open for a day still takes the answer', async ({ page, request }) => {
  await page.clock.install();
  await practice(page);
  await page.clock.fastForward('25:00:00');
  await page.keyboard.press('a');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: /Correct|Not quite/ })).toBeVisible();
  // Time away is not all counted as answering time.
  expect((await exported(request)).responses[0].ms).toBeLessThanOrEqual(600_000);
});

test('5. a failed save keeps the question on screen, to try again', async ({ page }) => {
  await practice(page);
  await page.route('**/answers/**', (route) => route.abort());
  await page.keyboard.press('a');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('not saved');
  await expect(question(page)).toBeVisible();
  await page.unroute('**/answers/**');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: /Correct|Not quite/ })).toBeVisible();
  await expect(page.getByText(/not saved/)).toHaveCount(0);
});

test('5b. with the app stopped altogether, the question still stays', async ({ page, context }) => {
  await practice(page);
  await context.setOffline(true);
  await page.keyboard.press('a');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('npm start');
  await expect(question(page)).toBeVisible();
  await context.setOffline(false);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: /Correct|Not quite/ })).toBeVisible();
});

test('6. a second window is not told that time ran out', async ({ page, request }) => {
  const id = await mockUnderWay(page, request);
  await post(request, `/api/attempts/${id}/sections/0/submit`);
  await page.locator('[data-option="0"]').click();
  await expect(page.getByText('Figure Classification was already finished in another window.')).toBeVisible();
  await expect(page.getByText(/Time ran out/)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Figure Matrices' })).toBeVisible();
});

test('7. time running out while the app was closed is explained', async ({ page, request }) => {
  const id = await mockUnderWay(page, request);
  await page.goto('about:blank');
  writeFileSync(join(DATA_FOLDER, CLOCK_FILE), String(11 * 60_000));
  await page.goto(`/#/session/${id}`);
  await expect(page.getByText('Time ran out for Figure Classification.')).toBeVisible();
});

test('8. the home page shows a running clock and leads back to it', async ({ page, request }) => {
  await mockUnderWay(page, request);
  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page.getByText('Mock 1: the clock is running on Figure Classification.')).toBeVisible();
  await page.getByRole('link', { name: 'Go back to it' }).click();
  await expect(page.getByRole('timer')).toBeVisible();
});

test('9. double-clicking makes one practice set and one worksheet', async ({ page, request }) => {
  await page.goto('/#/practice');
  await page.getByRole('button', { name: 'Start' }).dblclick();
  await expect(question(page)).toBeVisible();
  expect((await exported(request)).attempts).toHaveLength(1);
  await page.goto('/#/worksheets');
  await page.getByRole('button', { name: 'Make worksheet' }).dblclick();
  await expect(page.locator('.sheet-question').first()).toBeVisible();
  expect((await exported(request)).worksheets).toHaveLength(1);
});

test('10. section practice left part way can be continued from the home page', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /^Continue/ })).toHaveCount(0);
  await practice(page);
  await page.keyboard.press('a');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: 'Home' }).click();
  await page.getByRole('button', { name: 'Continue Number Series practice (1 of 10 answered)' }).click();
  await expect(page.getByText('question 2 of 10')).toBeVisible();
});

test('5c. answered in another window: the screen catches up instead of stopping', async ({ page, request }) => {
  await practice(page);
  const id = (await question(page).getAttribute('data-question-id'))!;
  const attempt = Number(page.url().split('/').pop());
  await request.put(`/api/attempts/${attempt}/sections/0/answers/${id}`, { data: { choice: 1, ms: 100 } });
  await page.keyboard.press('a');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('already answered');
  await expect(page.getByRole('button', { name: 'Skip' })).toBeVisible();
  await expect(question(page)).not.toHaveAttribute('data-question-id', id);
});
