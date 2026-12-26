import { describe, expect, it } from 'vitest';
import { BANK_TOTAL, EXAM, MOCK_COUNT, SUBTEST_CODES, requiredCount } from '../../shared/exam';

const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);

describe('exam structure', () => {
  it('has 8 subtests, 168 questions and 72 minutes', () => {
    expect(EXAM).toHaveLength(8);
    expect(sum(EXAM.map((s) => s.questions))).toBe(168);
    expect(sum(EXAM.map((s) => s.minutes))).toBe(72);
  });

  it('runs in the real order across three parts', () => {
    expect(SUBTEST_CODES).toEqual(['FC', 'FM', 'VC', 'VA', 'NA', 'NS', 'FA', 'FR']);
    expect(EXAM.map((s) => s.part)).toEqual([1, 1, 2, 2, 2, 3, 3, 3]);
  });

  it('needs 370 or 340 questions per subtest and 2,840 in total', () => {
    expect(MOCK_COUNT).toBe(5);
    expect(requiredCount('FC')).toBe(370);
    expect(requiredCount('NS')).toBe(340);
    expect(BANK_TOTAL).toBe(2840);
  });
});
