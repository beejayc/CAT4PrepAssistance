import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { readBank } from '../../server/db';

const bank = readBank('data/bank.db');
const signatures = (subtest: string, pool: string, count: number) =>
  bank.filter((q) => q.subtest === subtest && q.pool === pool).slice(0, count).map((q) => q.signature);

// West of London, where reading a plain date as UTC would show the day before.
test.use({ timezoneId: 'America/New_York' });
/** Noon in New York. */
const day = (d: number) => Date.UTC(2027, 0, d, 17);

/** A progress file with known figures: two practice sets of ten, a week apart, and one mock. */
function fixture() {
  const file = { version: 1, attempts: [] as object[], attempt_sections: [] as object[], responses: [] as object[], seen: [], worksheets: [], lessons_read: [] };
  let sectionId = 0;
  const add = (attempt: number, subtest: string, list: string[], right: number, at: number, position = 0) => {
    const id = ++sectionId;
    file.attempt_sections.push({ id, attempt_id: attempt, position, subtest, questions: JSON.stringify(list), repeats: JSON.stringify(list.map(() => false)), started_at: at, deadline_at: null, submitted_at: at });
    list.forEach((signature, i) => file.responses.push({ section_id: id, signature, choice: 0, correct: Number(i < right), ms: 40_000, answered_at: at }));
  };
  const attempt = (id: number, type: string, mock: number | null, at: number) =>
    file.attempts.push({ id, type, mock, timed: Number(type === 'mock'), retake: 0, feedback: 'end', created_at: at, completed_at: at });

  attempt(1, 'practice', null, day(5));
  add(1, 'NA', signatures('NA', 'practice', 10), 4, day(5));
  attempt(2, 'practice', null, day(12));
  add(2, 'VA', signatures('VA', 'practice', 10), 9, day(12));
  attempt(3, 'mock', 1, day(13));
  add(3, 'NS', signatures('NS', 'mock1', 18), 9, day(13));
  return file;
}

test('the progress page shows the figures from the saved work, which can be saved and loaded', async ({ page, request }, info) => {
  expect((await request.post('/api/import', { data: fixture() })).ok()).toBe(true);
  await page.goto('/#/progress');

  const subtests = page.getByRole('table', { name: 'By subtest' });
  await expect(subtests.getByRole('row', { name: /Number Analogies/ }).getByRole('cell')).toHaveText(['10', '40%', '40 s', '33 s']);
  await expect(subtests.getByRole('row', { name: /Verbal Analogies/ }).getByRole('cell')).toHaveText(['10', '90%', '40 s', '20 s']);
  await expect(subtests.getByRole('row', { name: /Number Series/ }).getByRole('cell')).toHaveText(['18', '50%', '40 s', '27 s']);
  await expect(subtests.getByRole('row', { name: /Figure Matrices/ }).getByRole('cell')).toHaveText(['0', '–', '–', '25 s']);

  const batteries = page.getByRole('table', { name: 'By battery' });
  await expect(batteries.getByRole('row', { name: /Quantitative/ }).getByRole('cell')).toHaveText(['28', '46%', '40 s']);

  const weeks = page.getByRole('table', { name: 'Week by week' });
  await expect(weeks.getByRole('row', { name: /4 Jan/ }).getByRole('cell')).toHaveText(['40%', '–', '–', '40%', '–']);
  await expect(weeks.getByRole('row', { name: /11 Jan/ }).getByRole('cell')).toHaveText(['64%', '–', '90%', '50%', '–']);

  await expect(page.getByRole('region', { name: 'Weak areas' }).getByRole('listitem')).toHaveText([/Number Analogies.*40%/, /Number Series.*50%/]);
  await expect(page.getByRole('table', { name: 'Mock exams' }).getByRole('row', { name: /Mock 1/ })).toContainText('9 out of 18');

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save progress file' }).click()]);
  const saved = info.outputPath('saved.json');
  await download.saveAs(saved);
  expect(JSON.parse(readFileSync(saved, 'utf8')).attempts).toHaveLength(3);

  const empty = { version: 1, attempts: [], attempt_sections: [], responses: [], seen: [], worksheets: [], lessons_read: [] };
  expect((await request.post('/api/import', { data: empty })).ok()).toBe(true);
  await page.reload();
  await expect(page.getByText('Nothing to show yet.')).toBeVisible();
  await page.getByLabel('Load a progress file').setInputFiles(saved);
  await page.getByRole('button', { name: 'Replace progress on this computer' }).click();
  await expect(page.getByRole('table', { name: 'Mock exams' })).toContainText('9 out of 18');
});
