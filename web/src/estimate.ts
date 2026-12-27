/**
 * A home estimate of CAT4 figures from a mock's raw scores. It is not GL's scoring: we do not
 * have their norms, so it assumes an average of 50% correct and 18 points to a standard step.
 */
import { EXAM, type Battery, type SubtestCode } from '../../shared/exam';

export interface Estimate { score: number; low: number; high: number; stanine: number; percentile: number }
export interface Row { correct: number; total: number; estimate: Estimate | null }

const BATTERIES: Battery[] = ['Verbal', 'Non-Verbal', 'Quantitative', 'Spatial'];
const AVERAGE_PERCENT = 50;
const PERCENT_PER_STEP = 18;
/** The lowest score of stanines 2 to 9. */
const STANINES = [74, 82, 89, 97, 104, 112, 119, 127];

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const within = (score: number) => clamp(Math.round(score), 59, 141);

/** Normal cumulative probability (Zelen and Severo), good to about 7 decimal places. */
function cumulative(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const poly = t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  const tail = (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) * poly;
  return z >= 0 ? 1 - tail : tail;
}

const describe = (score: number): Estimate => ({
  score,
  low: within(score - 10),
  high: within(score + 10),
  stanine: 1 + STANINES.filter((lowest) => score >= lowest).length,
  percentile: clamp(Math.round(cumulative((score - 100) / 15) * 100), 1, 99),
});

export function estimateMock(sections: { subtest: SubtestCode; correct: number; total: number }[]) {
  const sum = (rows: { correct: number; total: number }[]) => ({
    correct: rows.reduce((n, r) => n + r.correct, 0),
    total: rows.reduce((n, r) => n + r.total, 0),
  });
  const batteries = BATTERIES.map((battery) => {
    const subtests = EXAM.filter((e) => e.battery === battery);
    const { correct, total } = sum(sections.filter((s) => subtests.some((e) => e.code === s.subtest)));
    // A rebuilt bank can drop questions from an old mock, and what is left is too little to judge by.
    const whole = total === subtests.reduce((n, e) => n + e.questions, 0);
    const percent = (100 * correct) / total;
    const estimate = whole ? describe(within(100 + (15 * (percent - AVERAGE_PERCENT)) / PERCENT_PER_STEP)) : null;
    return { battery, correct, total, estimate };
  });
  const scores = batteries.flatMap((b) => (b.estimate ? [b.estimate.score] : []));
  const estimate = scores.length === BATTERIES.length ? describe(within(scores.reduce((a, b) => a + b) / scores.length)) : null;
  return { batteries, overall: { ...sum(sections), estimate } };
}
