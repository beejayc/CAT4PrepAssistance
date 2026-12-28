import { describe, expect, it } from 'vitest';
import type { Question } from '../../shared/types';
import { assignPools, targetMix } from '../../scripts/assemble';

const make = (n: number, difficulty: 1 | 2 | 3, tag = 'x'): Question[] =>
  Array.from({ length: n }, (_, i) => ({
    id: 'VC-0000', subtest: 'VC', difficulty, ruleTags: [tag], seed: 1, stem: { kind: 'words', text: `${tag}${difficulty}-${i}` },
    options: [], answerIndex: 0, explanation: [], pool: 'practice', signature: `${tag}${difficulty}-${i}`,
  }));

describe('assembling a subtest', () => {
  it('splits a total into 30, 45 and 25 per cent', () => {
    expect(targetMix(540)).toEqual({ 1: 162, 2: 243, 3: 135 });
    expect(targetMix(24)).toEqual({ 1: 7, 2: 11, 3: 6 });
    for (const n of [540, 480, 300, 24, 18]) expect(Object.values(targetMix(n)).reduce((a, b) => a + b)).toBe(n);
  });

  it('fills ten mocks, easy first, then practice, with exact counts', () => {
    const pool = [...make(300, 3), ...make(300, 1), ...make(300, 2)];
    const bank = assignPools('VC', pool);
    expect(bank).toHaveLength(540);
    expect(new Set(bank.map((q) => q.id)).size).toBe(540);
    for (const name of ['mock1', 'mock2', 'mock3', 'mock4', 'mock5', 'mock6', 'mock7', 'mock8', 'mock9', 'mock10'] as const) {
      const mock = bank.filter((q) => q.pool === name);
      expect(mock).toHaveLength(24);
      expect(mock.map((q) => q.difficulty)).toEqual([...mock.map((q) => q.difficulty)].sort());
    }
    expect(bank.filter((q) => q.pool === 'practice')).toHaveLength(300);
  });

  it('fails loudly when there are too few questions', () => {
    expect(() => assignPools('VC', make(100, 1))).toThrow(/VC/);
  });

  it('keeps science-heavy classification to a quarter', () => {
    const pool = [...make(300, 1, 'domain:science'), ...make(300, 2, 'domain:science'), ...make(300, 3, 'domain:science'),
      ...make(150, 1), ...make(200, 2), ...make(150, 3)];
    const science = assignPools('VC', pool).filter((q) => q.ruleTags.includes('domain:science')).length;
    expect(science).toBeLessThanOrEqual(540 / 4);
  });

  it('fills each mock from the whole supply, not just the first batches', () => {
    const batches = ['first', 'second', 'third', 'fourth'];
    const pool = batches.flatMap((tag) => [...make(50, 1, tag), ...make(70, 2, tag), ...make(40, 3, tag)]);
    const bank = assignPools('VA', pool);
    for (const name of ['mock1', 'mock5', 'mock10'] as const) {
      expect(new Set(bank.filter((q) => q.pool === name).map((q) => q.ruleTags[0])).size).toBe(4);
    }
    expect(assignPools('VA', pool)).toEqual(bank);
  });
});
