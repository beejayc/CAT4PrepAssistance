/**
 * npm run bank:generate  writes data/questions/*.jsonl (the source of the bank)
 * npm run bank:build     writes data/bank.db from those files
 * npm run bank:validate  rechecks every question in data/bank.db
 */
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SUBTEST_CODES, requiredCount } from '../shared/exam';
import type { Question } from '../shared/types';
import { readBank, writeBank } from '../server/db';
import { assignPools, targetMix } from './assemble';
import { checkBank } from './check-bank';
import { buildAccepted } from './generate/build';
import { judgeAll } from './verbal-batches';

const source = new URL('../data/questions/', import.meta.url);
const rejects = new URL('../data/rejected/', import.meta.url);
const bankFile = fileURLToPath(new URL('../data/bank.db', import.meta.url));
const lines = (items: unknown[]) => items.map((item) => `${JSON.stringify(item)}\n`).join('');

function generate() {
  mkdirSync(source, { recursive: true });
  mkdirSync(rejects, { recursive: true });
  const verbal = judgeAll();
  writeFileSync(new URL('verbal.jsonl', rejects), lines(verbal.rejected));

  SUBTEST_CODES.forEach((code, i) => {
    let available: Question[];
    if (code === 'VC' || code === 'VA') {
      available = verbal.accepted.filter((q) => q.subtest === code);
    } else {
      const built = buildAccepted(code, targetMix(requiredCount(code)), 1_000_000 + i * 100_000);
      available = built.accepted;
      writeFileSync(new URL(`${code}.jsonl`, rejects), lines(built.rejected.map((r) => ({ seed: r.question.seed, reasons: r.reasons }))));
    }
    const questions = assignPools(code, available);
    writeFileSync(new URL(`${code}.jsonl`, source), lines(questions));
    console.log(`${code}: ${questions.length} in bank, ${available.length} passed checks`);
  });
}

const fromSource = () =>
  SUBTEST_CODES.flatMap((code) =>
    readFileSync(new URL(`${code}.jsonl`, source), 'utf8').trim().split('\n').map((line) => JSON.parse(line) as Question),
  );

const command = process.argv[2];
if (command === 'generate') generate();
else if (command === 'build') {
  const bank = fromSource();
  writeBank(bankFile, bank);
  console.log(`bank.db: ${bank.length} questions`);
} else if (command === 'validate') {
  const errors = checkBank(readBank(bankFile));
  for (const error of errors.slice(0, 40)) console.log(error);
  console.log(errors.length ? `${errors.length} problems` : 'bank is valid');
  process.exitCode = errors.length ? 1 : 0;
} else {
  throw new Error('Usage: tsx scripts/build-bank.ts generate|build|validate');
}
