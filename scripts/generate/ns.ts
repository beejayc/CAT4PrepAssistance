import { createRandom, type Random } from '../../shared/random';
import type { Question } from '../../shared/types';
import { makeQuestion, type Draft, type RuleMaker } from './common';

/** Builds the draft from a series whose last value is the answer. */
function draft(tag: string, series: number[], mistakes: number[], steps: string[]): Draft | null {
  if (series.some((n) => !Number.isInteger(n) || n < 0 || n > 250)) return null;
  const shown = series.slice(0, -1);
  // A series that stalls on one number has no rule worth finding.
  if (new Set(shown).size < shown.length - 1) return null;
  const answer = series.at(-1)!;
  const last = shown.at(-1)!;
  const previous = shown.at(-2)!;
  return {
    rule: tag,
    stem: `${shown.join(', ')}, ?`,
    answer,
    mistakes: [...mistakes, last + (last - previous)],
    explanation: [...steps.map((text) => ({ text })), { text: `The missing number is ${answer}.` }],
  };
}

/** Builds `length` terms from a starting value and a next-term function. */
const build = (first: number, length: number, next: (previous: number, i: number) => number) => {
  const series = [first];
  for (let i = 0; series.length < length; i++) series.push(next(series[i]!, i));
  return series;
};

/** A series whose gaps grow (or, going down, shrink) by the same amount each time. */
function steadyGaps(tag: string, r: Random, direction: 1 | -1): Draft | null {
  const start = r.int(2, 6);
  const growth = r.int(2, 5);
  const first = direction > 0 ? r.int(1, 30) : r.int(100, 200);
  const s = build(first, 6, (x, i) => x + direction * (start + growth * i));
  const [a, last] = [s.at(-1)!, s.at(-2)!];
  const sizes = s.slice(1).map((n, i) => Math.abs(n - s[i]!));
  const sign = direction > 0 ? '+' : '−';
  return draft(tag, s, [last + direction * sizes.at(-2)!, a + direction * growth, a - direction * growth], [
    `The gaps between the numbers are ${sizes.slice(0, -1).join(', ')}: each gap is ${growth} bigger than the last.`,
    `The next gap is ${sizes.at(-1)}, and ${last} ${sign} ${sizes.at(-1)} = ${a}.`,
  ]);
}

/** CAT4 Level E (Year 8): no plain constant step/ratio, no cubes, all terms ≤ 250. */
export const NS_RULES: RuleMaker[] = [
  { tag: 'growing-differences', difficulty: 1, make: (r) => steadyGaps('growing-differences', r, 1) },
  { tag: 'shrinking-numbers', difficulty: 1, make: (r) => steadyGaps('shrinking-numbers', r, -1) },
  {
    tag: 'alternating-add-subtract',
    difficulty: 1,
    make: (r) => {
      const up = r.int(3, 12);
      const down = r.int(1, 9);
      if (up === down) return null;
      const s = build(r.int(5, 30), 7, (x, i) => (i % 2 === 0 ? x + up : x - down));
      const [a, last] = [s.at(-1)!, s.at(-2)!];
      // Six terms are shown, so the step to the answer is a subtraction.
      return draft('alternating-add-subtract', s, [last + up, last - up, last + down], [
        `The steps take turns: add ${up}, then subtract ${down}.`,
        `The next step is subtract ${down}: ${last} − ${down} = ${a}.`,
      ]);
    },
  },
  {
    tag: 'interleaved',
    difficulty: 1,
    make: (r) => {
      const stepA = r.int(2, 9);
      const stepB = r.int(2, 9) * r.pick([1, -1]);
      if (stepA === stepB) return null;
      const first = build(r.int(1, 20), 4, (x) => x + stepA);
      const second = build(r.int(40, 80), 4, (x) => x + stepB);
      const s = first.flatMap((n, i) => [n, second[i]!]);
      // Seven terms are shown; the eighth belongs to the second series.
      const [a, previous] = [s.at(-1)!, s.at(-3)!];
      return draft('interleaved', s, [s.at(-2)! + stepA, a + stepB, previous + stepA], [
        `Two series take turns. One is ${first.join(', ')}.`,
        `The other is ${second.slice(0, -1).join(', ')}, changing by ${stepB > 0 ? '+' : '−'}${Math.abs(stepB)} each time.`,
        `The missing number belongs to the second series: ${previous} ${stepB > 0 ? '+' : '−'} ${Math.abs(stepB)} = ${a}.`,
      ]);
    },
  },
  {
    tag: 'multiply-then-adjust',
    difficulty: 2,
    make: (r) => {
      const m = r.int(2, 3);
      const k = r.int(1, 8) * r.pick([1, -1]);
      const s = build(r.int(2, 10), 6, (x) => x * m + k);
      const [a, last] = [s.at(-1)!, s.at(-2)!];
      const sign = k > 0 ? '+' : '−';
      return draft('multiply-then-adjust', s, [last * m, last * m - k, a + k], [
        `Each number is the one before multiplied by ${m}, ${sign} ${Math.abs(k)}.`,
        `${last} × ${m} ${sign} ${Math.abs(k)} = ${a}.`,
      ]);
    },
  },
  {
    tag: 'doubling-differences',
    difficulty: 2,
    make: (r) => {
      const gap = r.int(2, 7);
      const s = build(r.int(3, 40), 6, (x, i) => x + gap * 2 ** i);
      const [a, last] = [s.at(-1)!, s.at(-2)!];
      const gaps = s.slice(1).map((n, i) => n - s[i]!);
      return draft('doubling-differences', s, [last + gaps.at(-2)!, a - gap, a + gap, last * 2], [
        `The gaps are ${gaps.slice(0, -1).join(', ')}: each gap is double the one before.`,
        `The next gap is ${gaps.at(-1)}, and ${last} + ${gaps.at(-1)} = ${a}.`,
      ]);
    },
  },
  {
    tag: 'squares-shifted',
    difficulty: 2,
    make: (r) => {
      const from = r.int(1, 6);
      const k = r.int(1, 9) * r.pick([1, -1]);
      const s = Array.from({ length: 7 }, (_, i) => (from + i) ** 2 + k);
      const [a, last] = [s.at(-1)!, s.at(-2)!];
      const n = from + 6;
      const sign = k > 0 ? '+' : '−';
      return draft('squares-shifted', s, [n * n, n * n - k, last + (last - s.at(-3)!)], [
        `These are square numbers ${sign} ${Math.abs(k)}, starting from ${from} × ${from}.`,
        `${n} × ${n} ${sign} ${Math.abs(k)} = ${a}.`,
      ]);
    },
  },
  {
    tag: 'sum-of-previous-two',
    difficulty: 2,
    make: (r) => {
      const s = [r.int(2, 9), r.int(5, 14)];
      while (s.length < 7) s.push(s.at(-1)! + s.at(-2)!);
      const [a, last, before] = [s.at(-1)!, s.at(-2)!, s.at(-3)!];
      return draft('sum-of-previous-two', s, [last * 2, last + s.at(-4)!, a + before], [
        'Each number is the sum of the two before it.',
        `${before} + ${last} = ${a}.`,
      ]);
    },
  },
  {
    tag: 'alternating-multiply',
    difficulty: 3,
    make: (r) => {
      const m = r.int(2, 3);
      const k = r.int(1, 7) * r.pick([1, -1]);
      const s = build(r.int(2, 9), 7, (x, i) => (i % 2 === 0 ? x * m : x + k));
      const [a, last] = [s.at(-1)!, s.at(-2)!];
      const words = k > 0 ? `add ${k}` : `subtract ${-k}`;
      return draft('alternating-multiply', s, [last * m, last - k, a * m], [
        `The steps take turns: multiply by ${m}, then ${words}.`,
        `The next step is ${words}: ${last} ${k > 0 ? '+' : '−'} ${Math.abs(k)} = ${a}.`,
      ]);
    },
  },
  {
    tag: 'alternating-divide',
    difficulty: 3,
    make: (r) => {
      const m = r.int(2, 3);
      const k = r.int(2, 9) * r.pick([1, -1]);
      // Six terms are shown, so the step to the answer adjusts by k.
      const s = build(r.int(6, 50) * m * m, 7, (x, i) => (i % 2 === 0 ? x / m : x + k));
      const [a, last] = [s.at(-1)!, s.at(-2)!];
      const words = k > 0 ? `add ${k}` : `subtract ${-k}`;
      const sign = k > 0 ? '+' : '−';
      return draft('alternating-divide', s, [last - k, a + m, last + m, a - m], [
        `The steps take turns: divide by ${m}, then ${words}.`,
        `The next step is ${words}: ${last} ${sign} ${Math.abs(k)} = ${a}.`,
      ]);
    },
  },
  {
    tag: 'halving-differences',
    difficulty: 3,
    make: (r) => {
      const endGap = r.int(1, 6);
      const direction = r.pick([1, -1] as const);
      const totalSpan = endGap * 31;
      const first = direction > 0 ? r.int(3, Math.max(4, 240 - totalSpan)) : r.int(totalSpan + 5, 245);
      const s = build(first, 6, (x, i) => x + direction * endGap * 2 ** (4 - i));
      const [a, last] = [s.at(-1)!, s.at(-2)!];
      const gaps = s.slice(1).map((n, i) => Math.abs(n - s[i]!));
      const sign = direction > 0 ? '+' : '−';
      return draft('halving-differences', s, [last + direction * gaps.at(-2)!, a + direction * endGap, a - direction * endGap], [
        `The gaps are ${gaps.slice(0, -1).join(', ')}: each gap is half the one before.`,
        `The next gap is ${gaps.at(-1)}, and ${last} ${sign} ${gaps.at(-1)} = ${a}.`,
      ]);
    },
  },
];

export function generateNS(seed: number, difficulty: 1 | 2 | 3): Question {
  return makeQuestion('NS', NS_RULES, seed, difficulty, createRandom(seed));
}
