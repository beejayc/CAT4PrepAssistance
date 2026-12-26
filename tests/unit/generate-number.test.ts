import { describe, expect, it } from 'vitest';
import { validateQuestion } from '../../shared/validate-question';
import { checkNumberQuestion } from '../../scripts/validate/check-number';
import { NA_RULES, generateNA } from '../../scripts/generate/na';
import { NS_RULES, generateNS } from '../../scripts/generate/ns';
import { buildAccepted } from '../../scripts/generate/build';

const DIFFICULTIES = [1, 2, 3] as const;

describe.each([
  ['NA', generateNA, NA_RULES],
  ['NS', generateNS, NS_RULES],
] as const)('%s generator', (subtest, generate, rules) => {
  it('gives the same output for the same seed', () => {
    for (const d of DIFFICULTIES) expect(generate(42, d)).toEqual(generate(42, d));
  });

  it('gives different questions for different seeds', () => {
    expect(generate(1, 2).stem).not.toEqual(generate(2, 2).stem);
  });

  it('produces well-formed questions with whole, non-negative options', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = generate(seed, DIFFICULTIES[seed % 3]!);
      expect(validateQuestion(q)).toEqual([]);
      for (const o of q.options) expect(o.kind === 'text' && /^\d+$/.test(o.text)).toBe(true);
    }
  });

  it('builds accepted questions that pass the checker and cover every rule', () => {
    const { accepted } = buildAccepted(subtest, { 1: 40, 2: 60, 3: 40 }, 1000);
    expect(accepted).toHaveLength(140);
    for (const q of accepted) expect(checkNumberQuestion(q)).toEqual([]);
    expect(new Set(accepted.map((q) => q.signature)).size).toBe(140);
    expect(new Set(accepted.flatMap((q) => q.ruleTags))).toEqual(new Set(rules.map((r) => r.tag)));
    const positions = [0, 1, 2, 3, 4].map((i) => accepted.filter((q) => q.answerIndex === i).length);
    for (const count of positions) expect(count).toBeGreaterThan(10);
  });
});
