import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Question } from '../../shared/types';
import { checkNumberQuestion } from '../../scripts/validate/check-number';

function question(subtest: 'NA' | 'NS', stem: string, options: string[], answerIndex: number): Question {
  return {
    id: `${subtest}-0001`,
    subtest,
    difficulty: 1,
    ruleTags: ['test'],
    seed: 1,
    stem: { kind: 'numbers', text: stem },
    options: options.map((text) => ({ kind: 'text', text })),
    answerIndex,
    explanation: [{ text: 'x' }],
    pool: 'practice',
    signature: 'x',
  };
}

describe('checkNumberQuestion', () => {
  it('accepts a sound analogy and a sound series', () => {
    expect(checkNumberQuestion(question('NA', '[3 → 12]  [5 → 20]  [7 → ?]', ['28', '11', '21', '35', '29'], 0))).toEqual([]);
    expect(checkNumberQuestion(question('NS', '2, 5, 8, 11, 14, ?', ['16', '17', '18', '20', '15'], 1))).toEqual([]);
  });

  it('rejects a wrong key', () => {
    const q = question('NA', '[3 → 12]  [5 → 20]  [7 → ?]', ['28', '11', '21', '35', '29'], 1);
    expect(checkNumberQuestion(q).join()).toMatch(/key/);
  });

  it('rejects an ambiguous analogy', () => {
    const q = question('NA', '[2 → 6]  [3 → 12]  [5 → ?]', ['30', '24', '18', '15', '31'], 0);
    expect(checkNumberQuestion(q).join()).toMatch(/another rule/);
  });

  it('rejects an ambiguous series', () => {
    const q = question('NS', '2, 4, 8, 14, ?', ['22', '24', '20', '28', '23'], 0);
    expect(checkNumberQuestion(q).join()).toMatch(/another rule/);
  });

  it('rejects a key that only a more complicated rule gives', () => {
    // Squaring fits both pairs and gives 25; only 5x - 6 gives the keyed 19.
    const q = question('NA', '[2 → 4]  [3 → 9]  [5 → ?]', ['19', '14', '21', '13', '10'], 0);
    expect(checkNumberQuestion(q).join()).toMatch(/simplest/);
  });

  it('rejects a stem it cannot read', () => {
    expect(checkNumberQuestion(question('NA', 'three and four', ['1', '2', '3', '4', '5'], 0)).join()).toMatch(/stem/);
    expect(checkNumberQuestion(question('NS', '1, two, 3, ?', ['1', '2', '3', '4', '5'], 0)).join()).toMatch(/stem/);
  });

  it('has solvers that do not import the generator', () => {
    const dir = new URL('../../scripts/validate/', import.meta.url);
    for (const file of readdirSync(dir)) {
      expect(readFileSync(new URL(file, dir), 'utf8')).not.toMatch(/from\s+['"][^'"]*generate/);
    }
  });
});
