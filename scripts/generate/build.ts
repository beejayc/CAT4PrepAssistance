import type { SubtestCode } from '../../shared/exam';
import type { Question } from '../../shared/types';
import { validateQuestion } from '../../shared/validate-question';
import { checkFA } from '../validate/check-fa';
import { checkFC } from '../validate/check-fc';
import { checkFM } from '../validate/check-fm';
import { checkFR } from '../validate/check-fr';
import { checkNumberQuestion } from '../validate/check-number';
import { FA_RULES, generateFA } from './fa';
import { FC_RULES, generateFC } from './fc';
import { FM_RULES, generateFM } from './fm';
import { FR_RULES, generateFR } from './fr';
import { NA_RULES, generateNA } from './na';
import { NS_RULES, generateNS } from './ns';

export interface Rejected {
  question: Question;
  reasons: string[];
}

const entry = (
  generate: (seed: number, difficulty: 1 | 2 | 3) => Question,
  check: (question: Question) => string[],
  rules: { tag: string }[],
) => ({ generate, check, rules: rules.map((r) => r.tag) });

/** The subtests that code can generate. Verbal questions arrive in Phase 3. */
export const SUBTESTS = {
  FC: entry(generateFC, checkFC, FC_RULES),
  FM: entry(generateFM, checkFM, FM_RULES),
  NA: entry(generateNA, checkNumberQuestion, NA_RULES),
  NS: entry(generateNS, checkNumberQuestion, NS_RULES),
  FA: entry(generateFA, checkFA, FA_RULES),
  FR: entry(generateFR, checkFR, FR_RULES),
} satisfies Partial<Record<SubtestCode, ReturnType<typeof entry>>>;

/** Generates until each difficulty has the wanted number of checked, unrepeated questions. */
export function buildAccepted(subtest: keyof typeof SUBTESTS, wanted: Record<1 | 2 | 3, number>, firstSeed: number) {
  const { generate, check } = SUBTESTS[subtest];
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
      // A number stem repeats even when the options differ.
      const repeatKey = question.stem.kind === 'figures' ? question.signature : question.stem.text;
      const reasons = [...validateQuestion(question), ...check(question)];
      if (seen.has(repeatKey)) reasons.push('repeated stem');
      if (reasons.length > 0) {
        rejected.push({ question, reasons });
        continue;
      }
      seen.add(repeatKey);
      accepted.push({ ...question, id: `${subtest}-${String(accepted.length + 1).padStart(4, '0')}` });
      count++;
    }
  }
  return { accepted, rejected };
}
