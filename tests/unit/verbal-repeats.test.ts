import { describe, expect, it } from 'vitest';
import { blindCopy, judge, newHistory, type Draft } from '../../scripts/validate/verbal';

const draft = (id: string, subtest: 'VC' | 'VA', words: string[], answer: string): Draft => ({
  id, subtest, difficulty: 1, relationship: 'link', words, answer,
  distractors: [`p${id}`, `q${id}`, `r${id}`, `s${id}`], explanation: 'x',
});
const reasons = (drafts: Draft[]) => {
  const verdicts = blindCopy(drafts, 1).items.map((item) => ({
    ref: item.ref, answer: drafts.find((d) => item.options.includes(d.answer) && item.options.includes(d.distractors[0]!))!.answer, alsoDefensible: [],
  }));
  return judge(drafts, verdicts, 1).rejected.map((r) => r.reasons.join());
};

describe('near repeats', () => {
  it('rejects a classification sharing two words with an earlier one', () => {
    expect(reasons([draft('a', 'VC', ['oak', 'ash', 'elm'], 'beech'), draft('b', 'VC', ['oak', 'ash', 'fir'], 'yew')])).toEqual([
      expect.stringMatching(/two words/),
    ]);
  });
  it('rejects an analogy reusing an earlier first pair', () => {
    expect(reasons([draft('a', 'VA', ['hot', 'cold', 'wet'], 'dry'), draft('b', 'VA', ['hot', 'cold', 'tall'], 'short')])).toEqual([
      expect.stringMatching(/first pair/),
    ]);
  });
  it('carries the subject area into the question', () => {
    const d = [{ ...draft('a', 'VC', ['oak', 'ash', 'elm'], 'beech'), domain: 'science' }];
    const item = blindCopy(d, 1).items[0]!;
    expect(judge(d, [{ ref: item.ref, answer: 'beech', alsoDefensible: [] }], 1).accepted[0]!.ruleTags).toEqual(['link', 'domain:science']);
    expect(JSON.stringify(item)).not.toContain('science');
  });
});

describe('withdrawn questions', () => {
  it('are rejected even when the validator agreed', () => {
    const d = [draft('a', 'VC', ['oak', 'ash', 'elm'], 'beech')];
    const item = blindCopy(d, 1).items[0]!;
    const history = newHistory();
    history.withdrawn.set('a', 'category, not a member');
    const result = judge(d, [{ ref: item.ref, answer: 'beech', alsoDefensible: [] }], 1, history);
    expect(result.accepted).toEqual([]);
    expect(result.rejected[0]!.reasons).toEqual(['withdrawn: category, not a member']);
  });
});
