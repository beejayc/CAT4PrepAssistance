import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { readBank } from '../../server/db';
import { EXAM } from '../../shared/exam';
import { CLOCK_FILE, DATA_FOLDER } from './paths';

const bank = new Map(readBank('data/bank.db').map((q) => [q.id, q]));
const LETTERS = ['a', 'b', 'c', 'd', 'e'];
const question = (page: Page) => page.locator('article[data-question-id]');
const moveServerClock = (ms: number) => writeFileSync(join(DATA_FOLDER, CLOCK_FILE), String(ms));

/** Every test starts with no saved progress and the true time. */
test.beforeEach(async ({ request }) => {
  rmSync(join(DATA_FOLDER, CLOCK_FILE), { force: true });
  const empty = { version: 1, attempts: [], attempt_sections: [], responses: [], seen: [], worksheets: [], lessons_read: [] };
  expect((await request.post('/api/import', { data: empty })).ok()).toBe(true);
});

async function openMock(page: Page, number: number, how: 'Timed' | 'Untimed') {
  await page.goto('/#/mocks');
  await page.getByRole('region', { name: `Mock ${number}`, exact: true }).getByRole('button', { name: how, exact: true }).click();
}

async function begin(page: Page) {
  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(question(page)).toBeVisible();
}

/** Answers every question of the open subtest correctly and finishes it. */
async function sitSubtest(page: Page, count: number) {
  for (let i = 1; i <= count; i++) {
    await expect(page.getByText(`question ${i} of ${count}`)).toBeVisible();
    const id = (await question(page).getAttribute('data-question-id'))!;
    await page.keyboard.press(LETTERS[bank.get(id)!.answerIndex]!);
    await expect(page.locator(`[data-option="${bank.get(id)!.answerIndex}"]`)).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Enter');
  }
  await page.getByRole('button', { name: 'Finish subtest' }).click();
}

test('a whole mock: examples, eight subtests, two breaks, then the results', async ({ page }) => {
  test.setTimeout(180_000);
  await openMock(page, 1, 'Timed');
  for (const [position, subtest] of EXAM.entries()) {
    await expect(page.getByRole('heading', { name: subtest.name })).toBeVisible();
    await expect(page.getByRole('heading', { name: /^Example \d$/ })).toHaveCount(2);
    const newPart = position > 0 && EXAM[position - 1]!.part !== subtest.part;
    await expect(page.getByText(/Take a break/)).toHaveCount(newPart ? 1 : 0);
    // Nothing is marked while the mock is going on.
    await expect(page.getByText(/You got|✓ correct/)).toHaveCount(0);
    await begin(page);
    await expect(page.getByRole('timer')).toBeVisible();
    await sitSubtest(page, subtest.questions);
  }
  await expect(page.getByRole('heading', { name: 'You got 168 out of 168' })).toBeVisible();
  await expect(page.getByText('Mock 1 · timed')).toBeVisible();

  const estimate = page.getByRole('table', { name: 'Home estimate, not a CAT4 result' });
  await expect(estimate.getByRole('row', { name: /Overall/ })).toHaveText(/168 \/ 168\s*100%\s*141\s*131 to 141\s*9\s*99/);
  await expect(page.getByText(/probably higher than on the day/)).toHaveCount(0);

  await page.goto('/#/mocks');
  await expect(page.getByRole('region', { name: 'Mock 1', exact: true }).getByRole('link', { name: /168 out of 168/ })).toBeVisible();
});

test('when time runs out the subtest is submitted and the next one is offered', async ({ page }) => {
  await page.clock.install();
  await openMock(page, 2, 'Timed');
  await begin(page);
  await page.keyboard.press('a');
  await expect(page.getByRole('timer')).toHaveText(/^(10:00|9:5\d)$/);
  moveServerClock(10 * 60_000 + 1000);
  await page.clock.fastForward('10:02');
  await expect(page.getByText('Time ran out for Figure Classification.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Figure Matrices' })).toBeVisible();
});

test('reloading keeps the answers and gains no time', async ({ page }) => {
  await openMock(page, 3, 'Timed');
  await begin(page);
  const first = (await question(page).getAttribute('data-question-id'))!;
  await page.keyboard.press('b');
  await page.keyboard.press('Enter');
  await expect(page.getByText('question 2 of 24')).toBeVisible();
  moveServerClock(3 * 60_000);
  await page.reload();
  await expect(page.getByRole('timer')).toHaveText(/^(7:00|6:5\d)$/);
  await expect(page.getByText('question 2 of 24')).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(question(page)).toHaveAttribute('data-question-id', first);
  await expect(page.locator('[data-option="1"]')).toHaveAttribute('aria-pressed', 'true');
  // Changing the answer, then jumping by number, keeps the change.
  await page.locator('[data-option="2"]').click();
  await page.getByRole('button', { name: 'Question 24, not answered' }).click();
  await expect(page.getByText('question 24 of 24')).toBeVisible();
  await page.getByRole('button', { name: 'Question 1, answered' }).click();
  await expect(page.locator('[data-option="2"]')).toHaveAttribute('aria-pressed', 'true');
});

test('finishing early warns about unanswered questions, and another day carries on', async ({ page }) => {
  await openMock(page, 4, 'Untimed');
  await begin(page);
  await expect(page.getByRole('timer')).toHaveCount(0);
  for (const name of ['Figure Classification', 'Figure Matrices']) {
    if (name === 'Figure Matrices') await begin(page);
    await page.getByRole('button', { name: 'Question 24, not answered' }).click();
    await page.getByRole('button', { name: 'Finish…' }).click();
    await expect(page.getByText('24 of 24 questions are not answered.')).toBeVisible();
    await page.getByRole('button', { name: 'Finish subtest' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Verbal Classification' })).toBeVisible();

  moveServerClock(86_400_000);
  await page.goto('/#/mocks');
  await page.getByRole('region', { name: 'Mock 4', exact: true }).getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Verbal Classification' })).toBeVisible();
  await expect(page.getByText(/Take a break/)).toBeVisible();
});

/** Sits a whole mock without answering anything. */
async function skipMock(request: APIRequestContext, mock: number, timed: boolean) {
  const { id } = await (await request.post('/api/mocks', { data: { mock, timed } })).json();
  for (let position = 0; position < EXAM.length; position++) {
    await request.post(`/api/attempts/${id}/sections/${position}/start`, { data: {} });
    await request.post(`/api/attempts/${id}/sections/${position}/submit`, { data: {} });
  }
  return id as number;
}

test('an untimed retake carries both warnings on its estimate', async ({ page, request }) => {
  await skipMock(request, 5, false);
  const retake = await skipMock(request, 5, false);
  await page.goto(`/#/session/${retake}`);
  await expect(page.getByRole('table', { name: 'Home estimate, not a CAT4 result' })).toBeVisible();
  await expect(page.getByText('No clock, so this is probably higher than on the day.')).toBeVisible();
  await expect(page.getByText('Questions seen before, so this is probably higher than on the day.')).toBeVisible();
});

test('section practice has no estimate', async ({ page, request }) => {
  const options = { subtest: 'NA', difficulty: 'mixed', count: 1, feedback: 'end' };
  const { id } = await (await request.post('/api/practice', { data: options })).json();
  await request.post(`/api/attempts/${id}/sections/0/submit`, { data: {} });
  await page.goto(`/#/session/${id}`);
  await expect(page.getByRole('heading', { name: 'You got 0 out of 1' })).toBeVisible();
  await expect(page.getByText(/Home estimate/)).toHaveCount(0);
});
