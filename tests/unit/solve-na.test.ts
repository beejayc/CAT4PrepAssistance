import { describe, expect, it } from 'vitest';
import { solveNA } from '../../scripts/validate/solve-na';

type Pair = [number, number];
const answers = (pairs: Pair[], query: number) => {
  const fits = solveNA(pairs, query);
  const fewest = Math.min(...fits.map((f) => f.steps));
  return [...new Set(fits.filter((f) => f.steps === fewest).map((f) => f.answer))];
};

describe('solveNA known answers', () => {
  const cases: [string, Pair[], number, number][] = [
    ['add', [[3, 10], [8, 15]], 12, 19],
    ['subtract', [[20, 14], [11, 5]], 30, 24],
    ['multiply', [[3, 12], [5, 20]], 7, 28],
    ['divide', [[24, 8], [15, 5]], 36, 12],
    ['square', [[3, 9], [5, 25]], 7, 49],
    ['multiply then add', [[3, 7], [5, 11]], 8, 17],
    ['multiply then subtract', [[4, 10], [6, 16]], 9, 25],
    ['add then multiply', [[2, 15], [4, 21]], 7, 30],
    ['subtract then multiply', [[5, 8], [7, 16]], 10, 28],
    ['divide then add', [[12, 11], [20, 15]], 28, 19],
    ['divide then subtract', [[20, 1], [36, 5]], 44, 7],
    ['square then add', [[4, 21], [9, 86]], 6, 41],
    ['square then subtract', [[5, 22], [8, 61]], 7, 46],
  ];
  it.each(cases)('%s', (_name, pairs, query, expected) => {
    expect(answers(pairs, query)).toEqual([expected]);
  });

  it('finds every rule when the pairs are ambiguous', () => {
    const found = solveNA([[2, 6], [3, 12]], 5).map((f) => f.answer);
    expect(found).toContain(30);
    expect(found).toContain(24);
  });

  it('finds nothing for unrelated pairs', () => {
    expect(solveNA([[2, 97], [3, 5]], 4)).toEqual([]);
  });
});
