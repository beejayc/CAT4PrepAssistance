import { describe, expect, it } from 'vitest';
import { checkExample } from '../../scripts/check-lessons';
import { SUBTEST_CODES } from '../../shared/exam';
import { LESSONS } from '../../shared/lessons';
import { bank } from './server-helpers';

const signatures = new Set(bank.map((q) => q.signature));

describe('lessons', () => {
  it('has one for each subtest, with all four parts', () => {
    expect(LESSONS.map((l) => l.subtest)).toEqual([...SUBTEST_CODES]);
    for (const lesson of LESSONS) {
      expect(lesson.howItWorks.length, lesson.subtest).toBeGreaterThan(0);
      expect(lesson.commonRules.length, lesson.subtest).toBeGreaterThanOrEqual(3);
      expect(lesson.strategy.length, lesson.subtest).toBeGreaterThanOrEqual(3);
      expect(lesson.examples, lesson.subtest).toHaveLength(3);
    }
  });

  it('works examples that pass the same checks as bank questions', () => {
    for (const q of LESSONS.flatMap((l) => l.examples.map((e) => ({ ...e, lesson: l.subtest })))) {
      expect(q.subtest).toBe(q.lesson);
      expect(checkExample(q), q.id).toEqual([]);
      expect(q.explanation.length, q.id).toBeGreaterThan(0);
    }
  });

  it('never uses a question from the bank', () => {
    const examples = LESSONS.flatMap((l) => l.examples);
    expect(examples.filter((q) => signatures.has(q.signature))).toEqual([]);
    expect(new Set(examples.map((q) => q.signature)).size).toBe(24);
  });
});

describe('explanations in the bank', () => {
  const of = (code: string) => bank.filter((q) => q.subtest === code);

  it('shows the unfolding steps for every paper-folding question', () => {
    expect(of('FA').filter((q) => !q.explanation.some((s) => s.scene))).toEqual([]);
  });
  it('highlights the hidden shape for every figure recognition question', () => {
    expect(of('FR').filter((q) => !q.explanation.some((s) => s.scene?.elements.some((e) => e.line === 'bold')))).toEqual([]);
  });
  it('states the rule in words for classification and matrix questions', () => {
    expect([...of('FC'), ...of('FM')].filter((q) => !q.explanation[0]?.text.trim())).toEqual([]);
  });
});
