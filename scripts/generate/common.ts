import { createHash } from 'node:crypto';
import type { Random } from '../../shared/random';
import type { ExplanationStep, Question } from '../../shared/types';

export interface Draft {
  rule: string;
  stem: string;
  answer: number;
  /** Results of typical student mistakes, most tempting first. */
  mistakes: number[];
  /** The answer from a rule that fits only the first example. Always offered when close. */
  trap?: number;
  explanation: ExplanationStep[];
}

export interface RuleMaker {
  tag: string;
  difficulty: 1 | 2 | 3;
  /** Returns null when the random numbers do not suit the rule. */
  make: (random: Random) => Draft | null;
}

/** Hash of the stem and the sorted options, used to spot repeats. */
export function signatureOf(stem: string, options: string[]): string {
  const normalised = `${stem.replace(/\s+/g, ' ').trim()}|${[...options].sort().join(',')}`;
  return createHash('sha256').update(normalised).digest('hex').slice(0, 16);
}

/** Four different wrong answers, all close to the right one so that estimating is not enough. */
function distractors({ answer, mistakes, trap }: Draft, random: Random): number[] {
  const limit = Math.max(10, Math.ceil(answer * 0.25));
  const usable = (n: number) => Number.isInteger(n) && n >= 0 && n !== answer && Math.abs(n - answer) <= limit;
  const chosen = new Set(trap !== undefined && usable(trap) ? [trap] : []);
  for (const mistake of random.shuffle(mistakes.filter(usable))) {
    if (chosen.size < 3) chosen.add(mistake);
  }
  for (const offset of random.shuffle([1, -1, 2, -2, 3, -3, 4, -4, 5, -5])) {
    if (chosen.size === 4) break;
    if (usable(answer + offset)) chosen.add(answer + offset);
  }
  return [...chosen];
}

export function makeQuestion(
  subtest: 'NA' | 'NS',
  rules: RuleMaker[],
  seed: number,
  difficulty: 1 | 2 | 3,
  random: Random,
): Question {
  const choices = rules.filter((r) => r.difficulty === difficulty);
  const rule = random.pick(choices);
  let draft: Draft | null = null;
  for (let attempt = 0; attempt < 100 && !draft; attempt++) draft = rule.make(random);
  if (!draft) throw new Error(`${subtest} rule ${rule.tag} could not make a question from seed ${seed}`);

  const values = random.shuffle([draft.answer, ...distractors(draft, random)]);
  const options = values.map(String);
  return {
    id: `${subtest}-0000`,
    subtest,
    difficulty,
    ruleTags: [rule.tag],
    seed,
    stem: { kind: 'numbers', text: draft.stem },
    options: options.map((text) => ({ kind: 'text', text })),
    answerIndex: values.indexOf(draft.answer),
    explanation: draft.explanation,
    pool: 'practice',
    signature: signatureOf(draft.stem, options),
  };
}
