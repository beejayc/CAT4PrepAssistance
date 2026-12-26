import { expect, test, type Page } from '@playwright/test';
import { EXAM } from '../../shared/exam';

/** An example must not give its answer away, or offer to, until the student has chosen. */
async function tryExamples(page: Page, count: number) {
  const examples = page.locator('section.example');
  await expect(examples).toHaveCount(count);
  await expect(page.locator('.option.right')).toHaveCount(0);
  await expect(page.getByText(/The answer is/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Show answer' })).toHaveCount(0);
  for (let i = 0; i < count; i++) {
    const example = examples.nth(i);
    await example.locator('[data-option="0"]').click();
    // Choosing alone reveals nothing.
    await expect(example.locator('.option.right')).toHaveCount(0);
    await expect(example.getByText(/The answer is/)).toHaveCount(0);
    await example.getByRole('button', { name: 'Show answer' }).click();
    await expect(example.locator('.option.right')).toHaveCount(1);
    await expect(example.getByText(/The answer is [A-E]\./)).toBeVisible();
    // The other examples stay unanswered.
    await expect(page.locator('.option.right')).toHaveCount(i + 1);
  }
}

test('lesson examples show their answers only after a choice', async ({ page }) => {
  for (const { code, name } of EXAM) {
    await page.goto(`/#/lesson/${code}`);
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await tryExamples(page, 3);
  }
});

test('mock examples never offer or show their answers', async ({ page, request }) => {
  const empty = { version: 1, attempts: [], attempt_sections: [], responses: [], seen: [], worksheets: [], lessons_read: [] };
  expect((await request.post('/api/import', { data: empty })).ok()).toBe(true);
  await page.goto('/#/mocks');
  await page.getByRole('region', { name: 'Mock 5' }).getByRole('button', { name: 'Untimed' }).click();
  // Two subtests, to be sure that nothing carries over from one to the next.
  for (const { name } of EXAM.slice(0, 2)) {
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    const examples = page.locator('section.example');
    await expect(examples).toHaveCount(2);
    for (const example of await examples.all()) {
      // Choosing still works, but there is no way to reveal the answer.
      await example.locator('[data-option="0"]').click();
      await expect(example.locator('[data-option="0"]')).toHaveAttribute('aria-pressed', 'true');
    }
    await expect(page.getByRole('button', { name: 'Show answer' })).toHaveCount(0);
    await expect(page.locator('.option.right')).toHaveCount(0);
    await expect(page.getByText(/The answer is|Choose an answer first/)).toHaveCount(0);
    await page.getByRole('button', { name: 'Begin' }).click();
    await page.getByRole('button', { name: 'Question 24, not answered' }).click();
    await page.getByRole('button', { name: 'Finish…' }).click();
    await page.getByRole('button', { name: 'Finish subtest' }).click();
  }
});
