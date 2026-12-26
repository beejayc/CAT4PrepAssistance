import { ADD_SUBTRACT, BASIC, MULTIPLY_DIVIDE, type Fit, type Op } from './operations';

interface Rule {
  name: string;
  steps: number;
  apply: (x: number) => number | null;
}

const chain = (first: Op, second: Op): Rule => ({
  name: `${first.name}, then ${second.name}`,
  steps: 2,
  apply: (x) => {
    const middle = first.apply(x);
    return middle === null ? null : second.apply(middle);
  },
});

const POWERS: Op[] = [
  { name: 'square', apply: (x) => x * x },
  { name: 'cube', apply: (x) => x * x * x },
];

/** The bounded list of rules a student could reasonably read into a number pair. */
const RULES: Rule[] = [
  ...[...BASIC, ...POWERS].map((op) => ({ ...op, steps: 1 })),
  ...MULTIPLY_DIVIDE.flatMap((a) => ADD_SUBTRACT.map((b) => chain(a, b))),
  ...ADD_SUBTRACT.flatMap((a) => MULTIPLY_DIVIDE.map((b) => chain(a, b))),
  ...MULTIPLY_DIVIDE.flatMap((a) => MULTIPLY_DIVIDE.map((b) => chain(a, b))),
  ...POWERS.flatMap((a) => BASIC.map((b) => chain(a, b))),
  ...ADD_SUBTRACT.flatMap((a) => POWERS.map((b) => chain(a, b))),
  { name: 'square, then add the number', steps: 2, apply: (x) => x * x + x },
  { name: 'square, then subtract the number', steps: 2, apply: (x) => x * x - x },
];

/** Every rule that fits all the given pairs, with the answer it predicts for the query. */
export function solveNA(pairs: [number, number][], query: number): Fit[] {
  const fits: Fit[] = [];
  for (const rule of RULES) {
    if (!pairs.every(([input, output]) => rule.apply(input) === output)) continue;
    const answer = rule.apply(query);
    if (answer !== null) fits.push({ rule: rule.name, steps: rule.steps, answer });
  }
  return fits;
}
