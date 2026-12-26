import type { Question } from '../../shared/types';
import type { Fit } from './operations';
import { solveNA } from './solve-na';
import { solveNS } from './solve-ns';

/** Reads the printed question and returns every rule that fits, or null if it cannot be read. */
function solve(question: Question): Fit[] | null {
  if (question.stem.kind !== 'numbers') return null;
  const text = question.stem.text;
  if (question.subtest === 'NA') {
    const match = /^\[(\d+) → (\d+)\] {2}\[(\d+) → (\d+)\] {2}\[(\d+) → \?\]$/.exec(text);
    if (!match) return null;
    const [a, b, c, d, e] = match.slice(1).map(Number) as [number, number, number, number, number];
    return solveNA([[a, b], [c, d]], e);
  }
  if (question.subtest === 'NS') {
    if (!/^(\d+, ){4,}\?$/.test(text)) return null;
    return solveNS(text.split(', ').slice(0, -1).map(Number));
  }
  return null;
}

/** Empty means the key is right and no other listed option is defensible. */
export function checkNumberQuestion(question: Question): string[] {
  const fits = solve(question);
  if (fits === null) return ['stem cannot be read'];

  const listed = question.options.map((o) => (o.kind === 'text' ? Number(o.text) : NaN));
  const key = listed[question.answerIndex]!;
  if (!fits.some((f) => f.answer === key)) return ['no known rule gives the key'];

  const errors: string[] = [];
  const rival = fits.find((f) => f.answer !== key && listed.includes(f.answer));
  if (rival) errors.push(`another rule (${rival.rule}) gives the listed option ${rival.answer}`);

  const fewest = Math.min(...fits.map((f) => f.steps));
  const simpler = fits.find((f) => f.steps === fewest && f.answer !== key);
  if (simpler) errors.push(`the simplest rule (${simpler.rule}) gives ${simpler.answer}, not the key`);
  return errors;
}
