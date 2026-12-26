import { BASIC, type Fit, type Op } from './operations';

const differences = (terms: number[]) => terms.slice(1).map((t, i) => t - terms[i]!);
const allSame = (values: number[]) => values.every((v) => v === values[0]);

/** Operations that take every `from` value to the matching `to` value. */
const opsFitting = (steps: [number, number][]): Op[] =>
  BASIC.filter((op) => steps.every(([from, to]) => op.apply(from) === to));

/** Next value of a plain constant-step or constant-ratio series of at least three terms. */
function simpleNext(terms: number[]): number[] {
  if (terms.length < 3) return [];
  const last = terms.at(-1)!;
  const out: number[] = [];
  const diffs = differences(terms);
  if (allSame(diffs)) out.push(last + diffs[0]!);
  for (const op of opsFitting(terms.slice(1).map((t, i) => [terms[i]!, t]))) {
    if (!/multiply|divide/.test(op.name)) continue;
    const next = op.apply(last);
    if (next !== null) out.push(next);
  }
  return out;
}

/** Every rule that fits the series, with the term it predicts next. */
export function solveNS(terms: number[]): Fit[] {
  const fits: Fit[] = [];
  const add = (rule: string, steps: number, answer: number | null) => {
    if (answer !== null && Number.isInteger(answer)) fits.push({ rule, steps, answer });
  };
  if (terms.length < 4) return fits;

  const last = terms.at(-1)!;
  const transitions: [number, number][] = terms.slice(1).map((t, i) => [terms[i]!, t]);

  for (const answer of simpleNext(terms)) add('constant step or ratio', 1, answer);

  // Two operations taking turns; each must be seen at least twice.
  if (transitions.length >= 4) {
    const turns = [0, 1].map((parity) => opsFitting(transitions.filter((_, i) => i % 2 === parity)));
    for (const op of turns[transitions.length % 2]!) {
      if (turns[(transitions.length + 1) % 2]!.length > 0) add(`alternating, next is ${op.name}`, 2, op.apply(last));
    }
  }

  // Two separate series woven together.
  if (terms.length >= 6) {
    const strands = [0, 1].map((parity) => terms.filter((_, i) => i % 2 === parity));
    if (strands.every((s) => simpleNext(s).length > 0)) {
      for (const answer of simpleNext(strands[terms.length % 2]!)) add('interleaved', 2, answer);
    }
  }

  // Differences that themselves form a series.
  const diffs = differences(terms);
  for (const nextDiff of simpleNext(diffs)) add('changing differences', 2, last + nextDiff);

  // Differences of the differences forming a series (cubes and the like).
  for (const nextGap of simpleNext(differences(diffs))) add('second-order differences', 3, last + diffs.at(-1)! + nextGap);

  // Sum of the previous two, possibly with a constant.
  const extras = terms.slice(2).map((t, i) => t - terms[i]! - terms[i + 1]!);
  if (allSame(extras)) add('sum of previous two', 2, last + terms.at(-2)! + extras[0]!);

  // The same multiply-then-adjust step each time.
  const [a, b, c] = terms as [number, number, number];
  if (b !== a && (c - b) % (b - a) === 0) {
    const m = (c - b) / (b - a);
    const k = b - a * m;
    if (m !== 0 && m !== 1 && transitions.every(([from, to]) => from * m + k === to)) {
      add('multiply then adjust', 2, last * m + k);
    }
  }
  return fits;
}
