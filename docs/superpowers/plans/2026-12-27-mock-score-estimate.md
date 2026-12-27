# Mock Score Estimate Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A finished mock, timed or untimed, shows the full raw score and a clearly labelled home estimate of the CAT4 score.

**Architecture:** A pure module, `web/src/estimate.ts`, turns section totals into battery and overall figures. `web/src/Results.tsx` shows them for mocks only. The server, the API and stored data do not change.

**Tech Stack:** React, TypeScript, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-mock-score-estimate-design.md`

## Global Constraints

- score = `100 + 15 * (percentage correct - 50) / 18`, rounded, kept within 59 to 141.
- Overall = mean of the four (rounded) battery scores, rounded.
- Likely range: 10 points either side, kept within 59 to 141.
- Label: `Home estimate, not a CAT4 result`
- Untimed: `No clock, so this is probably higher than on the day.`
- Retake: `Questions seen before, so this is probably higher than on the day.`
- Estimates appear only on mock results. Nothing shows until all eight subtests are finished (the server already enforces this).
- British spelling. Test first and see it fail.
- **No commit until the parent approves** (CLAUDE.md). This replaces the usual per-task commits.

## Review Focus

- A battery with no questions left (bank rebuilt after the mock): no `NaN`; that battery shows no estimate and there is no overall. Task 1.
- Nothing right, or everything right: scores stop at 59 and 141, ranges too. Task 1.
- Practice and Today results: no estimate at all. Task 2.
- A retake that is also untimed: both warnings. Task 2.

---

### Task 1: The estimate

**Files:**
- Create: `web/src/estimate.ts`
- Test: `tests/unit/estimate.test.ts`

**Interfaces:**
- Consumes: `EXAM`, `SubtestCode`, `Battery` from `shared/exam`.
- Produces:
  - `interface Estimate { score: number; low: number; high: number; stanine: number; percentile: number }`
  - `interface Row { correct: number; total: number; estimate: Estimate | null }`
  - `estimateMock(sections: { subtest: SubtestCode; correct: number; total: number }[]): { batteries: (Row & { battery: Battery })[]; overall: Row }`
  - Batteries come in the order Verbal, Non-Verbal, Quantitative, Spatial.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { EXAM, type SubtestCode } from '../../shared/exam';
import { estimateMock } from '../../web/src/estimate';

const sections = (right: Partial<Record<SubtestCode, number>>) =>
  EXAM.map((s) => ({ subtest: s.code, total: s.questions as number, correct: right[s.code] ?? 0 }));

describe('mock estimate', () => {
  // Verbal 34/48, Non-Verbal 31/48, Quantitative 25/36, Spatial 22/36: 112/168.
  const e = estimateMock(sections({ VC: 17, VA: 17, FC: 16, FM: 15, NA: 13, NS: 12, FA: 11, FR: 11 }));

  it('gives each battery its raw score and estimate', () => {
    expect(e.batteries.map((b) => [b.battery, b.correct, b.total, b.estimate!.score])).toEqual([
      ['Verbal', 34, 48, 117],
      ['Non-Verbal', 31, 48, 112],
      ['Quantitative', 25, 36, 116],
      ['Spatial', 22, 36, 109],
    ]);
  });

  it('averages the four battery scores for the overall figure', () => {
    expect(e.overall).toMatchObject({ correct: 112, total: 168 });
    expect(e.overall.estimate).toMatchObject({ score: 114, low: 104, high: 124, stanine: 7 });
  });

  it('gives stanine and percentile from the score', () => {
    const half = estimateMock(sections({ VC: 12, VA: 12, FC: 12, FM: 12, NA: 9, NS: 9, FA: 9, FR: 9 }));
    expect(half.overall.estimate).toEqual({ score: 100, low: 90, high: 110, stanine: 5, percentile: 50 });
    expect(e.batteries[0]!.estimate).toMatchObject({ stanine: 7, percentile: 87 });
  });

  it('stops at 59 and 141', () => {
    expect(estimateMock(sections({})).overall.estimate).toEqual({ score: 59, low: 59, high: 69, stanine: 1, percentile: 1 });
    const all = estimateMock(EXAM.map((s) => ({ subtest: s.code, total: s.questions, correct: s.questions })));
    expect(all.overall.estimate).toEqual({ score: 141, low: 131, high: 141, stanine: 9, percentile: 99 });
  });

  it('makes no estimate from a battery with no questions', () => {
    const gone = estimateMock(sections({}).map((s) => (s.subtest === 'FA' || s.subtest === 'FR' ? { ...s, total: 0 } : s)));
    expect(gone.batteries[3]!.estimate).toBeNull();
    expect(gone.overall.estimate).toBeNull();
  });
});
```

- [ ] **Step 2:** Run `npx vitest run tests/unit/estimate.test.ts`. Expected: FAIL, cannot find `web/src/estimate`.
- [ ] **Step 3: Implement `web/src/estimate.ts`.** Stanine is 1 plus the number of these lower bounds the score reaches: 74, 82, 89, 97, 104, 112, 119, 127. Percentile is the normal cumulative probability (mean 100, SD 15) as a whole number kept within 1 to 99; JavaScript has no `erf`, so use:

```ts
/** Normal cumulative probability (Zelen and Severo), good to about 7 decimal places. */
function cumulative(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const poly = t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  const tail = (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) * poly;
  return z >= 0 ? 1 - tail : tail;
}
```

- [ ] **Step 4:** Run the same command. Expected: 5 passed.

### Task 2: Results page and documents

**Files:**
- Modify: `web/src/Results.tsx`, `tests/e2e/mock.spec.ts`
- Modify: `CLAUDE.md`, `docs/PRD.md` (Scores, Out of scope, feature 4), `docs/PLAN.md` (line 26), `README.md` (line 24)
- Create: `docs/test-reports/mock-score-estimate.md`

**Interfaces:**
- Consumes: `estimateMock` from Task 1.
- Produces: on mock results, a table captioned `Home estimate, not a CAT4 result` with columns `Battery`, `Raw score`, `Correct`, `Estimated score`, `Likely range`, `Stanine`, `Percentile`; one row per battery, then `Overall`. A null estimate shows `–` in the last four columns.

- [ ] **Step 1: Write the failing browser tests** in `tests/e2e/mock.spec.ts`.

At the end of the whole-mock test, before going to `/#/mocks`:

```ts
const estimate = page.getByRole('table', { name: 'Home estimate, not a CAT4 result' });
await expect(estimate.getByRole('row', { name: /Overall/ })).toHaveText(/168 \/ 168\s*100%\s*141\s*131 to 141\s*9\s*99/);
await expect(page.getByText(/probably higher than on the day/)).toHaveCount(0);
```

New tests, using the API so they stay quick:

```ts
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
```

- [ ] **Step 2:** Run `npm run build && npx playwright test mock.spec.ts`. Expected: the whole-mock and retake tests FAIL (no table); practice passes.
- [ ] **Step 3: Implement in `Results.tsx`.** Only when `results.type === 'mock'`: the table goes after the mock/timed line, followed by a `hint` paragraph `Worked out from an assumed average of 50% correct. We do not have GL's age tables.` and then the warnings that apply. The subtest list and Review test stay.
- [ ] **Step 4:** Run `npm run build && npx playwright test mock.spec.ts`. Expected: all pass.
- [ ] **Step 5: Update the documents.** The rule becomes: scores are raw, except a labelled home estimate on mock results (formula in the spec); progress, trends, practice and worksheets stay raw.
- [ ] **Step 6:** Run `npm run verify`. Expected: everything passes. Check the results page by eye on a spare `PORT` and `DATA_FOLDER`.
- [ ] **Step 7:** Write `docs/test-reports/mock-score-estimate.md`, show the results and what to check, then **stop** for the parent's approval before any commit.
