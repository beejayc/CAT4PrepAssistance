import { expect, test, type Page } from '@playwright/test';
import { readBank } from '../../server/db';

const bank = new Map(readBank('data/bank.db').map((q) => [q.id, q]));
const LETTERS = ['a', 'b', 'c', 'd', 'e'];

/** Answers the whole session with the keyboard, getting only the first question wrong if asked. */
async function sit(page: Page, missFirst: boolean) {
  const seen: string[] = [];
  const heading = page.getByRole('heading', { name: /You got \d+ out of \d+/ });
  const question = page.locator('article[data-question-id]');
  while (true) {
    await expect(question.or(heading)).toBeVisible();
    if (await heading.isVisible()) return seen;
    const id = (await question.getAttribute('data-question-id'))!;
    const { answerIndex } = bank.get(id)!;
    const miss = missFirst && seen.length === 0;
    seen.push(id);
    await page.keyboard.press(LETTERS[miss ? (answerIndex + 1) % 5 : answerIndex]!);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: miss ? 'Not quite' : 'Correct' })).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.locator(`article[data-question-id="${id}"]`)).toHaveCount(0);
  }
}

test("a daily session, with a missed question returning in the next one", async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: "Today's practice" }).click();
  const first = await sit(page, true);
  expect(first).toHaveLength(30);
  await expect(page.getByRole('heading', { name: 'You got 29 out of 30' })).toBeVisible();

  await page.getByRole('link', { name: 'Back to the start' }).click();
  await page.getByRole('button', { name: "Today's practice" }).click();
  const second = await sit(page, false);
  expect(second).toHaveLength(30);
  expect(second).toContain(first[0]);
});

test('reloading part way keeps the place and the feedback', async ({ page }) => {
  await page.goto('/#/practice');
  await page.getByLabel('Subtest').selectOption('NS');
  await page.getByLabel('Number of questions').selectOption('5');
  await page.getByRole('button', { name: 'Start' }).click();
  const question = page.locator('article[data-question-id]');
  const first = await question.getAttribute('data-question-id');
  await page.keyboard.press('a');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: /Correct|Not quite/ })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByText('question 2 of 5')).toBeVisible();
  await page.reload();
  await expect(page.getByText('question 2 of 5')).toBeVisible();
  await expect(question).not.toHaveAttribute('data-question-id', first!);
});

test('practice with answers at the end allows going back and changing', async ({ page }) => {
  await page.goto('/#/practice');
  await page.getByLabel('Subtest').selectOption('FM');
  await page.getByLabel('Number of questions').selectOption('5');
  await page.getByLabel('Show answers').selectOption('end');
  await page.getByRole('button', { name: 'Start' }).click();
  const question = page.locator('article[data-question-id]');
  const first = (await question.getAttribute('data-question-id'))!;
  const right = bank.get(first)!.answerIndex;
  await page.keyboard.press(LETTERS[(right + 1) % 5]!);
  await page.keyboard.press('Enter');
  await expect(page.getByText('question 2 of 5')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Correct|Not quite/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Back' }).click();
  await page.locator(`[data-option="${right}"]`).click();
  await page.keyboard.press('Enter');
  for (let i = 2; i <= 5; i++) {
    await expect(page.getByText(`question ${i} of 5`)).toBeVisible();
    await page.keyboard.press('Enter');
  }
  await expect(page.getByRole('heading', { name: 'You got 1 out of 5' })).toBeVisible();
});

test('every lesson opens with three examples, and nothing is loaded from outside', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('http://127.0.0.1:4599')) outside.push(r.url());
  });
  for (const code of ['FC', 'FM', 'VC', 'VA', 'NA', 'NS', 'FA', 'FR']) {
    await page.goto(`/#/lesson/${code}`);
    await expect(page.getByRole('heading', { name: /^Example \d$/ })).toHaveCount(3);
    await page.locator('section.example [data-option="0"]').first().click();
    await page.getByRole('button', { name: 'Show answer' }).click();
    await expect(page.getByText(/The answer is [A-E]\./)).toBeVisible();
  }
  expect(outside).toEqual([]);
});

async function startPractice(page: Page, subtest: string, feedback: 'each' | 'end') {
  await page.goto('/#/practice');
  await page.getByLabel('Subtest').selectOption(subtest);
  await page.getByLabel('Number of questions').selectOption('5');
  await page.getByLabel('Show answers').selectOption(feedback);
  await page.getByRole('button', { name: 'Start' }).click();
  const question = page.locator('article[data-question-id]');
  await expect(question).toBeVisible();
  return question;
}

test('after clicking Skip, a letter and Enter answer the next question', async ({ page }) => {
  const question = await startPractice(page, 'VA', 'each');
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByText('question 2 of 5')).toBeVisible();
  const { answerIndex } = bank.get((await question.getAttribute('data-question-id'))!)!;
  await page.keyboard.press(LETTERS[answerIndex]!);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Correct' })).toBeVisible();
});

test('reloading with everything answered returns to the last question, ready to finish', async ({ page }) => {
  await startPractice(page, 'NA', 'end');
  for (let i = 1; i <= 4; i++) {
    await page.keyboard.press('a');
    await page.keyboard.press('Enter');
    await expect(page.getByText(`question ${i + 1} of 5`)).toBeVisible();
  }
  // Answer the last one without finishing: going back saves it.
  await page.keyboard.press('a');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByText('question 4 of 5')).toBeVisible();
  await page.reload();
  await expect(page.getByText('question 5 of 5')).toBeVisible();
});
