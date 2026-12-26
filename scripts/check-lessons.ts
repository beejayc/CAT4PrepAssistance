/** The checks a lesson example must pass: the same ones bank questions pass. */
import { readFileSync } from 'node:fs';
import type { Question } from '../shared/types';
import { validateQuestion } from '../shared/validate-question';
import { SUBTESTS } from './generate/build';
import { judge, type Draft, type Verdict } from './validate/verbal';

export const LESSON_SEED = 9_000_000;

const read = <T>(name: string) => JSON.parse(readFileSync(new URL(`../data/lessons/${name}`, import.meta.url), 'utf8')) as T;

/** The hand-written verbal examples that the blind validator agreed with. */
export function judgeLessons() {
  return judge(read<Draft[]>('verbal-drafts.json'), read<{ items: Verdict[] }>('verbal-verdicts.json').items, LESSON_SEED);
}

export function checkExample(question: Question): string[] {
  const errors = validateQuestion(question);
  if (question.subtest === 'VC' || question.subtest === 'VA') {
    const accepted = judgeLessons().accepted.some((q) => q.signature === question.signature);
    return accepted ? errors : [...errors, 'no accepted verdict'];
  }
  return [...errors, ...SUBTESTS[question.subtest].check(question)];
}
