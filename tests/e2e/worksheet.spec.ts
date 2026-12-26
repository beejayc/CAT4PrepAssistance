import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { readBank } from '../../server/db';

const bank = new Map(readBank('data/bank.db').map((q) => [q.id, q]));
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const hasPdfReader = (() => {
  try {
    execFileSync('pdftotext', ['-v'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
})();

async function makeSheet(page: Page, subtest: string, count: string) {
  await page.goto('/#/worksheets');
  await page.getByLabel('Subtest').selectOption(subtest);
  await page.getByLabel('Number of questions').selectOption(count);
  await page.getByRole('button', { name: 'Make worksheet' }).click();
  await expect(page.locator('.sheet-question')).toHaveCount(Number(count));
}

test('a worksheet has a key that matches it, and can be reprinted from its code', async ({ page }) => {
  await makeSheet(page, 'VA', '10');
  const ids = await page.locator('.sheet-question').evaluateAll((all) => all.map((e) => e.getAttribute('data-question-id')!));
  for (const [i, id] of ids.entries()) {
    const q = bank.get(id)!;
    expect(q.pool).toBe('practice');
    const printed = page.locator('.sheet-question').nth(i).locator('.choice');
    await expect(printed).toHaveText(q.options.map((o, n) => `${LETTERS[n]}${o.kind === 'text' ? o.text : ''}`));
    await expect(page.locator('.solution').nth(i)).toContainText(`${i + 1}. ${LETTERS[q.answerIndex]}`);
  }
  // Nothing on the question pages gives an answer away.
  await expect(page.locator('.sheet-question .right')).toHaveCount(0);

  const code = (await page.getByTestId('sheet-code').textContent())!;
  await page.goto('/#/worksheets');
  await page.getByLabel('Sheet code').fill(code.toLowerCase());
  await page.getByRole('button', { name: 'Open sheet' }).click();
  await expect(page.getByTestId('sheet-code')).toHaveText(code);
  await expect(page.locator('.sheet-question').first()).toHaveAttribute('data-question-id', ids[0]!);

  await page.goto('/#/worksheet/NOPE22');
  await expect(page.getByRole('alert')).toHaveText('No worksheet has that code.');
});

for (const subtest of ['FM', 'FA', 'VC']) {
  test(`printing ${subtest}: no question is split across pages, and answers start on their own`, async ({ page }, info) => {
    test.skip(!hasPdfReader, 'needs pdftotext to read the printed pages');
    await makeSheet(page, subtest, '30');
    const file = info.outputPath('sheet.pdf');
    writeFileSync(file, await page.pdf({ format: 'A4' }));
    const pages = execFileSync('pdftotext', ['-layout', file, '-'], { encoding: 'utf8' }).split('\f');

    const numbers = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map((m) => m[1]);
    for (const [i, text] of pages.entries()) {
      // Each question starts with "Question N" and ends with "Answer N:" on the same page.
      expect(numbers(text, /Question (\d+)\b/g), `page ${i + 1}`).toEqual(numbers(text, /Answer (\d+):/g));
    }
    expect(pages.flatMap((t) => numbers(t, /Answer (\d+):/g))).toHaveLength(30);
    const key = pages.findIndex((t) => t.includes('Answers for sheet'));
    expect(key).toBeGreaterThan(1);
    expect(numbers(pages[key]!, /Answer (\d+):/g)).toEqual([]);
    expect(pages.slice(0, key).join('')).not.toContain('Answers for sheet');
    // The Home link and Print button stay on screen only.
    expect(pages.join('')).not.toMatch(/Home|Print this sheet/);
  });
}
