import { describe, expect, it } from 'vitest';
import { solveNS } from '../../scripts/validate/solve-ns';

const answers = (terms: number[]) => {
  const fits = solveNS(terms);
  const fewest = Math.min(...fits.map((f) => f.steps));
  return [...new Set(fits.filter((f) => f.steps === fewest).map((f) => f.answer))];
};

describe('solveNS known answers', () => {
  const cases: [string, number[], number][] = [
    ['constant step up', [2, 5, 8, 11, 14], 17],
    ['constant step down', [40, 34, 28, 22, 16], 10],
    ['multiply', [3, 6, 12, 24, 48], 96],
    ['divide', [243, 81, 27, 9, 3], 1],
    ['alternating add and subtract', [10, 15, 13, 18, 16, 21], 19],
    ['alternating multiply and subtract', [3, 6, 5, 10, 9, 18], 17],
    ['interleaved', [2, 30, 5, 28, 8, 26, 11], 24],
    ['growing differences', [1, 3, 7, 13, 21], 31],
    ['sum of previous two', [2, 3, 5, 8, 13], 21],
    ['cubes plus two', [3, 10, 29, 66, 127], 218],
  ];
  it.each(cases)('%s', (_name, terms, expected) => {
    expect(answers(terms)).toEqual([expected]);
  });

  it('finds every rule when a series is ambiguous', () => {
    const found = solveNS([2, 4, 8, 14]).map((f) => f.answer);
    expect(found).toContain(22);
    expect(found).toContain(24);
  });

  it('finds nothing for a series with no rule', () => {
    expect(solveNS([5, 90, 2, 41, 7, 7])).toEqual([]);
  });
});
