import { createHash } from 'node:crypto';
import { createRandom } from '../../shared/random';
import type { Question } from '../../shared/types';
import { validateQuestion } from '../../shared/validate-question';

/** A verbal question as written, with its key. The validator never sees this. */
export interface Draft {
  id: string;
  subtest: 'VC' | 'VA';
  difficulty: 1 | 2 | 3;
  relationship: string;
  /** Subject area, used to limit science-heavy questions. */
  domain?: string;
  /** VC: the three group words. VA: A, B and C in "A is to B as C is to ?". */
  words: string[];
  answer: string;
  distractors: string[];
  explanation: string;
}

export interface Verdict {
  ref: string;
  answer: string;
  alsoDefensible: string[];
}

export interface RejectedDraft {
  draft: Draft;
  reasons: string[];
}

const MAX_ANSWER_USES = 3;
/** Common American forms; British spelling is required. */
const AMERICAN = /\b(color|colors|center|meter|liter|theater|fiber|honor|humor|labor|neighbor|harbor|favor|flavor|rumor|odor|vapor|gray|plow|aluminum|mold|analyze|organize|realize|recognize|defense|offense|jewelry|catalog|traveler)\b/i;

const clean = (word: string) => word.trim().toLowerCase();
const stemText = (d: Draft) =>
  d.subtest === 'VC' ? d.words.join(' · ') : `${d.words[0]} → ${d.words[1]} : ${d.words[2]} → ?`;

/** Shuffles questions and options so that neither order nor id hints at the key. */
function prepare(drafts: Draft[], seed: number) {
  const random = createRandom(seed);
  return random.shuffle(drafts).map((draft, i) => ({
    draft,
    ref: `q${String(i + 1).padStart(3, '0')}`,
    options: random.shuffle([draft.answer, ...draft.distractors]),
  }));
}

/** Everything the validator is allowed to see. */
export function blindCopy(drafts: Draft[], seed: number) {
  return {
    items: prepare(drafts, seed).map(({ draft, ref, options }) => ({
      ref,
      subtest: draft.subtest,
      stem: stemText(draft),
      options,
    })),
  };
}

/** What has been accepted so far, so that repeats are caught across batches. */
export const newHistory = () => ({
  stems: new Set<string>(),
  answers: new Map<string, number>(),
  /** Word pairs already used: any two VC words, or the first pair of an analogy. */
  pairs: new Set<string>(),
  counts: { VC: 0, VA: 0 },
  /** Draft ids removed after review, with the reason. */
  withdrawn: new Map<string, string>(),
});

/** Accepts only questions whose key the validator found alone. Rejects are never repaired. */
export function judge(drafts: Draft[], verdicts: Verdict[], seed: number, history = newHistory()) {
  const accepted: Question[] = [];
  const rejected: RejectedDraft[] = [];
  const { stems, answers, pairs, counts } = history;
  const prepared = new Map(prepare(drafts, seed).map((p) => [p.draft, p]));

  for (const draft of drafts) {
    const { ref, options } = prepared.get(draft)!;
    const reasons: string[] = [];
    const withdrawn = history.withdrawn.get(draft.id);
    if (withdrawn) reasons.push(`withdrawn: ${withdrawn}`);
    const verdict = verdicts.find((v) => v.ref === ref);
    if (!verdict) reasons.push('no verdict from the validator');
    else {
      if (clean(verdict.answer) !== clean(draft.answer)) reasons.push(`validator chose "${verdict.answer}"`);
      const others = verdict.alsoDefensible.filter((w) => clean(w) !== clean(draft.answer));
      if (others.length > 0) reasons.push(`also defensible: ${others.join(', ')}`);
    }

    const stemKey = `${draft.subtest}:${draft.words.map(clean).sort().join('|')}`;
    const answerKey = `${draft.subtest}:${clean(draft.answer)}`;
    if (stems.has(stemKey)) reasons.push('repeated set of words');
    const [a, b, c] = draft.words.map(clean);
    const ownPairs = draft.subtest === 'VC' ? [[a, b], [a, c], [b, c]].map((p) => `VC:${p.sort().join('|')}`) : [`VA:${a}>${b}`];
    if (!stems.has(stemKey) && ownPairs.some((p) => pairs.has(p))) {
      reasons.push(draft.subtest === 'VC' ? 'shares two words with an earlier question' : 'first pair already used');
    }
    if ((answers.get(answerKey) ?? 0) >= MAX_ANSWER_USES) reasons.push(`answer used more than ${MAX_ANSWER_USES} times`);
    if (options.some((o) => draft.words.map(clean).includes(clean(o)))) reasons.push('an option is a question word');
    if ([...draft.words, ...options, draft.explanation].some((t) => AMERICAN.test(t))) reasons.push('American spelling');
    if (draft.words.length !== 3) reasons.push('there must be 3 question words');

    const question: Question = {
      id: `${draft.subtest}-${String(counts[draft.subtest] + 1).padStart(4, '0')}`,
      subtest: draft.subtest,
      difficulty: draft.difficulty,
      ruleTags: draft.domain ? [draft.relationship, `domain:${draft.domain}`] : [draft.relationship],
      seed,
      stem: { kind: 'words', text: stemText(draft) },
      options: options.map((text) => ({ kind: 'text', text })),
      answerIndex: options.indexOf(draft.answer),
      explanation: [{ text: draft.explanation }],
      pool: 'practice',
      signature: createHash('sha256').update(`${stemKey}|${options.map(clean).sort()}`).digest('hex').slice(0, 16),
    };
    reasons.push(...validateQuestion(question));

    if (reasons.length > 0) {
      rejected.push({ draft, reasons });
      continue;
    }
    stems.add(stemKey);
    for (const pair of ownPairs) pairs.add(pair);
    answers.set(answerKey, (answers.get(answerKey) ?? 0) + 1);
    counts[draft.subtest]++;
    accepted.push(question);
  }
  return { accepted, rejected };
}
