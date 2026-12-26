import { describe, expect, it } from 'vitest';
import { summarise, type SectionRecord } from '../../web/src/stats';

// Local dates: Monday 4 January 2027 starts a week.
const day = (d: number) => new Date(2027, 0, d, 12).getTime();
const record = (subtest: SectionRecord['subtest'], date: number, questions: number, correct: number, answered = questions, ms = answered * 20_000) =>
  ({ subtest, at: day(date), questions, correct, answered, ms });

const fixture = [
  record('NA', 4, 10, 4),
  record('NA', 10, 10, 8), // Sunday of the same week
  record('NS', 11, 20, 10, 16, 16 * 30_000),
  record('FC', 18, 10, 9),
];

describe('progress figures', () => {
  const s = summarise(fixture);

  it('totals each subtest, with accuracy and seconds per answered question', () => {
    expect(s.subtests.find((x) => x.subtest === 'NA')).toMatchObject({ questions: 20, correct: 12, accuracy: 0.6, seconds: 20 });
    expect(s.subtests.find((x) => x.subtest === 'NS')).toMatchObject({ questions: 20, correct: 10, accuracy: 0.5, seconds: 30 });
    expect(s.subtests.find((x) => x.subtest === 'VA')).toMatchObject({ questions: 0, accuracy: null, seconds: null });
  });

  it('gives the exam pace beside it', () => {
    // 18 questions in 10 minutes.
    expect(s.subtests.find((x) => x.subtest === 'NA')!.examSeconds).toBe(33);
  });

  it('totals each battery', () => {
    expect(s.batteries.map((b) => [b.battery, b.questions, b.correct])).toEqual([
      ['Non-Verbal', 10, 9],
      ['Verbal', 0, 0],
      ['Quantitative', 40, 22],
      ['Spatial', 0, 0],
    ]);
    expect(s.batteries[2]!.seconds).toBeCloseTo((20 * 20 + 16 * 30) / 36, 5);
    expect(s.overall).toMatchObject({ questions: 50, correct: 31, accuracy: 0.62 });
  });

  it('follows the trend week by week, keeping empty weeks', () => {
    expect(s.weeks.map((w) => [w.week, w.overall])).toEqual([
      ['2027-01-04', 0.6],
      ['2027-01-11', 0.5],
      ['2027-01-18', 0.9],
    ]);
    expect(s.weeks.map((w) => w.batteries.Quantitative)).toEqual([0.6, 0.5, null]);
    const gap = summarise([record('NA', 4, 10, 5), record('NA', 18, 10, 5)]);
    expect(gap.weeks.map((w) => w.overall)).toEqual([0.5, null, 0.5]);
  });

  it('names weak areas from recent work only, the weakest first', () => {
    expect(s.weak.map((w) => w.subtest)).toEqual(['NS', 'NA']);
    // Poor long ago, then 40 good answers: no longer weak.
    const improved = summarise([record('VA', 4, 40, 4), record('VA', 11, 40, 36)]);
    expect(improved.weak).toEqual([]);
    // Too little to judge.
    expect(summarise([record('VA', 4, 9, 0)]).weak).toEqual([]);
  });

  it('copes with nothing done yet', () => {
    expect(summarise([])).toMatchObject({ weeks: [], weak: [], overall: { questions: 0, accuracy: null } });
  });
});
