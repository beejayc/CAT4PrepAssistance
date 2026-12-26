import { MOCK_COUNT, getSubtest, requiredCount, type SubtestCode } from '../shared/exam';
import { createRandom } from '../shared/random';
import type { Pool, Question } from '../shared/types';

const LEVELS = [1, 2, 3] as const;
const MAX_SCIENCE_SHARE = 0.25;

/** How many of each difficulty make up `total` questions: 30, 45 and 25 per cent. */
export function targetMix(total: number): Record<1 | 2 | 3, number> {
  const easy = Math.round(total * 0.3);
  const hard = Math.floor(total * 0.25);
  return { 1: easy, 2: total - easy - hard, 3: hard };
}

const isScience = (q: Question) => q.ruleTags.includes('domain:science');

/** Takes exactly the required questions, fills the locked mocks first and gives each its id. */
export function assignPools(code: SubtestCode, available: Question[]): Question[] {
  const total = requiredCount(code);
  const wanted = targetMix(total);
  const scienceLimit = code === 'VC' ? Math.floor(total * MAX_SCIENCE_SHARE) : total;
  // Mixed with a fixed seed, so that no pool is filled from only the first batches written.
  const mixed = createRandom(2840).shuffle(available);

  const byLevel = LEVELS.map((level) => {
    const pool = mixed.filter((q) => q.difficulty === level);
    // Science gets its own share of each level, so that it is spread evenly.
    const limit = Math.floor((scienceLimit * wanted[level]) / total);
    const scientific = pool.filter(isScience).slice(0, limit);
    const others = pool.filter((q) => !isScience(q)).slice(0, wanted[level] - scientific.length);
    // Interleave, so that no pool gets all the science.
    const chosen = [...others];
    scientific.forEach((q, i) => chosen.splice(Math.floor((i * chosen.length) / scientific.length), 0, q));
    if (chosen.length < wanted[level]) {
      throw new Error(`${code} needs ${wanted[level]} questions at level ${level} but has ${chosen.length}`);
    }
    return chosen;
  });

  const size = getSubtest(code).questions;
  const perMock = targetMix(size);
  const taken = [0, 0, 0];
  const take = (level: number, n: number) => byLevel[level]!.slice(taken[level]!, (taken[level]! += n));
  const bank: Question[] = [];
  const add = (questions: Question[], pool: Pool) => bank.push(...questions.map((q) => ({ ...q, pool })));
  for (let mock = 1; mock <= MOCK_COUNT; mock++) {
    add(LEVELS.flatMap((level, i) => take(i, perMock[level])), `mock${mock}` as Pool);
  }
  add(LEVELS.flatMap((_, i) => take(i, Infinity)), 'practice');

  return bank.map((q, i) => ({ ...q, id: `${code}-${String(i + 1).padStart(4, '0')}` }));
}
