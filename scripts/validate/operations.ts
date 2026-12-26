/** Single arithmetic steps the solvers may try. Kept apart from the generators on purpose. */
export interface Op {
  name: string;
  apply: (x: number) => number | null;
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export const ADD_SUBTRACT: Op[] = range(1, 30).flatMap((k) => [
  { name: `add ${k}`, apply: (x: number) => x + k },
  { name: `subtract ${k}`, apply: (x: number) => x - k },
]);

export const MULTIPLY_DIVIDE: Op[] = range(2, 12).flatMap((m) => [
  { name: `multiply by ${m}`, apply: (x: number) => x * m },
  { name: `divide by ${m}`, apply: (x: number) => (x % m === 0 ? x / m : null) },
]);

export const BASIC: Op[] = [...ADD_SUBTRACT, ...MULTIPLY_DIVIDE];

export interface Fit {
  rule: string;
  /** How many ideas a student must combine. Lower is the more natural reading. */
  steps: number;
  answer: number;
}
