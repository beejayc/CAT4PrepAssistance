import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BANK_TOTAL, SUBTEST_CODES, requiredCount } from '../../shared/exam';
import { readBank } from '../../server/db';
import { checkBank } from '../../scripts/check-bank';

const file = new URL('../../data/bank.db', import.meta.url);

describe('the committed question bank', () => {
  const bank = existsSync(file) ? readBank(fileURLToPath(file)) : [];

  it('holds the exact number of questions for every subtest', () => {
    expect(bank).toHaveLength(BANK_TOTAL);
    for (const code of SUBTEST_CODES) expect(bank.filter((q) => q.subtest === code)).toHaveLength(requiredCount(code));
  });

  it('passes every structural, answer and balance check', () => {
    expect(checkBank(bank)).toEqual([]);
  }, 60_000);
});
