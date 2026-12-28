import { createRandom, type Random } from '../../shared/random';
import type { Question } from '../../shared/types';
import { makeQuestion, type RuleMaker } from './common';

interface Step {
  symbol: '+' | '−' | '×' | '÷';
  words: string;
  k: number;
}

const run = (step: Step, x: number) =>
  step.symbol === '+' ? x + step.k : step.symbol === '−' ? x - step.k : step.symbol === '×' ? x * step.k : x / step.k;

const add = (k: number): Step => ({ symbol: '+', words: `add ${k}`, k });
const subtract = (k: number): Step => ({ symbol: '−', words: `subtract ${k}`, k });
const times = (k: number): Step => ({ symbol: '×', words: `multiply by ${k}`, k });
const divide = (k: number): Step => ({ symbol: '÷', words: `divide by ${k}`, k });

/** The operation a student is most likely to confuse with this one. */
const opposite = (s: Step): Step =>
  ({ '+': subtract(s.k), '−': add(s.k), '×': add(s.k), '÷': subtract(s.k) })[s.symbol];

interface Spec {
  inputs: [number, number, number];
  steps: Step[];
  /** Square the number before the steps. */
  power?: 2;
  /** Square the number after the steps. */
  powerAfter?: 2;
  /** Then add (1) or subtract (-1) the number itself. */
  own?: 1 | -1;
}

function draft(tag: string, { inputs, steps, power, powerAfter, own }: Spec) {
  if (new Set(inputs).size !== 3) return null;
  const start = (x: number) => (power ? x ** power : x);
  const finish = (v: number) => (powerAfter ? v ** powerAfter : v);
  const apply = (x: number, parts: Step[] = steps) =>
    finish(parts.reduce((v, s) => run(s, v), start(x))) + (own ?? 0) * x;
  // Every stage must be a whole non-negative number, so that no working needs fractions or negatives.
  const whole = (x: number) =>
    steps.every((_, i) => {
      const val = steps.slice(0, i + 1).reduce((v, s) => run(s, v), start(x));
      return Number.isInteger(val) && val > 0;
    });
  if (!inputs.every(whole)) return null;
  const results = inputs.map((x) => apply(x));
  if (results.some((r) => r < 0 || r > 200)) return null;
  const [a, c, e] = inputs;
  const [b, d, answer] = results as [number, number, number];

  const working = (x: number) => {
    let value = x;
    const lines: string[] = [];
    if (power) {
      lines.push(`${x} × ${x} = ${start(x)}`);
      value = start(x);
    }
    for (const step of steps) {
      lines.push(`${value} ${step.symbol} ${step.k} = ${run(step, value)}`);
      value = run(step, value);
    }
    if (powerAfter) {
      lines.push(`${value} × ${value} = ${finish(value)}`);
      value = finish(value);
    }
    if (own) lines.push(`${value} ${own > 0 ? '+' : '−'} ${x} = ${value + own * x}`);
    return lines.join(', then ');
  };
  const words = [
    ...(power === 2 ? ['square the number'] : []),
    ...steps.map((s) => s.words),
    ...(powerAfter === 2 ? ['square the number'] : []),
    ...(own ? [own > 0 ? 'add the number you started with' : 'subtract the number you started with'] : []),
  ].join(', then ');

  // Simple rules that work for the first pair only: add, or multiply or divide and then adjust.
  const bases: ((x: number) => number)[] = [
    (x) => x,
    ...[2, 3, 4, 5, 6].flatMap((m) => [(x: number) => x * m, (x: number) => x / m]),
  ];
  const trap = bases
    .map((base, i) => {
      const k = b - base(a);
      const value = base(e) + k;
      const tempting = (i === 0 || Math.abs(k) <= 12) && base(c) + k !== d && value !== answer;
      return tempting && Number.isInteger(k) && Number.isInteger(value) && value >= 0 && Math.abs(value - answer) <= Math.max(10, answer * 0.25)
        ? value
        : undefined;
    })
    .find((value) => value !== undefined);

  const last = steps.at(-1);
  const mistakes = [
    ...(last ? [apply(e, [...steps.slice(0, -1), opposite(last)]), apply(e, steps.slice(0, -1))] : []),
    ...(steps.length === 2 ? [apply(e, [steps[1]!, steps[0]!]), answer + steps[1]!.k, answer - steps[1]!.k] : []),
    ...(power ? [start(e), start(e) - (own ?? 0) * e, answer + e, answer - e] : []),
    ...(powerAfter && last ? [e * e + last.k, e * e - last.k, e * e] : []),
    d + (e - c),
  ];

  return {
    rule: tag,
    stem: `[${a} → ${b}]  [${c} → ${d}]  [${e} → ?]`,
    answer,
    mistakes,
    trap,
    explanation: [
      { text: `The rule is: ${words}.` },
      { text: `Check the first pair: ${working(a)}.` },
      { text: `Check the second pair: ${working(c)}.` },
      { text: `So for ${e}: ${working(e)}. The answer is ${answer}.` },
    ],
  };
}

const three = (r: Random, min: number, max: number) =>
  [r.int(min, max), r.int(min, max), r.int(min, max)] as [number, number, number];
const multiples = (r: Random, m: number, min: number, max: number) =>
  three(r, min, max).map((n) => n * m) as [number, number, number];

const rule = (tag: string, difficulty: 1 | 2 | 3, spec: (r: Random) => Spec): RuleMaker => ({
  tag,
  difficulty,
  make: (r) => draft(tag, spec(r)),
});

/** CAT4 Level E (Year 8): no single-operation rules, no cubes, outputs ≤ 200. */
export const NA_RULES: RuleMaker[] = [
  rule('multiply-then-add', 1, (r) => ({ inputs: three(r, 4, 16), steps: [times(r.int(2, 5)), add(r.int(1, 9))] })),
  rule('multiply-then-subtract', 1, (r) => ({
    inputs: three(r, 6, 24),
    steps: [times(r.int(2, 5)), subtract(r.int(1, 9))],
  })),
  rule('divide-then-add', 2, (r) => {
    const m = r.int(3, 6);
    return { inputs: multiples(r, m, 5, 18), steps: [divide(m), add(r.int(2, 9))] };
  }),
  rule('divide-then-subtract', 2, (r) => {
    const m = r.int(3, 6);
    return { inputs: multiples(r, m, 8, 20), steps: [divide(m), subtract(r.int(2, 7))] };
  }),
  rule('fraction-of', 2, (r) => {
    const [p, q] = r.pick([[3, 2], [5, 2], [2, 3], [3, 4], [4, 3], [5, 4]] as const);
    return { inputs: multiples(r, q, 4, 16), steps: [times(p), divide(q)] };
  }),
  rule('add-then-multiply', 2, (r) => ({ inputs: three(r, 4, 18), steps: [add(r.int(2, 9)), times(r.int(3, 6))] })),
  rule('subtract-then-multiply', 2, (r) => ({
    inputs: three(r, 10, 26),
    steps: [subtract(r.int(2, 8)), times(r.int(3, 6))],
  })),
  // Larger inputs (up to 12² = 144), so that the pairs cannot also be read as a small multiply-and-subtract.
  rule('square-then-add', 3, (r) => ({ inputs: three(r, 4, 12), steps: [add(r.int(1, 9))], power: 2 })),
  rule('square-then-subtract', 3, (r) => ({ inputs: three(r, 4, 12), steps: [subtract(r.int(1, 9))], power: 2 })),
  rule('square-plus-number', 3, (r) => ({ inputs: three(r, 4, 12), steps: [], power: 2, own: 1 })),
  rule('square-minus-number', 3, (r) => ({ inputs: three(r, 4, 12), steps: [], power: 2, own: -1 })),
  rule('add-then-square', 3, (r) => ({ inputs: three(r, 3, 10), steps: [add(r.int(1, 4))], powerAfter: 2 })),
  rule('subtract-then-square', 3, (r) => ({ inputs: three(r, 5, 14), steps: [subtract(r.int(1, 4))], powerAfter: 2 })),
];

export function generateNA(seed: number, difficulty: 1 | 2 | 3): Question {
  return makeQuestion('NA', NA_RULES, seed, difficulty, createRandom(seed));
}
