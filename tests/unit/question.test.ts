import { describe, expect, it } from 'vitest';
import type { Question } from '../../shared/types';
import { validateQuestion } from '../../shared/validate-question';

const good: Question = {
  id: 'NS-0001',
  subtest: 'NS',
  difficulty: 1,
  ruleTags: ['constant-step'],
  seed: 1,
  stem: { kind: 'numbers', text: '2, 4, 6, 8, ?' },
  options: ['9', '10', '11', '12', '14'].map((text) => ({ kind: 'text' as const, text })),
  answerIndex: 1,
  explanation: [{ text: 'Add 2 each time: 8 + 2 = 10.' }],
  pool: 'practice',
  signature: 'abc',
};
const text = (t: string) => ({ kind: 'text' as const, text: t });

describe('validateQuestion', () => {
  it('accepts a well-formed question', () => {
    expect(validateQuestion(good)).toEqual([]);
  });

  const bad: [string, unknown, RegExp][] = [
    ['4 options', { ...good, options: good.options.slice(0, 4) }, /exactly 5/],
    ['duplicate options', { ...good, options: [...good.options.slice(0, 4), text(' 9 ')] }, /duplicate/],
    ['an answerIndex of 5', { ...good, answerIndex: 5 }, /answerIndex/],
    ['a fractional answerIndex', { ...good, answerIndex: 1.5 }, /answerIndex/],
    ['an id from another subtest', { ...good, id: 'NA-0001' }, /id/],
    ['a missing explanation', { ...good, explanation: [] }, /explanation/],
    ['an unknown pool', { ...good, pool: 'mock11' }, /pool/],
    ['an unknown difficulty', { ...good, difficulty: 4 }, /difficulty/],
    ['an empty option', { ...good, options: [...good.options.slice(0, 4), text('')] }, /option/],
    ['a non-object', null, /object/],
  ];
  it.each(bad)('rejects %s', (_name, question, message) => {
    expect(validateQuestion(question).join('; ')).toMatch(message);
  });
});
