import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Question } from '../../shared/types';
import { renderScene } from '../../shared/render-svg';
import { validateQuestion } from '../../shared/validate-question';
import { SUBTESTS, buildAccepted } from '../../scripts/generate/build';

const FIGURES = ['FC', 'FM', 'FA', 'FR'] as const;
const scenesOf = (q: Question) => [
  ...(q.stem.kind === 'figures' ? q.stem.scenes : []),
  ...q.options.flatMap((o) => (o.kind === 'figure' ? [o.scene] : [])),
  ...q.explanation.flatMap((s) => (s.scene ? [s.scene] : [])),
];

describe.each(FIGURES)('%s generator', (code) => {
  const { generate, check, rules } = SUBTESTS[code];
  const { accepted } = buildAccepted(code, { 1: 30, 2: 45, 3: 25 }, 2000);

  it('gives the same output for the same seed', () => {
    expect(generate(77, 2)).toEqual(generate(77, 2));
  });

  it('builds enough distinct, checked, renderable questions', () => {
    expect(accepted).toHaveLength(100);
    expect(new Set(accepted.map((q) => q.signature)).size).toBe(100);
    for (const q of accepted) {
      expect(validateQuestion(q)).toEqual([]);
      expect(check(q)).toEqual([]);
      for (const s of scenesOf(q)) expect(() => renderScene(s)).not.toThrow();
    }
  });

  it('uses every rule and spreads the answer letter', () => {
    expect(new Set(accepted.flatMap((q) => q.ruleTags))).toEqual(new Set(rules));
    for (let i = 0; i < 5; i++) expect(accepted.filter((q) => q.answerIndex === i).length).toBeGreaterThan(8);
  });
});

describe('figure samples', () => {
  const read = (name: string) => readFileSync(new URL(`../../docs/samples/${name}`, import.meta.url), 'utf8');

  it('holds 10 checked questions of each figure type, all on the page', () => {
    const samples = JSON.parse(read('figure-samples.json')) as Question[];
    const html = read('figures.html');
    for (const code of FIGURES) expect(samples.filter((q) => q.subtest === code)).toHaveLength(10);
    for (const q of samples) {
      expect(SUBTESTS[q.subtest as (typeof FIGURES)[number]].check(q)).toEqual([]);
      expect(html).toContain(q.id);
    }
    expect(html).not.toMatch(/(href|src)="http/);
  });
});
