import { describe, expect, it } from 'vitest';
import { planToday, type Marked } from '../../server/daily';
import { SUBTEST_CODES, type SubtestCode } from '../../shared/exam';
import { createRandom } from '../../shared/random';
import type { Question } from '../../shared/types';

const DAY = 86_400_000;
const NOW = 100 * DAY;

/** 40 practice questions for every subtest; only the fields the choice depends on. */
const pool = SUBTEST_CODES.flatMap((subtest) =>
  Array.from({ length: 40 }, (_, i) => ({ subtest, signature: `${subtest}-${i}`, difficulty: (i % 3) + 1, pool: 'practice' }) as Question),
);

const marked = (subtest: SubtestCode, i: number, correct: boolean, daysAgo: number): Marked => ({
  signature: `${subtest}-${i}`,
  correct: Number(correct),
  at: NOW - daysAgo * DAY,
});
/** Every subtest answered yesterday, all correct except where `scores` says how many of 10 were right. */
const recent = (scores: Partial<Record<SubtestCode, number>> = {}) =>
  SUBTEST_CODES.flatMap((s) => Array.from({ length: 10 }, (_, i) => marked(s, i, i < (scores[s] ?? 10), 1)));

const plan = (history: Marked[], questions = pool) =>
  planToday({
    pool: questions,
    history,
    lastSeen: new Map(history.map((h) => [h.signature, h.at])),
    now: NOW,
    random: createRandom(1),
  });
const sizes = (p: ReturnType<typeof plan>) => p.map((s) => [s.subtest, s.picked.length]);
const signatures = (p: ReturnType<typeof plan>) => p.flatMap((s) => s.picked.map((x) => x.question.signature));

describe("today's practice", () => {
  it('starts with the first two subtests and 30 different new questions', () => {
    const p = plan([]);
    expect(sizes(p)).toEqual([['FC', 15], ['FM', 15]]);
    expect(new Set(signatures(p)).size).toBe(30);
    expect(p.every((s) => s.picked.every((x) => !x.repeat))).toBe(true);
  });

  it('puts subtests unpractised for 5 days first, the longest wait first, however good they were', () => {
    const history = recent({ FC: 0, FM: 0 }).filter((h) => !/^(NS|FA)-/.test(h.signature));
    history.push(marked('NS', 0, true, 5), marked('FA', 0, true, 9));
    expect(plan(history).map((s) => s.subtest).slice(0, 2)).toEqual(['FA', 'NS']);
  });

  it('otherwise takes the two with the lowest recent accuracy', () => {
    expect(plan(recent({ NA: 2, VA: 5, FR: 7 })).map((s) => s.subtest).slice(0, 2)).toEqual(['NA', 'VA']);
  });

  it('does not count 4 days as unpractised', () => {
    const history = recent({ NA: 2, VA: 5 }).map((h) => (h.signature.startsWith('FR-') ? { ...h, at: NOW - 4 * DAY } : h));
    expect(plan(history).map((s) => s.subtest).slice(0, 2)).toEqual(['NA', 'VA']);
  });

  it('judges accuracy on the last 40 answers only', () => {
    const history = recent({ VC: 8, VA: 8 });
    // NS was poor long ago and has been perfect for the last 40 answers.
    for (let i = 0; i < 40; i++) history.push(marked('NS', i, false, 4), marked('NS', i, true, 2));
    expect(plan(history).map((s) => s.subtest).slice(0, 2)).toEqual(['VC', 'VA']);
  });

  it('brings back the four questions missed longest ago, inside their own subtest', () => {
    const history = recent({ NA: 2, VA: 2 });
    history.push(
      marked('NA', 20, false, 3), marked('VA', 20, false, 3),
      marked('FC', 20, false, 4), marked('FC', 21, false, 4),
      marked('FM', 20, false, 2),
    );
    // NA and VA each have eight older-than-FM misses from yesterday that are newer than these.
    const p = plan(history);
    const back = p.flatMap((s) => s.picked.filter((x) => x.repeat).map((x) => x.question.signature));
    expect(back.sort()).toEqual(['FC-20', 'FC-21', 'NA-20', 'VA-20']);
    // VA and NA are level, so they follow exam order.
    expect(sizes(p)).toEqual([['VA', 14], ['NA', 14], ['FC', 2]]);
    for (const s of p) expect(s.picked.every((x) => x.question.subtest === s.subtest)).toBe(true);
    for (const s of p) expect(s.picked.map((x) => x.question.difficulty)).toEqual(s.picked.map((x) => x.question.difficulty).sort());
  });

  it('fills a shortage of missed questions with new ones', () => {
    const history = [...recent(), marked('NS', 20, false, 1)];
    const p = plan(history);
    expect(signatures(p)).toHaveLength(30);
    expect(signatures(p)).toContain('NS-20');
    expect(p.flatMap((s) => s.picked.filter((x) => x.repeat))).toHaveLength(1);
  });

  it('forgets a miss once it has been answered correctly', () => {
    const history = [...recent(), marked('NS', 20, false, 3), marked('NS', 20, true, 2)];
    expect(plan(history).flatMap((s) => s.picked.filter((x) => x.repeat))).toHaveLength(0);
  });

  it('never brings back a mock question', () => {
    const questions = pool.map((q) => (q.signature === 'FC-20' ? ({ ...q, pool: 'mock1' } as Question) : q));
    expect(signatures(plan([...recent(), marked('FC', 20, false, 3)], questions))).not.toContain('FC-20');
  });
});
