import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Question } from '../../shared/types';
import { validateQuestion } from '../../shared/validate-question';
import { judgeAll } from '../../scripts/verbal-batches';

const read = (name: string) => readFileSync(new URL(`../../docs/samples/${name}`, import.meta.url), 'utf8');

describe('committed verbal samples', () => {
  const samples = JSON.parse(read('verbal-samples.json')) as Question[];

  it('has 10 of each, all accepted by the recorded drafts and verdicts', () => {
    const accepted = judgeAll().accepted;
    for (const code of ['VC', 'VA']) expect(samples.filter((q) => q.subtest === code)).toHaveLength(10);
    for (const q of samples) {
      expect(validateQuestion(q)).toEqual([]);
      expect(accepted).toContainEqual(q);
    }
  });

  it('shows every sample on a self-contained page', () => {
    const html = read('verbal.html');
    for (const q of samples) expect(html).toContain(q.id);
    expect(html).not.toMatch(/https?:\/\//);
  });
});
