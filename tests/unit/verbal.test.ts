import { describe, expect, it } from 'vitest';
import { validateQuestion } from '../../shared/validate-question';
import { blindCopy, judge, type Draft, type Verdict } from '../../scripts/validate/verbal';

const vc = (id: string, words: string[], answer: string, extra: Partial<Draft> = {}): Draft => ({
  id, subtest: 'VC', difficulty: 1, relationship: 'secret-link', words, answer,
  distractors: ['lamp', 'river', 'spoon', 'cloud'], explanation: 'secret explanation', ...extra,
});
const va = (id: string, words: string[], answer: string): Draft => ({ ...vc(id, words, answer), subtest: 'VA' });

/** A validator that agrees with every key. */
const agree = (drafts: Draft[]): Verdict[] =>
  blindCopy(drafts, 1).items.map((item) => ({
    ref: item.ref,
    answer: drafts.find((d) => item.options.includes(d.answer))!.answer,
    alsoDefensible: [],
  }));

const one = [vc('a1', ['oak', 'ash', 'elm'], 'beech')];
const verdictFor = (more: Partial<Verdict>) => [{ ...agree(one)[0]!, ...more }];

describe('blind copy', () => {
  it('leaks no key, explanation, relationship, difficulty or draft id', () => {
    const drafts = [vc('draft-77', ['oak', 'ash', 'elm'], 'beech'), va('draft-78', ['hand', 'glove', 'foot'], 'sock')];
    const text = JSON.stringify(blindCopy(drafts, 5));
    expect(text).not.toMatch(/secret|draft-7|answer|distractor|difficulty|relationship/);
    for (const item of blindCopy(drafts, 5).items) {
      expect(Object.keys(item).sort()).toEqual(['options', 'ref', 'stem', 'subtest']);
      expect(item.options).toHaveLength(5);
    }
  });

  it('does not always put the answer first and is reproducible', () => {
    const drafts = Array.from({ length: 20 }, (_, i) => vc(`d${i}`, [`a${i}`, `b${i}`, `c${i}`], `key${i}`));
    const first = blindCopy(drafts, 3).items.filter((item) => item.options[0]!.startsWith('key'));
    expect(first.length).toBeLessThan(12);
    expect(blindCopy(drafts, 3)).toEqual(blindCopy(drafts, 3));
  });
});

describe('judge', () => {
  it('accepts a question the validator agrees with', () => {
    const { accepted, rejected } = judge(one, verdictFor({}), 1);
    expect(rejected).toEqual([]);
    expect(validateQuestion(accepted[0])).toEqual([]);
    const q = accepted[0]!;
    expect(q.id).toBe('VC-0001');
    expect(q.options[q.answerIndex]).toEqual({ kind: 'text', text: 'beech' });
    expect(q.stem).toEqual({ kind: 'words', text: 'oak · ash · elm' });
  });

  it('writes analogies with arrows', () => {
    const drafts = [va('v', ['hand', 'glove', 'foot'], 'sock')];
    expect(judge(drafts, agree(drafts), 1).accepted[0]!.stem).toEqual({ kind: 'words', text: 'hand → glove : foot → ?' });
  });

  const cases: [string, Verdict[], RegExp][] = [
    ['a different answer', verdictFor({ answer: 'lamp' }), /validator chose/],
    ['a second defensible answer', verdictFor({ alsoDefensible: ['river'] }), /also defensible/],
    ['no verdict at all', [], /no verdict/],
  ];
  it.each(cases)('rejects %s', (_name, verdicts, reason) => {
    const { accepted, rejected } = judge(one, verdicts, 1);
    expect(accepted).toEqual([]);
    expect(rejected[0]!.reasons.join()).toMatch(reason);
  });

  const reasonsFor = (drafts: Draft[]) => judge(drafts, agree(drafts), 1).rejected.map((r) => r.reasons.join());

  it('rejects a repeated set of words, in any order', () => {
    const drafts = [vc('a', ['oak', 'ash', 'elm'], 'beech'), vc('b', ['elm', 'oak', 'ash'], 'birch', { distractors: ['pen', 'sand', 'fork', 'wall'] })];
    expect(reasonsFor(drafts)).toEqual([expect.stringMatching(/repeated/)]);
  });

  it('allows an answer word only three times in a subtest', () => {
    const drafts = [1, 2, 3, 4].map((i) => vc(`d${i}`, [`a${i}`, `b${i}`, `c${i}`], 'beech', { distractors: [`p${i}`, `q${i}`, `r${i}`, `s${i}`] }));
    expect(reasonsFor(drafts)).toEqual([expect.stringMatching(/more than 3/)]);
  });

  it('rejects an option that repeats a word from the question', () => {
    expect(reasonsFor([vc('a', ['oak', 'ash', 'elm'], 'beech', { distractors: ['Oak', 'river', 'spoon', 'cloud'] })])).toEqual([expect.stringMatching(/question word/)]);
  });

  it('rejects American spelling', () => {
    expect(reasonsFor([vc('a', ['red', 'blue', 'green'], 'color')])).toEqual([expect.stringMatching(/spelling/)]);
  });
});
