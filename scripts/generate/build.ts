import type { Question } from '../../shared/types';
import { validateQuestion } from '../../shared/validate-question';
import { checkNumberQuestion } from '../validate/check-number';
import { generateNA } from './na';
import { generateNS } from './ns';

export interface Rejected {
  question: Question;
  reasons: string[];
}

/** Generates until each difficulty has the wanted number of checked, unrepeated questions. */
export function buildAccepted(subtest: 'NA' | 'NS', wanted: Record<1 | 2 | 3, number>, firstSeed: number) {
  const generate = subtest === 'NA' ? generateNA : generateNS;
  const accepted: Question[] = [];
  const rejected: Rejected[] = [];
  const seen = new Set<string>();
  let seed = firstSeed;

  for (const difficulty of [1, 2, 3] as const) {
    let count = 0;
    let tries = 0;
    while (count < wanted[difficulty]) {
      if (++tries > wanted[difficulty] * 50) throw new Error(`Too few ${subtest} questions at difficulty ${difficulty}`);
      const question = generate(seed++, difficulty);
      const stem = question.stem.kind === 'numbers' ? question.stem.text : '';
      const reasons = [...validateQuestion(question), ...checkNumberQuestion(question)];
      if (seen.has(stem)) reasons.push('repeated stem');
      if (reasons.length > 0) {
        rejected.push({ question, reasons });
        continue;
      }
      seen.add(stem);
      accepted.push({ ...question, id: `${subtest}-${String(accepted.length + 1).padStart(4, '0')}` });
      count++;
    }
  }
  return { accepted, rejected };
}
