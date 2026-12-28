export const SUBTEST_CODES = ['FC', 'FM', 'VC', 'VA', 'NA', 'NS', 'FA', 'FR'] as const;
export type SubtestCode = (typeof SUBTEST_CODES)[number];
export type Battery = 'Non-Verbal' | 'Verbal' | 'Quantitative' | 'Spatial';

export interface Subtest {
  code: SubtestCode;
  name: string;
  battery: Battery;
  part: 1 | 2 | 3;
  questions: number;
  minutes: number;
}

/** Level E structure in exam order (Year 8 / US Grade 7, ages 11.5–13.5). Sources: docs/exam-format.md. */
export const EXAM: readonly Subtest[] = [
  { code: 'FC', name: 'Figure Classification', battery: 'Non-Verbal', part: 1, questions: 24, minutes: 10 },
  { code: 'FM', name: 'Figure Matrices', battery: 'Non-Verbal', part: 1, questions: 24, minutes: 10 },
  { code: 'VC', name: 'Verbal Classification', battery: 'Verbal', part: 2, questions: 24, minutes: 8 },
  { code: 'VA', name: 'Verbal Analogies', battery: 'Verbal', part: 2, questions: 24, minutes: 8 },
  { code: 'NA', name: 'Number Analogies', battery: 'Quantitative', part: 2, questions: 18, minutes: 10 },
  { code: 'NS', name: 'Number Series', battery: 'Quantitative', part: 3, questions: 18, minutes: 8 },
  { code: 'FA', name: 'Figure Analysis', battery: 'Spatial', part: 3, questions: 18, minutes: 9 },
  { code: 'FR', name: 'Figure Recognition', battery: 'Spatial', part: 3, questions: 18, minutes: 9 },
];

/** Unconfirmed for the real test, so it is kept as one switch. */
export const ALLOW_BACK_WITHIN_SUBTEST = true;

export const MOCK_COUNT = 10;
export const PRACTICE_PER_SUBTEST = 300;

export function getSubtest(code: SubtestCode): Subtest {
  const subtest = EXAM.find((s) => s.code === code);
  if (!subtest) throw new Error(`Unknown subtest: ${code}`);
  return subtest;
}

/** Questions the bank must hold for one subtest: practice plus all locked mocks. */
export function requiredCount(code: SubtestCode): number {
  return PRACTICE_PER_SUBTEST + MOCK_COUNT * getSubtest(code).questions;
}

export const BANK_TOTAL = SUBTEST_CODES.reduce((total, code) => total + requiredCount(code), 0);

/** How many of each difficulty make up `total` questions: 30, 45 and 25 per cent. */
export function targetMix(total: number): Record<1 | 2 | 3, number> {
  const easy = Math.round(total * 0.3);
  const hard = Math.floor(total * 0.25);
  return { 1: easy, 2: total - easy - hard, 3: hard };
}
