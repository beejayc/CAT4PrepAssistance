import { describe, expect, it } from 'vitest';
import type { Question } from '../../shared/types';
import { buildAccepted } from '../../scripts/generate/build';
import { solveNA } from '../../scripts/validate/solve-na';
import { solveNS } from '../../scripts/validate/solve-ns';

const WANTED = { 1: 40, 2: 60, 3: 40 } as const;
const na = buildAccepted('NA', WANTED, 3000).accepted;
const ns = buildAccepted('NS', WANTED, 9000).accepted;

const numbers = (q: Question) => (q.stem.kind === 'numbers' ? q.stem.text.match(/\d+/g)!.map(Number) : []);
const options = (q: Question) => q.options.map((o) => (o.kind === 'text' ? Number(o.text) : NaN));
const key = (q: Question) => options(q)[q.answerIndex]!;

describe('reference difficulty', () => {
  it('has no number analogy that a single operation explains', () => {
    for (const q of na) {
      const [a, b, c, d, e] = numbers(q) as [number, number, number, number, number];
      expect(solveNA([[a, b], [c, d]], e).filter((f) => f.steps < 2)).toEqual([]);
    }
  });

  it('has no series with just a constant step or ratio', () => {
    for (const q of ns) expect(solveNS(numbers(q)).filter((f) => f.steps < 2)).toEqual([]);
  });

  it('keeps every wrong option close to the answer', () => {
    for (const q of [...na, ...ns]) {
      const limit = Math.max(10, Math.ceil(key(q) * 0.25));
      for (const o of options(q)) expect(Math.abs(o - key(q))).toBeLessThanOrEqual(limit);
    }
  });

  it('often offers the answer of a rule that fits only the first pair', () => {
    const trapped = na.filter((q) => {
      const [a, b, , , e] = numbers(q) as [number, number, number, number, number];
      return options(q).some((o, i) => {
        if (i === q.answerIndex) return false;
        if (o === e + (b - a)) return true;
        return [2, 3, 4, 5, 6].some((m) =>
          [(x: number) => x * m, (x: number) => x / m].some((f) => Math.abs(b - f(a)) <= 12 && o === f(e) + (b - f(a))),
        );
      });
    });
    expect(trapped.length).toBeGreaterThan(na.length / 3);
  });
});
