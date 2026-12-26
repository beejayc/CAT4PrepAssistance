import { expect, test, type APIRequestContext } from '@playwright/test';
import { readBank } from '../../server/db';
import { EXAM } from '../../shared/exam';

const bank = new Map(readBank('data/bank.db').map((q) => [q.id, q]));
const LETTERS = ['A', 'B', 'C', 'D', 'E'];

/**
 * Sits one subtest through the server. In each, question 1 is right, question 2 wrong and the
 * rest are left unanswered.
 */
async function sit(request: APIRequestContext, attempt: number, position: number) {
  const base = `/api/attempts/${attempt}/sections/${position}`;
  const { questions } = await (await request.post(`${base}/start`, { data: {} })).json();
  const keys = [0, 1].map((i) => bank.get(questions[i].id)!.answerIndex);
  const choices = [keys[0]!, (keys[1]! + 1) % 5];
  for (const [i, choice] of choices.entries()) {
    await request.put(`${base}/answers/${questions[i].id}`, { data: { choice, ms: 100 } });
  }
  await request.post(`${base}/submit`, { data: {} });
  return { keys, choices };
}

test('answers are revealed only after the full test, and can then be compared', async ({ page, request }) => {
  const empty = { version: 1, attempts: [], attempt_sections: [], responses: [], seen: [], worksheets: [], lessons_read: [] };
  expect((await request.post('/api/import', { data: empty })).ok()).toBe(true);
  const { id } = await (await request.post('/api/mocks', { data: { mock: 2, timed: false } })).json();
  const first = await sit(request, id, 0);
  for (let position = 1; position < EXAM.length - 1; position++) await sit(request, id, position);

  // Seven of eight subtests done: nothing is revealed, not even by going to the review address.
  await page.goto(`/#/session/${id}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Figure Recognition' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Review test' })).toHaveCount(0);
  await page.goto(`/#/review/${id}`);
  await expect(page.getByRole('alert')).toHaveText('Results appear when everything is finished.');
  await expect(page.locator('.option')).toHaveCount(0);

  await sit(request, id, EXAM.length - 1);
  await page.goto(`/#/session/${id}`);
  await expect(page.getByRole('heading', { name: 'You got 8 out of 168' })).toBeVisible();
  // The results page holds scores only until a review is asked for.
  await expect(page.locator('.option')).toHaveCount(0);
  await page.getByRole('button', { name: 'Review test' }).click();

  const note = page.getByRole('status');
  await expect(page.getByRole('heading', { level: 1, name: 'Review: Mock 2' })).toBeVisible();
  await expect(note).toHaveText(`You chose ${LETTERS[first.choices[0]!]}, which is correct.`);
  await expect(page.locator(`[data-option="${first.keys[0]}"]`)).toContainText('✓ correct, your answer');
  await expect(page.locator('.explanation')).toBeVisible();

  await page.getByRole('button', { name: 'Next' }).click();
  await expect(note).toHaveText(`You chose ${LETTERS[first.choices[1]!]}. The correct answer is ${LETTERS[first.keys[1]!]}.`);
  await expect(page.locator(`[data-option="${first.choices[1]}"]`)).toContainText('✗ your answer');
  await expect(page.locator(`[data-option="${first.keys[1]}"]`)).toContainText('✓ correct');

  await page.getByRole('button', { name: 'Question 3, not answered' }).click();
  await expect(note).toContainText('You did not answer.');
  await expect(page.getByRole('button', { name: 'Question 1, right' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Question 2, wrong' })).toBeVisible();

  // Next carries on from one subtest into the following one, and Back returns.
  await page.getByRole('button', { name: 'Question 24, not answered' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Figure Matrices · question 1 of 24')).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByText('Figure Classification · question 24 of 24')).toBeVisible();

  await page.getByRole('button', { name: /^Figure Recognition/ }).click();
  await expect(page.getByText('Figure Recognition · question 1 of 18')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Review: Mock 2' })).toBeVisible();
});
