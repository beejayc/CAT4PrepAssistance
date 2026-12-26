import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Question } from '../../shared/types';
import { validateQuestion } from '../../shared/validate-question';
import { checkNumberQuestion } from '../../scripts/validate/check-number';

const read = (name: string) => readFileSync(new URL(`../../docs/samples/${name}`, import.meta.url), 'utf8');

describe('committed samples', () => {
  const samples = JSON.parse(read('number-samples.json')) as Question[];

  it('has 10 NA and 10 NS questions that all pass', () => {
    expect(samples.filter((q) => q.subtest === 'NA')).toHaveLength(10);
    expect(samples.filter((q) => q.subtest === 'NS')).toHaveLength(10);
    for (const q of samples) {
      expect(validateQuestion(q)).toEqual([]);
      expect(checkNumberQuestion(q)).toEqual([]);
    }
  });

  it('shows every sample in the page without loading anything external', () => {
    const html = read('index.html');
    for (const q of samples) expect(html).toContain(q.id);
    expect(html).not.toMatch(/https?:\/\//);
  });
});
